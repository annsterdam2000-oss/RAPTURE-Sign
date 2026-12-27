const COLORS = {
  black: "#151515",
  gray: "#555555",
  grey: "#555555",
  blue: "#2563eb",
  green: "#16803c",
  yellow: "#b7791f",
  orange: "#c05621",
  red: "#c53030",
  purple: "#7046a8",
  gold: "#b18a36",
  white: "#f4f4f4",
  "rapture": "#b18a36"
};

const STYLES = new Set(["flat", "flat-square", "round"]);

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
  const leftRadius = radius;
  const rightRadius = radius;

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

function response(body, status = 200, contentType = "image/svg+xml; charset=utf-8") {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=300, s-maxage=3600",
      "X-Content-Type-Options": "nosniff",
      "Access-Control-Allow-Origin": "*"
    }
  });
}

function page() {
  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>RAPTURE Sign</title>
<style>
:root{color-scheme:dark;font:15px/1.6 system-ui,sans-serif;background:#101010;color:#e8e5dc}
body{max-width:760px;margin:10vh auto;padding:24px}h1{font-size:clamp(2rem,7vw,4rem);letter-spacing:-.06em;margin:0}
p{color:#aaa}code,pre{background:#1b1b1b;border:1px solid #333;border-radius:6px;padding:3px 7px}
pre{padding:16px;overflow:auto}.mark{color:#b18a36}.sample{margin:28px 0}
a{color:#d2b56c}
</style></head>
<body>
<h1>RAPTURE <span class="mark">Sign</span></h1>
<p>Лёгкий генератор SVG-бейджей. Без внешних библиотек и зависимости от Shields.io.</p>
<div class="sample"><img src="/badge/RAPTURE/Signature?color=rapture" alt="RAPTURE Signature"></div>
<h2>Использование</h2>
<pre>![RAPTURE](https://YOUR-WORKER.workers.dev/badge/RAPTURE/Signature?color=rapture)</pre>
<p>Формат: <code>/badge/{label}/{message}</code></p>
<p>Параметры: <code>color</code>, <code>labelColor</code>, <code>style</code>.</p>
<p>Доступные стили: <code>flat</code>, <code>flat-square</code>, <code>round</code>.</p>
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

    const match = url.pathname.match(/^\/badge\/([^/]+)\/([^/]+)$/);
    if (!match) {
      return response("Not found. Use /badge/{label}/{message}", 404, "text/plain; charset=utf-8");
    }

    const label = decodeURIComponent(match[1]).slice(0, 40);
    const message = decodeURIComponent(match[2]).slice(0, 60);
    if (!label || !message) {
      return response("Label and message are required", 400, "text/plain; charset=utf-8");
    }

    const svg = renderBadge(label, message, {
      color: url.searchParams.get("color"),
      labelColor: url.searchParams.get("labelColor"),
      style: url.searchParams.get("style")
    });
    return request.method === "HEAD" ? new Response(null, { status: 200, headers: { "Content-Type": "image/svg+xml; charset=utf-8" } }) : response(svg);
  }
};
