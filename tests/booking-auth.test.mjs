import assert from "node:assert/strict";
import test from "node:test";
import { BookingLoginRequired, fetchBookingWithAuth } from "../shared/auth/auth-fetch.ts";

const url = "http://localhost/webapp/appointments/";
const submit = (accessToken) => fetchBookingWithAuth(url, { method: "POST" }, { accessToken });

test("missing API credentials require login before sending a booking", async (t) => {
  const request = t.mock.method(globalThis, "fetch", async () => new Response());
  await assert.rejects(submit(null), BookingLoginRequired);
  assert.equal(request.mock.callCount(), 0);
});

test("a final 401 requires login without replaying the booking", async (t) => {
  const request = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ code: "token_not_valid" }, { status: 401 }));
  await assert.rejects(submit("expired"), BookingLoginRequired);
  assert.equal(request.mock.callCount(), 1);
});

test("a successful renewal preserves one successful confirmation", async (t) => {
  const browser = globalThis.window;
  t.after(() => {
    if (browser === undefined) delete globalThis.window;
    else globalThis.window = browser;
  });
  globalThis.window = {};
  const calls = [];
  t.mock.method(globalThis, "fetch", async (path, options) => {
    calls.push(path);
    if (path === "/api/auth/session") return Response.json({ user: { accessToken: "fresh" } });
    if (options.headers.get("Authorization") === "Bearer fresh") return Response.json({}, { status: 201 });
    return Response.json({ code: "token_not_valid" }, { status: 401 });
  });
  assert.equal((await submit("expired")).response.status, 201);
  assert.deepEqual(calls, [url, "/api/auth/session", url]);
});

test("unavailable slots remain validation errors", async (t) => {
  t.mock.method(globalThis, "fetch", async () => Response.json({}, { status: 400 }));
  assert.equal((await submit("valid")).response.status, 400);
});

test("a plain 401 forces renewal even if the access token looks current", async (t) => {
  const renew = t.mock.fn(async () => "new");
  const sent = [];
  t.mock.method(globalThis, "fetch", async (_, init) => {
    sent.push([init.headers.get("Authorization"), init.body]);
    return new Response(null, { status: sent.length === 1 ? 401 : 201 });
  });
  const result = await fetchBookingWithAuth(url, { method: "POST", body: "draft" }, {
    accessToken: "old", renew,
  });
  assert.equal(result.response.status, 201);
  assert.deepEqual(sent, [["Bearer old", "draft"], ["Bearer new", "draft"]]);
  assert.equal(renew.mock.callCount(), 1);
});

test("a missing access token is renewed before sending anything", async (t) => {
  const renew = t.mock.fn(async () => "new");
  const send = t.mock.method(globalThis, "fetch", async (_, init) => {
    assert.equal(init.headers.get("Authorization"), "Bearer new");
    return new Response(null, { status: 401 });
  });
  await assert.rejects(fetchBookingWithAuth(url, { method: "POST" }, { renew }), BookingLoginRequired);
  assert.equal(renew.mock.callCount(), 1);
  assert.equal(send.mock.callCount(), 1);
});

test("stop after one retry, or immediately when renewal fails or returns the old credential", async (t) => {
  const send = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 401 }));
  for (const value of ["new", null, "old"]) {
    const renew = t.mock.fn(async () => value);
    await assert.rejects(fetchBookingWithAuth(url, { method: "POST" }, {
      accessToken: "old", renew,
    }), BookingLoginRequired);
    assert.equal(renew.mock.callCount(), 1);
  }
  assert.equal(send.mock.callCount(), 4);
});

test("never retry a server error, permission denial or lost response", async (t) => {
  const renew = t.mock.fn(async () => "new");
  const send = t.mock.method(globalThis, "fetch", async () => {
    throw new Error("offline");
  });
  const book = () => fetchBookingWithAuth(url, {method: "POST"}, {accessToken:"old", renew});
  await assert.rejects(book(), /offline/);
  for (const status of [403, 500]) {
    send.mock.mockImplementation(async () => new Response(null, {status}));
    assert.equal((await book()).response.status, status);
  }
  assert.equal(send.mock.callCount(), 3);
  assert.equal(renew.mock.callCount(), 0);
});
