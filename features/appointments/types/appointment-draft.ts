export type AppointmentDraft = {
  appointmentId?: number;
  serviceId: number;
  serviceIds?: number[];
  services?: { id: number; name: string; price: string }[];
  serviceName?: string;
  servicePrice?: string;
  date?: string;
  time?: string;
  professionalId?: number;
  professionalName?: string;
};
