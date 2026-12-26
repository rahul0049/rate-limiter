"use strict";

const { test, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");

// Substitute Redis only in this test process. Exercise the real Express routes.
const id = require.resolve("../config/redisClient");
const redis = {};
require.cache[id] = { id, filename: id, loaded: true, exports: redis };
const app = require("../app");
let server, url, reads, pings;

before(async () => {
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  url = "http://127.0.0.1:" + server.address().port;
});
after(() => {
  server.closeAllConnections();
  server.close();
});
beforeEach(() => {
  reads = pings = 0;
  redis.status = "ready";
  redis.ping = async () => { pings++; return "PONG"; };
  redis.hgetall = async () => { reads++; return {}; };
  redis.hset = async () => 1;
});

async function check(healthy) {
  const res = await fetch(url + "/health", { signal: AbortSignal.timeout(4000) });
  assert.equal(res.status, healthy ? 200 : 503);
  assert.equal(res.headers.get("cache-control"), "no-store");
  const body = await res.json();
  assert.deepEqual(Object.keys(body).sort(), ["redis", "status", "timestamp", "uptime"]);
  assert.equal(body.status, healthy ? "healthy" : "unhealthy");
  assert.equal(body.redis, healthy ? "connected" : "disconnected");
  assert.ok(Number.isInteger(body.uptime) && body.uptime >= 0);
  assert.equal(new Date(body.timestamp).toISOString(), body.timestamp);
}

test("healthy probes bypass the token bucket while /test still uses it", async () => {
  for (let i = 0; i < 8; i++) await check(true);
  assert.equal(pings, 8);
  assert.equal(reads, 0);
  const res = await fetch(url + "/test");
  assert.equal(await res.text(), "Request Allowed");
  assert.equal(reads, 1);
});
test("disconnected client fails immediately without queuing commands", async () => {
  redis.status = "reconnecting";
  await check(false);
  assert.equal(pings, 0);
});
test("failed PING returns a sanitized response", async () => {
  redis.ping = async () => { throw new Error("private connection details"); };
  await check(false);
});
test("unexpected Redis reply returns 503", async () => {
  redis.ping = async () => "unexpected";
  await check(false);
});
test("stalled probes share one timeout and recover after the command settles", async () => {
  let release;
  redis.ping = () => {
    pings++;
    return new Promise(resolve => { release = resolve; });
  };
  await Promise.all([check(false), check(false)]);
  assert.equal(pings, 1);
  release("PONG");
  await new Promise(resolve => setImmediate(resolve));
  redis.ping = async () => "PONG";
  await check(true);
});
