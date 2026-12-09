import { env } from "@/shared/config/env";
import type { AvailableTimesResponse } from "../types/available-times";

type AvailableTimesParams = {
  date: string;
  serviceId: number;
  serviceIds?: number[];
};

export const getAvailableTimes = async ({
  date,
  serviceId,
  serviceIds,
}: AvailableTimesParams): Promise<AvailableTimesResponse> => {
  const params = new URLSearchParams({ date, service_id: String(serviceId) });
  serviceIds?.forEach((id) => params.append("service_ids", String(id)));
  const response = await fetch(
    `${env.apiBaseUrl}/webapp/appointments/available-times/?${params.toString()}`,
    { cache: "no-store" }
  );

  if (!response.ok) {
    throw new Error("Failed to load available times.");
  }

  return response.json();
};
