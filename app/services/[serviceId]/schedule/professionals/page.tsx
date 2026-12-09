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

  const selectedServiceIds = resolvedSearchParams?.service_ids;
  const serviceIds = (
    Array.isArray(selectedServiceIds) ? selectedServiceIds : [selectedServiceIds]
  )
    .filter((id): id is string => Boolean(id))
    .map(Number)
    .filter(Number.isInteger);

  const professionals = await getProfessionals({
    serviceId: parsedId,
    serviceIds,
    date: resolvedSearchParams?.date,
    time: resolvedSearchParams?.time,
  });
  const continueScheduling =
    resolvedSearchParams?.continue_scheduling === "true";

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-8 px-4 pb-64 pt-8 md:px-8 md:pb-16 md:pt-12">
      <ProfessionalsScreen
        professionals={professionals}
        continueScheduling={continueScheduling}
      />
    </main>
  );
}
