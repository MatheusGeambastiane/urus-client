export type AppointmentServiceItem = {
  id: number;
  name: string;
  category_name: string;
};

export type RecentAppointment = {
  id: number;
  date_time: string;
  status?: string;
  professional?: number;
  professional_id?: number;
  professional_name: string;
  services: AppointmentServiceItem[];
  price_paid: string;
  service_id?: number;
};

export type RecentAppointmentsResponse = {
  count: number;
  next: string | null;
  previous: string | null;
  results: RecentAppointment[];
};

export type AppointmentDetail = Pick<
  RecentAppointment,
  "id" | "date_time" | "status" | "professional_name" | "services" | "price_paid"
> & {
  cut_type_name: string | null;
  cut_details: string;
  cut_photos: { id: number; image: string; created_at: string }[];
};
