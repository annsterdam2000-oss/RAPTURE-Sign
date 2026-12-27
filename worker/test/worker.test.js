import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

const env = {};
const ctx = {};

test("health endpoint returns service status", async () => {
  const response = await worker.fetch(new Request("https://sign.example/health"), env, ctx);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok", service: "RAPTURE Sign" });
});

test("badge endpoint returns accessible SVG", async () => {
  const response = await worker.fetch(
    new Request("https://sign.example/badge/RAPTURE/Signature?color=rapture"),
    env,
    ctx
  );
  const body = await response.text();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /image\/svg\+xml/);
  assert.match(body, /<svg/);
  assert.match(body, /RAPTURE: Signature/);
});

test("badge text is XML-escaped", async () => {
  const response = await worker.fetch(
    new Request("https://sign.example/badge/%3Cscript%3E/OK"),
    env,
    ctx
  );
  const body = await response.text();
  assert.match(body, /&lt;script&gt;/);
  assert.doesNotMatch(body, /<script>/);
});

test("unknown routes return 404", async () => {
  const response = await worker.fetch(new Request("https://sign.example/missing"), env, ctx);
  assert.equal(response.status, 404);
});

test("unsupported methods return 405", async () => {
  const response = await worker.fetch(
    new Request("https://sign.example/health", { method: "POST" }),
    env,
    ctx
  );
  assert.equal(response.status, 405);
});

test("GitHub stars endpoint renders a dynamic badge", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({
    stargazers_count: 42,
    forks_count: 7,
    open_issues_count: 3,
    license: { spdx_id: "MIT" }
  }), { status: 200, headers: { "Content-Type": "application/json" } });

  try {
    const response = await worker.fetch(
      new Request("https://sign.example/github/annsterdam2000-oss/RAPTURE-Sign/stars"),
      env,
      ctx
    );
    const body = await response.text();
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type"), /image\/svg\+xml/);
    assert.match(body, /stars: 42/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("GitHub build endpoint reports the latest successful workflow", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async url => {
    assert.match(String(url), /actions\/runs\?per_page=1/);
    return new Response(JSON.stringify({
      workflow_runs: [{ status: "completed", conclusion: "success" }]
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  };

  try {
    const response = await worker.fetch(
      new Request("https://sign.example/github/annsterdam2000-oss/RAPTURE-Sign/build"),
      env,
      ctx
    );
    assert.equal(response.status, 200);
    assert.match(await response.text(), /build: passing/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("GitHub updated endpoint displays the last push date", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({
    pushed_at: "2026-12-27T13:14:07Z"
  }), { status: 200, headers: { "Content-Type": "application/json" } });

  try {
    const response = await worker.fetch(
      new Request("https://sign.example/github/annsterdam2000-oss/RAPTURE-Sign/updated"),
      env,
      ctx
    );
    assert.equal(response.status, 200);
    assert.match(await response.text(), /updated: 2026-12-27/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("GitHub endpoint handles missing repositories", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response("Not Found", { status: 404 });

  try {
    const response = await worker.fetch(
      new Request("https://sign.example/github/unknown/missing/stars"),
      env,
      ctx
    );
    assert.equal(response.status, 404);
    assert.match(await response.text(), /not found/i);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("member badge is not issued without maintainer approval", async () => {
  const response = await worker.fetch(
    new Request("https://sign.example/member/geryon-recon/example-user/tester"),
    env,
    ctx
  );
  assert.equal(response.status, 404);
  assert.match(await response.text(), /not been issued/i);
});

test("member badge rejects unknown roles", async () => {
  const response = await worker.fetch(
    new Request("https://sign.example/member/geryon-recon/example-user/admin"),
    env,
    ctx
  );
  assert.equal(response.status, 404);
});
