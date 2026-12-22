import assert from "node:assert/strict";
import test from "node:test";
import { BookingError, uncertainBooking } from "../features/appointments/services/booking-error.ts";

test("a slot lost after selection is distinguishable from a failed request", () => {
  for (const field of ["professional", "date_time"]) {
    const error = new BookingError(400, { [field]: "internal detail" });
    assert.match(error.message, /não está mais disponível/);
    assert.doesNotMatch(error.message, /internal detail/);
  }
  assert.match(new BookingError(400, { services: [] }).message, /Revise/);
  assert.match(new BookingError(429, null).message, /Aguarde/);
  assert.match(new BookingError(403, null).message, /permissão/);
  assert.equal(new BookingError(500, { detail: "internal detail" }).message, uncertainBooking);
});
