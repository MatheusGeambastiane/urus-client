import { notFound } from "next/navigation";
import { AvailabilityScreen } from "@/features/appointments/components/availability-screen";
import { getServices } from "@/features/services/services/service-service";

type SchedulePageProps = {
  params: Promise<{ serviceId: string }>;
  searchParams?: Promise<{ add_service?: string }>;
};

export default async function SchedulePage({ params, searchParams }: SchedulePageProps) {
  const { serviceId } = await params;
  const query = await searchParams;
  const parsedId = Number(serviceId);

  if (Number.isNaN(parsedId)) {
    notFound();
  }

  const services = await getServices();
  const service = services.find((item) => item.id === parsedId);

  if (!service) {
    notFound();
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-8 px-4 pb-36 pt-8 md:px-8 md:pb-28 md:pt-12">
      <AvailabilityScreen
        service={service}
        services={services}
        openServicePicker={query?.add_service === "1"}
      />
    </main>
  );
}
