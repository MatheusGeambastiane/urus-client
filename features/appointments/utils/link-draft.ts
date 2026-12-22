import type { AppointmentDraft } from "../types/appointment-draft";

// Keep local metadata only for the exact selection displayed by this route.
export function resolveLinkDraft(link: AppointmentDraft, saved: AppointmentDraft | null): AppointmentDraft {
  const ids = link.serviceIds ?? [link.serviceId];
  const savedIds = saved?.serviceIds ?? [saved?.serviceId];
  if (!saved || link.serviceId !== saved.serviceId || link.date !== saved.date ||
      link.time !== saved.time || ids.length !== savedIds.length ||
      !ids.every((id, index) => id === savedIds[index])) {
    return link;
  }
  return { ...saved, ...link };
}
