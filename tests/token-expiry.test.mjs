import assert from "node:assert/strict";
import test from "node:test";
import { tokenExpiresSoon } from "../shared/auth/token-expiry.ts";

test("server reads keep a valid token during the browser renewal window", () => {
  const now = Math.floor(Date.now() / 1000);
  const fixture = (exp) => "test." + Buffer.from(JSON.stringify({ exp })).toString("base64url") + ".test";
  assert.equal(tokenExpiresSoon(fixture(now + 20), 0), false);
  assert.equal(tokenExpiresSoon(fixture(now + 20), 30_000), true);
  assert.equal(tokenExpiresSoon(fixture(now - 1), 0), true);
  assert.equal(tokenExpiresSoon(null, 0), true);
});
