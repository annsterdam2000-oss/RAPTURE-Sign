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
