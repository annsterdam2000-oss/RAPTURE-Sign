import { AWARDS, PROJECTS, ROLES } from "./awards.js";

const COLORS = {
  black: "#151515", gray: "#555555", grey: "#555555", blue: "#2563eb",
  green: "#16803c", yellow: "#b7791f", orange: "#c05621", red: "#c53030",
  purple: "#7046a8", gold: "#b18a36", white: "#f4f4f4", rapture: "#b18a36"
};

const STYLES = new Set(["flat", "flat-square", "round"]);
const GITHUB_API = "https://api.github.com";

function escapeXml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;"
  })[char]);
}

function resolveColor(value, fallback) {
  if (!value) return fallback;
  const normalized = value.toLowerCase();
  if (COLORS[normalized]) return COLORS[normalized];
  if (/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(value)) return value;
  return fallback;
}

function textWidth(value) {
  let width = 0;
  for (const char of value) {
    if (" il.,:;!'|".includes(char)) width += 4;
    else if ("MW@%".includes(char)) width += 10;
    else width += 7;
  }
  return Math.max(12, Math.ceil(width));
}

function renderBadge(label, message, options = {}) {
  const style = STYLES.has(options.style) ? options.style : "flat";
  const labelColor = resolveColor(options.labelColor, "#292929");
  const messageColor = resolveColor(options.color, "#b18a36");
  const labelWidth = textWidth(label) + 16;
  const messageWidth = textWidth(message) + 16;
  const width = labelWidth + messageWidth;
  const height = 20;
  const radius = style === "round" ? 5 : style === "flat-square" ? 0 : 3;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" role="img" aria-label="${escapeXml(label)}: ${escapeXml(message)}">
  <title>${escapeXml(label)}: ${escapeXml(message)}</title>
  <linearGradient id="shine" x2="0" y2="100%">
    <stop offset="0" stop-color="#fff" stop-opacity=".08"/>
    <stop offset="1" stop-color="#000" stop-opacity=".08"/>
  </linearGradient>
  <clipPath id="clip"><rect width="${width}" height="${height}" rx="${radius}"/></clipPath>
  <g clip-path="url(#clip)">
    <rect width="${labelWidth}" height="${height}" fill="${labelColor}"/>
    <rect x="${labelWidth}" width="${messageWidth}" height="${height}" fill="${messageColor}"/>
    <rect width="${width}" height="${height}" fill="url(#shine)"/>
  </g>
  <g fill="#fff" text-anchor="middle" font-family="Verdana,DejaVu Sans,sans-serif" font-size="11">
    <text x="${labelWidth / 2}" y="14">${escapeXml(label)}</text>
    <text x="${labelWidth + messageWidth / 2}" y="14">${escapeXml(message)}</text>
  </g>
</svg>`;
}

function response(body, status = 200, contentType = "image/svg+xml; charset=utf-8", extraHeaders = {}) {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=300, s-maxage=3600",
      "X-Content-Type-Options": "nosniff",
      "Access-Control-Allow-Origin": "*",
      ...extraHeaders
    }
  });
}

function badgeFromUrl(url, label, message) {
  return response(renderBadge(label, message, {
    color: url.searchParams.get("color"),
    labelColor: url.searchParams.get("labelColor"),
    style: url.searchParams.get("style")
  }));
}

async function fetchGitHubJson(endpoint) {
  const upstream = await fetch(endpoint, {
    headers: {
      "Accept": "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "RAPTURE-Sign"
    },
    cf: { cacheTtl: 900, cacheEverything: true }
  });

  if (upstream.status === 403 || upstream.status === 429) {
    return { error: "GitHub API rate limit reached; try again later", status: 503 };
  }
  if (upstream.status === 404) return { error: "Repository or resource not found", status: 404 };
  if (!upstream.ok) return { error: "GitHub API request failed", status: 502 };

  return { data: await upstream.json() };
}

async function getGitHubMetric(owner, repo, metric) {
  const safePart = /^[A-Za-z0-9_.-]{1,100}$/;
  if (!safePart.test(owner) || !safePart.test(repo) || owner.startsWith(".") || repo.startsWith(".")) {
    return { error: "Invalid repository name", status: 400 };
  }

  const base = `${GITHUB_API}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;

  try {
    if (metric === "build") {
      const result = await fetchGitHubJson(`${base}/actions/runs?per_page=1`);
      if (result.error) {
        if (result.status === 404) return { value: "not configured", color: "gray" };
        return result;
      }

      const run = result.data.workflow_runs?.[0];
      if (!run) return { value: "not run", color: "gray" };
      if (run.status !== "completed") return { value: "running", color: "yellow" };

      const states = {
        success: ["passing", "green"],
        failure: ["failing", "red"],
        cancelled: ["cancelled", "gray"],
        timed_out: ["timed out", "red"],
        action_required: ["action required", "orange"],
        neutral: ["neutral", "gray"],
        skipped: ["skipped", "gray"]
      };
      const [value, color] = states[run.conclusion] || ["unknown", "gray"];
      return { value, color };
    }

    const isRelease = metric === "release";
    const result = await fetchGitHubJson(
      isRelease ? `${base}/releases/latest` : base
    );
    if (result.error) return result;

    const data = result.data;
    let value;
    let color = "rapture";

    switch (metric) {
      case "stars":
        value = data.stargazers_count;
        color = "gold";
        break;
      case "forks":
        value = data.forks_count;
        color = "blue";
        break;
      case "issues":
        value = data.open_issues_count;
        color = "orange";
        break;
      case "license":
        value = data.license?.spdx_id || "none";
        color = "purple";
        break;
      case "release":
        value = data.tag_name;
        color = "green";
        break;
      case "updated":
        value = data.pushed_at ? new Date(data.pushed_at).toISOString().slice(0, 10) : "unknown";
        color = "blue";
        break;
      default:
        return { error: "Unsupported metric. Use stars, forks, issues, license, release, build or updated", status: 400 };
    }

    return { value: String(value ?? "n/a"), color };
  } catch {
    return { error: "Unable to reach GitHub API", status: 502 };
  }
}


function getMemberAward(project, username, role) {
  if (!/^[A-Za-z0-9-]{1,39}$/.test(username) ||
      !/^[a-z0-9-]{1,60}$/.test(project) ||
      !/^[a-z-]{1,30}$/.test(role)) {
    return { error: "Invalid member badge path", status: 400 };
  }

  const projectName = PROJECTS[project];
  const roleInfo = ROLES[role];
  if (!projectName || !roleInfo) {
    return { error: "Unknown project or role", status: 404 };
  }

  const approved = AWARDS.some(entry =>
    entry.username.toLowerCase() === username.toLowerCase() &&
    entry.project === project &&
    entry.role === role
  );
  if (!approved) return { error: "This recognition badge has not been issued", status: 404 };

  return {
    label: projectName,
    message: roleInfo.label,
    color: roleInfo.color
  };
}

function page() {
  return `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>RAPTURE Sign</title>
<style>
:root{color-scheme:dark;font:15px/1.6 system-ui,sans-serif;background:#101010;color:#e8e5dc}
body{max-width:760px;margin:10vh auto;padding:24px}h1{font-size:clamp(2rem,7vw,4rem);letter-spacing:-.06em;margin:0}
p{color:#aaa}code,pre{background:#1b1b1b;border:1px solid #333;border-radius:6px;padding:3px 7px}
pre{padding:16px;overflow:auto}.mark{color:#b18a36}a{color:#d2b56c}
</style></head><body>
<h1>RAPTURE <span class="mark">Sign</span></h1>
<p>SVG-бейджи для README и проектов. Поддерживаются статические и динамические данные GitHub.</p>
<h2>Обычный бейдж</h2><pre>/badge/{label}/{message}?color=rapture</pre>
<h2>GitHub-бейдж</h2><pre>/github/{owner}/{repo}/{metric}</pre>\n<h2>Бейдж участника</h2><pre>/member/{project}/{github-username}/{role}</pre>
<p>Метрики: <code>stars</code>, <code>forks</code>, <code>issues</code>, <code>license</code>, <code>release</code>, <code>build</code>, <code>updated</code>.</p>
<p>Роли участников выдаются вручную через закрытый список одобренных наград. Данные GitHub кэшируются на стороне Cloudflare. Авторизация GitHub не требуется для публичных репозиториев.</p>
</body></html>`;
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (request.method !== "GET" && request.method !== "HEAD") {
      return response("Method not allowed", 405, "text/plain; charset=utf-8");
    }

    if (url.pathname === "/health") {
      return response(JSON.stringify({ status: "ok", service: "RAPTURE Sign" }), 200, "application/json; charset=utf-8");
    }
    if (url.pathname === "/" || url.pathname === "/index.html") {
      return response(page(), 200, "text/html; charset=utf-8");
    }


    const memberMatch = url.pathname.match(/^\/member\/([^/]+)\/([^/]+)\/([^/]+)$/);
    if (memberMatch) {
      const [, project, username, role] = memberMatch;
      const award = getMemberAward(project, username, role);
      if (award.error) {
        return response(award.error, award.status, "text/plain; charset=utf-8", { "Cache-Control": "no-store" });
      }
      return response(renderBadge(award.label, award.message, {
        color: url.searchParams.get("color") || award.color,
        labelColor: url.searchParams.get("labelColor") || "#292929",
        style: url.searchParams.get("style") || "flat-square"
      }));
    }

    const githubMatch = url.pathname.match(/^\/github\/([^/]+)\/([^/]+)\/(stars|forks|issues|license|release|build|updated)$/);
    if (githubMatch) {
      const [, owner, repo, metric] = githubMatch;
      const result = await getGitHubMetric(owner, repo, metric);
      if (result.error) {
        return response(result.error, result.status, "text/plain; charset=utf-8", { "Cache-Control": "no-store" });
      }
      return response(renderBadge(metric, result.value, {
        color: url.searchParams.get("color") || result.color,
        labelColor: url.searchParams.get("labelColor"),
        style: url.searchParams.get("style") || "flat-square"
      }));
    }

    const match = url.pathname.match(/^\/badge\/([^/]+)\/([^/]+)$/);
    if (!match) {
      return response("Not found. Use /badge/{label}/{message} or /github/{owner}/{repo}/{metric}", 404, "text/plain; charset=utf-8");
    }

    try {
      const label = decodeURIComponent(match[1]).slice(0, 40);
      const message = decodeURIComponent(match[2]).slice(0, 60);
      if (!label || !message) return response("Label and message are required", 400, "text/plain; charset=utf-8");
      return badgeFromUrl(url, label, message);
    } catch {
      return response("Malformed URL encoding", 400, "text/plain; charset=utf-8");
    }
  }
};
