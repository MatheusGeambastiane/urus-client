import assert from "node:assert/strict";
import test from "node:test";
import { resolveLinkDraft } from "../features/appointments/utils/link-draft.ts";

const link = {
  serviceId: 2,
  serviceIds: [2],
  date: "2026-12-24",
  time: "09:00",
  services: [{ id: 2, name: "Corte", price: "80.00" }],
};

test("a clean tab uses the selection from the link", () => {
  assert.deepEqual(resolveLinkDraft(link, null), link);
  assert.deepEqual(resolveLinkDraft(link, { professionalId: 7 }), link);
});

test("login restores the professional for the same selection only", () => {
  const saved = { ...link, professionalId: 7, services: [] };
  assert.deepEqual(resolveLinkDraft(link, saved), { ...link, professionalId: 7 });
  for (const change of [
    { serviceId: 3 },
    { serviceIds: [2, 3] },
    { date: "2026-12-26" },
    { time: "11:00" },
  ]) {
    assert.deepEqual(resolveLinkDraft(link, { ...saved, appointmentId: 8, ...change }), link);
  }
});

test("multiple services preserve their order across login", () => {
  const selection = { ...link, serviceIds: [2, 4, 3] };
  const saved = { ...selection, professionalId: 7 };
  assert.deepEqual(resolveLinkDraft(selection, saved), saved);
  assert.deepEqual(resolveLinkDraft(selection, { ...saved, serviceIds: [2, 3, 4] }), selection);
});
