import { BookingError } from "./booking-error";
import { publicEnv } from "@/shared/config/public-env";
import { fetchBookingWithAuth } from "@/shared/auth/auth-fetch";

type UpdateAppointmentPayload = {
  appointmentId: number;
  accessToken?: string | null;
  renew?: () => Promise<string | null>;
  status?: string;
  dateTime?: string;
  professionalId?: number;
  serviceId?: number;
};

export const updateAppointment = async ({
  appointmentId,
  accessToken,
  renew,
  status,
  dateTime,
  professionalId,
  serviceId,
}: UpdateAppointmentPayload) => {
  const body: Record<string, unknown> = {};
  if (status) body.status = status;
  if (dateTime) body.date_time = dateTime;
  if (typeof professionalId === "number") body.professional = professionalId;
  if (typeof serviceId === "number") body.service_id = serviceId;

  const { response } = await fetchBookingWithAuth(
    `${publicEnv.apiBaseUrl}/webapp/appointments/${appointmentId}/update/`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    },
    { accessToken, renew }
  );

  if (!response.ok) {
    throw new BookingError(response.status, await response.json().catch(() => null));
  }

  return response.json();
};
