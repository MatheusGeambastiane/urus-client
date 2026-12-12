import { env } from "@/shared/config/env";
import { fetchWithAuth } from "@/shared/auth/auth-fetch";
import type { AppointmentDetail } from "../types/recent-appointments";

export const getAppointmentDetail = async (
  appointmentId: number,
  accessToken: string,
): Promise<AppointmentDetail | null> => {
  const { response } = await fetchWithAuth(
    `${env.apiBaseUrl}/webapp/appointments/${appointmentId}/details/`,
    { cache: "no-store" },
    { accessToken },
  );

  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Não foi possível carregar o atendimento.");
  return response.json();
};
