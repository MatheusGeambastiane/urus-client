import { publicEnv } from "@/shared/config/public-env";
import { fetchBookingWithAuth } from "@/shared/auth/auth-fetch";
import {
  getPortalVisitId,
  reportPortalAccessError,
} from "@/shared/analytics/portal-access";

type AppointmentPayload = {
  serviceId: number;
  serviceIds?: number[];
  professionalId: number;
  dateTime: string;
  accessToken?: string | null;
  renew?: () => Promise<string | null>;
};

export const createAppointment = async ({
  serviceId,
  serviceIds,
  professionalId,
  dateTime,
  accessToken,
  renew,
}: AppointmentPayload) => {
  const visitId = getPortalVisitId();
  const { response } = await fetchBookingWithAuth(
    `${publicEnv.apiBaseUrl}/webapp/appointments/`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        service_id: serviceId,
        ...(serviceIds && serviceIds.length > 1 ? { service_ids: serviceIds } : {}),
        date_time: dateTime,
        professional: professionalId,
        appointment_origin: "schedule_system",
        ...(visitId ? { visit_id: visitId } : {}),
      }),
    },
    { accessToken, renew }
  );

  if (!response.ok) {
    const responseText = await response.clone().text().catch(() => "");
    let responseLog: unknown = responseText;
    try {
      responseLog = responseText ? JSON.parse(responseText) : null;
    } catch {
      // Preserve non-JSON responses as text for diagnostics.
    }
    reportPortalAccessError({
      kind: "appointment_api",
      message: "Falha ao criar agendamento",
      statusCode: response.status,
      log: {
        response: responseLog,
        request: { service_id: serviceId, service_ids: serviceIds, professional_id: professionalId, date_time: dateTime },
      },
    });
    throw new Error(responseText || "Falha ao criar agendamento.");
  }

  return response.json();
};
