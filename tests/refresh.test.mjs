import assert from "node:assert/strict";
import test from "node:test";
import { exchangeRefreshToken } from "../shared/auth/refresh.ts";

test("overlapping exchanges share one rotation per session and cover late requests briefly", async (t) => {
  t.mock.timers.enable({apis: ["setTimeout"]});
  const send = t.mock.method(globalThis, "fetch", async (_, init) => {
    const {refresh} = JSON.parse(init.body);
    return Response.json({access: "access-" + refresh, refresh: "next-" + refresh});
  });
  const renew = (key) => exchangeRefreshToken("http://localhost", key);
  const [a, b, c] = await Promise.all([renew("a"), renew("a"), renew("c")]);
  assert.deepEqual(a, {access:"access-a", refresh:"next-a"});
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
  assert.equal(send.mock.callCount(), 2);
  assert.deepEqual(await renew("a"), a);
  assert.equal(send.mock.callCount(), 2);
  t.mock.timers.tick(1001);
  await renew("a");
  assert.equal(send.mock.callCount(), 3);
  t.mock.timers.tick(1001);
});

test("failed exchanges are not reused", async (t) => {
  const send = t.mock.method(globalThis, "fetch", async () => new Response(null,{status:401}));
  const renew = () => exchangeRefreshToken("http://localhost", "expired");
  await assert.rejects(renew());
  await assert.rejects(renew());
  assert.equal(send.mock.callCount(), 2);
});
