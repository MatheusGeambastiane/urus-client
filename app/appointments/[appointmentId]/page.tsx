import { ResumeSession } from "@/shared/auth/resume-session";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getAuthSession } from "@/shared/auth/server";
import { getAppointmentDetail } from "@/features/appointments/services/appointment-detail-service";
import { formatCurrency } from "@/shared/lib/formatters";

type AppointmentDetailPageProps = {
  params: Promise<{ appointmentId: string }>;
};

const statusLabels: Record<string, string> = {
  agendado: "Agendado",
  iniciado: "Em andamento",
  realizado: "Concluído",
  cancelado: "Cancelado",
};

export default async function AppointmentDetailPage({ params }: AppointmentDetailPageProps) {
  const { appointmentId } = await params;
  const id = Number(appointmentId);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const session = await getAuthSession();
  const accessToken = (session?.user as { accessToken?: string | null })?.accessToken;
  if (session && !accessToken) return <ResumeSession />;
  if (!accessToken) {
    redirect(`/auth?tab=login&redirect=${encodeURIComponent(`/appointments/${id}`)}`);
  }

  const appointment = await getAppointmentDetail(id, accessToken);
  if (!appointment) notFound();

  const dateTime = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "America/Bahia",
  }).format(new Date(appointment.date_time));
  const hasCutDetails = Boolean(
    appointment.cut_type_name || appointment.cut_details?.trim() || appointment.cut_photos.length,
  );

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col gap-6 px-4 pb-28 pt-8 md:px-8 md:pb-16 md:pt-12">
      <Link href="/appointments" className="w-fit text-sm font-semibold text-ink-600 transition hover:text-ink-900">
        ← Meus agendamentos
      </Link>

      <header className="rounded-[28px] bg-ink-900 px-6 py-7 text-white shadow-soft">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-white/55">Atendimento #{appointment.id}</p>
            <h1 className="mt-2 font-display text-2xl font-semibold">Detalhes do atendimento</h1>
            <p className="mt-3 text-sm text-white/75">{dateTime}</p>
          </div>
          <span className="rounded-full border border-white/25 px-3 py-1.5 text-xs font-semibold">
            {statusLabels[appointment.status ?? ""] ?? appointment.status}
          </span>
        </div>
        <p className="mt-5 text-sm text-white/75">Profissional: <span className="font-semibold text-white">{appointment.professional_name || "Não informado"}</span></p>
      </header>

      <section className="rounded-[28px] bg-white p-6 shadow-soft">
        <h2 className="font-display text-xl font-semibold text-ink-900">Serviços realizados</h2>
        <ul className="mt-4 divide-y divide-ink-100">
          {appointment.services.map((service) => (
            <li key={service.id} className="py-3 text-sm font-medium text-ink-700">{service.name}</li>
          ))}
        </ul>
        <p className="mt-4 text-right text-sm font-semibold text-ink-900">Total: {formatCurrency(appointment.price_paid)}</p>
      </section>

      <section className="rounded-[28px] bg-white p-6 shadow-soft">
        <p className="text-xs uppercase tracking-[0.2em] text-ink-400">Registro do corte</p>
        <h2 className="mt-2 font-display text-xl font-semibold text-ink-900">{appointment.cut_type_name || "Detalhes do corte"}</h2>
        {hasCutDetails ? (
          <>
            {appointment.cut_details?.trim() ? (
              <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-ink-600">{appointment.cut_details}</p>
            ) : null}
            {appointment.cut_photos.length ? (
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {appointment.cut_photos.map((photo, index) => (
                  <a key={photo.id} href={photo.image} target="_blank" rel="noreferrer" aria-label={`Abrir foto ${index + 1} do corte`} className="block overflow-hidden rounded-2xl bg-ink-100">
                    <Image src={photo.image} alt={`Foto ${index + 1} do corte`} width={480} height={480} unoptimized className="aspect-square w-full object-cover transition hover:scale-105" />
                  </a>
                ))}
              </div>
            ) : null}
          </>
        ) : (
          <p className="mt-4 text-sm text-ink-500">Ainda não há informações ou fotos deste corte.</p>
        )}
      </section>
    </main>
  );
}
