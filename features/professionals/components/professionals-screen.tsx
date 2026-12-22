"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BookingError, uncertainBooking } from "@/features/appointments/services/booking-error";
import { BookingLoginRequired } from "@/shared/auth/auth-fetch";
import { useSession } from "next-auth/react";
import type { ProfessionalProfile } from "../types/professional-profile";
import { ProfessionalSelector } from "./professional-selector";
import { Button } from "@/shared/ui/button";
import {
  loadAppointmentDraft,
  saveAppointmentDraft,
} from "@/features/appointments/utils/appointment-storage";
import { resolveLinkDraft } from "@/features/appointments/utils/link-draft";
import type { AppointmentDraft } from "@/features/appointments/types/appointment-draft";
import { createAppointment } from "@/features/appointments/services/appointment-service";
import { updateAppointment } from "@/features/appointments/services/update-appointment-service";
import { reportPortalAccessError, trackPortalFlowEvent } from "@/shared/analytics/portal-access";

type ProfessionalsScreenProps = {
  linkDraft: AppointmentDraft;
  professionals: ProfessionalProfile[];
  continueScheduling?: boolean;
};

export const ProfessionalsScreen = ({
  linkDraft,
  professionals,
  continueScheduling = false,
}: ProfessionalsScreenProps) => {
  const router = useRouter();
  const { data: session, status, update } = useSession();
  const [selectedProfessional, setSelectedProfessional] =
    useState<ProfessionalProfile | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [appointmentDraft, setAppointmentDraft] = useState(linkDraft);

  useEffect(() => {
    const draft = resolveLinkDraft(linkDraft, loadAppointmentDraft());
    const match = professionals.find((item) => item.id === draft.professionalId);
    setAppointmentDraft(draft);
    setSelectedProfessional(match ?? null);
  }, [linkDraft, professionals]);

  const selectProfessional = (professional: ProfessionalProfile) => {
    const draft = {
      ...appointmentDraft,
      professionalId: professional.id,
      professionalName: professional.user_name,
    };
    setSelectedProfessional(professional);
    setAppointmentDraft(draft);
    saveAppointmentDraft(draft);
  };

  const buildDateTime = (date?: string, time?: string) => {
    if (!date || !time) return null;
    return `${date}T${time}:00-03:00`;
  };

  const requestLogin = () => {
    saveAppointmentDraft(appointmentDraft);
    const currentUrl = new URL(window.location.href);
    currentUrl.searchParams.set("continue_scheduling", "true");
    const redirect = encodeURIComponent(currentUrl.pathname + currentUrl.search);
    router.push(`/auth?tab=login&redirect=${redirect}&continue_scheduling=true`);
  };

  const handleConfirm = async () => {
    setConfirmError(null);
    if (status === "loading") return;
    if (status !== "authenticated") return requestLogin();

    const draft = appointmentDraft;
    const dateTime = buildDateTime(draft?.date, draft?.time);
    if (!draft?.serviceId || !draft?.professionalId || !dateTime) {
      setConfirmError("Complete o agendamento antes de confirmar.");
      return;
    }
    if (draft.serviceIds?.length && draft.serviceIds[0] !== draft.serviceId) {
      setConfirmError("Selecione os serviços novamente.");
      return;
    }

    const token = (session?.user as { accessToken?: string | null })?.accessToken;
    const renew = async () => {
      const next = await update({ refreshAccess: true });
      if (!next?.user || next.user.email !== session.user?.email) return null;
      return (next.user as { accessToken?: string | null }).accessToken ?? null;
    };
    const isEditing = Boolean(draft?.appointmentId);

    setConfirmLoading(true);
    try {
      if (isEditing && draft?.appointmentId) {
        await updateAppointment({
          appointmentId: draft.appointmentId,
          serviceId: draft.serviceId,
          professionalId: draft.professionalId,
          dateTime,
          accessToken: token,
          renew,
        });
        setToastMessage("Agendamento atualizado");
      } else {
        await createAppointment({
          serviceId: draft.serviceId,
          serviceIds: draft.serviceIds,
          professionalId: draft.professionalId,
          dateTime,
          accessToken: token,
          renew,
        });
        setToastMessage("Agendamento confirmado");
      }
      setTimeout(() => {
        setToastMessage(null);
        router.push("/");
      }, 1800);
    } catch (error) {
      if (error instanceof BookingLoginRequired) return requestLogin();
      if (isEditing) {
        reportPortalAccessError({
          kind: "appointment_update",
          message: error instanceof Error ? error.message : "Falha ao atualizar agendamento",
        });
      }
      setConfirmError(error instanceof BookingError ? error.message : uncertainBooking);
    } finally {
      setConfirmLoading(false);
    }
  };

  const handleAddService = () => {
    const draft = appointmentDraft;
    if (!draft?.serviceId) {
      setConfirmError("Selecione um serviço antes de continuar.");
      return;
    }
    router.push(`/services/${draft.serviceId}/schedule?add_service=1`);
  };

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <p className="text-xs uppercase tracking-[0.3em] text-ink-400">
          Ultima etapa
        </p>
        <h1 className="font-display text-2xl font-semibold text-ink-900">
          Escolha o profissional
        </h1>
        <p className="text-sm text-ink-600">
          Selecione quem vai realizar o seu atendimento.
        </p>
      </header>

      {appointmentDraft ? (
        <div className="rounded-3xl bg-white px-4 py-4 text-sm text-ink-600 shadow-soft">
          <p className="font-semibold text-ink-900">
            {appointmentDraft.services?.map((item) => item.name).join(" + ") ?? appointmentDraft.serviceName}
          </p>
          <p>
            {appointmentDraft.date?.split("-").reverse().join("/")} {appointmentDraft.time}
          </p>
          {continueScheduling ? (
            <p className="mt-1 text-ink-500">
              {appointmentDraft.professionalName ?? "Profissional nao definido"}
            </p>
          ) : null}
        </div>
      ) : null}

      {professionals.length ? (
        <ProfessionalSelector
          professionals={professionals}
          selectedId={selectedProfessional?.id}
          onSelect={(professional) => {
            selectProfessional(professional);
            trackPortalFlowEvent("professional_selected", {
              professional_id: professional.id,
            });
          }}
        />
      ) : (
        <p className="rounded-3xl bg-white px-4 py-4 text-sm text-ink-600 shadow-soft">
          Nenhum profissional disponível para estes serviços e horário. Escolha outro horário.
        </p>
      )}

      {confirmError ? (
        <div role="alert" className="rounded-3xl bg-white px-4 py-3 text-sm text-red-600 shadow-soft">
          {confirmError}
          <div className="mt-2 flex gap-4 underline">
            <Link prefetch={false} href="/appointments">Meus agendamentos</Link>
            <Link prefetch={false} href={`/services/${appointmentDraft.serviceId}/schedule`}>Alterar horário</Link>
          </div>
        </div>
      ) : null}

      {selectedProfessional ? (
        <div className="fixed bottom-24 left-0 right-0 z-10 border-t border-ink-100 bg-white/95 px-4 py-3 backdrop-blur md:static md:border-0 md:bg-transparent md:px-0 md:py-0">
          <div className="mx-auto max-w-5xl space-y-3">
            {!appointmentDraft?.appointmentId ? (
              <button
                type="button"
                onClick={handleAddService}
                disabled={confirmLoading}
                className="flex h-12 w-full items-center justify-center rounded-full border border-ink-900 text-sm font-semibold text-ink-900 transition hover:bg-ink-50 disabled:opacity-50"
              >
                + Adicionar outro serviço
              </button>
            ) : null}
            <Button
              className="h-12 w-full"
              onClick={handleConfirm}
              disabled={confirmLoading || !!toastMessage || status === "loading"}
            >
              {confirmLoading
                ? "Concluindo..."
                : appointmentDraft?.appointmentId
                ? "Atualizar agendamento"
                : "Concluir agendamento"}
            </Button>
          </div>
        </div>
      ) : null}

      {toastMessage ? (
        <div className="fixed bottom-6 left-1/2 z-30 -translate-x-1/2 rounded-full bg-ink-900 px-5 py-3 text-sm font-semibold text-white shadow-soft">
          {toastMessage}
        </div>
      ) : null}
    </div>
  );
};
