import { getServices } from "@/features/services/services/service-service";
import { notFound } from "next/navigation";
import { getProfessionals } from "@/features/professionals/services/professional-service";
import { ProfessionalsScreen } from "@/features/professionals/components/professionals-screen";

type ProfessionalsPageProps = {
  params: Promise<{ serviceId: string }>;
  searchParams?: Promise<{
    continue_scheduling?: string;
    date?: string;
    time?: string;
    service_ids?: string | string[];
  }>;
};

export default async function ProfessionalsPage({
  params,
  searchParams,
}: ProfessionalsPageProps) {
  const { serviceId } = await params;
  const resolvedSearchParams = await searchParams;
  const parsedId = Number(serviceId);

  if (Number.isNaN(parsedId)) {
    notFound();
  }

  const { date, time, service_ids } = resolvedSearchParams ?? {};
  const serviceIds = (Array.isArray(service_ids) ? service_ids : [service_ids ?? serviceId]).map(Number);
  if (
    typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    typeof time !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) ||
    serviceIds[0] !== parsedId || !serviceIds.every(Number.isSafeInteger)
  ) {
    notFound();
  }

  const [professionals, catalog] = await Promise.all([
    getProfessionals({ serviceId: parsedId, serviceIds, date, time }),
    getServices(),
  ]);
  const services = serviceIds.map((id) => {
    const service = catalog.find((item) => item.id === id);
    if (!service) notFound();
    return { id, name: service.name, price: service.price };
  });
  const linkDraft = { serviceId: parsedId, serviceIds, services, date, time };
  const continueScheduling =
    resolvedSearchParams?.continue_scheduling === "true";

  return (
    <main className="mx-auto w-full max-w-2xl px-4 pb-28 pt-2 min-[360px]:pb-32 min-[360px]:pt-4 sm:px-6 md:pb-8 md:pt-8">
      <ProfessionalsScreen
        key={JSON.stringify(linkDraft)}
        linkDraft={linkDraft}
        professionals={professionals}
        continueScheduling={continueScheduling}
      />
    </main>
  );
}
