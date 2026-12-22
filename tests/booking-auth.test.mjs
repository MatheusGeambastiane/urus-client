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
