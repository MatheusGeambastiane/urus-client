"use client";

import { useEffect, useMemo, useState } from "react";
import type { Service } from "@/features/services/types/service";
import { formatCurrency, formatDuration } from "@/shared/lib/formatters";
import { DateCarousel } from "./date-carousel";
import { SlotsList } from "./slots-list";
import { buildDateOptions } from "../utils/date";
import { groupSlotsByPeriod } from "../utils/group-slots";
import { getAvailableTimes } from "../services/available-times-service";
import {
  loadAppointmentDraft,
  saveAppointmentDraft,
} from "../utils/appointment-storage";
import type { AppointmentDraft } from "../types/appointment-draft";
import Link from "next/link";
import { trackPortalFlowEvent } from "@/shared/analytics/portal-access";

type AvailabilityScreenProps = {
  service: Service;
  services: Service[];
  openServicePicker?: boolean;
};

export const AvailabilityScreen = ({ service, services, openServicePicker = false }: AvailabilityScreenProps) => {
  const dateOptions = useMemo(() => buildDateOptions(10), []);
  const initialDate = dateOptions[0]?.key ?? "";
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [selectedTime, setSelectedTime] = useState<string | undefined>();
  const [hasMounted, setHasMounted] = useState(false);
  const [slots, setSlots] = useState<string[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([service.id]);
  const [addingService, setAddingService] = useState(openServicePicker);
  const selectedServices = useMemo(
    () => selectedIds
      .map((id) => services.find((item) => item.id === id))
      .filter((item): item is Service => Boolean(item)),
    [selectedIds, services]
  );
  const totalPrice = selectedServices.reduce(
    (total, item) => total + Number(item.price),
    0
  );
  const totalMinutes = selectedServices.reduce((total, item) => {
    const parts = item.duration.split(":").map(Number);
    return total + (parts[0] ?? 0) * 60 + (parts[1] ?? 0);
  }, 0);

  const groupedSlots = useMemo(() => groupSlotsByPeriod(slots), [slots]);
  const professionalsHref = useMemo(() => {
    const params = new URLSearchParams({
      date: selectedDate,
      time: selectedTime ?? "",
    });
    selectedIds.forEach((id) => params.append("service_ids", String(id)));

    return `/services/${service.id}/schedule/professionals?${params.toString()}`;
  }, [selectedDate, selectedTime, service.id, selectedIds]);

  useEffect(() => {
    setHasMounted(true);
    const draft = loadAppointmentDraft();
    if (!draft) return;
    if (draft.serviceId === service.id && !draft.appointmentId) {
      const validIds = (draft.serviceIds ?? [service.id]).filter((id) =>
        services.some((item) => item.id === id)
      );
      if (validIds[0] === service.id) setSelectedIds([...new Set(validIds)]);
    }
    if (draft.date && dateOptions.some((option) => option.key === draft.date)) {
      setSelectedDate(draft.date);
    }
  }, [dateOptions, service.id, services]);

  useEffect(() => {
    if (!selectedDate) return;
    let active = true;

    const fetchSlots = async () => {
      setSlotsLoading(true);
      setSlotsError(null);
      try {
        const response = await getAvailableTimes({
          date: selectedDate,
          serviceId: service.id,
          serviceIds: selectedIds,
        });
        if (!active) return;
        setSlots(response.slots);
        setSelectedTime((current) =>
          current && response.slots.includes(current) ? current : undefined
        );
      } catch {
        if (!active) return;
        setSlotsError("Nao foi possivel carregar os horarios.");
        setSlots([]);
        setSelectedTime(undefined);
      } finally {
        if (active) setSlotsLoading(false);
      }
    };

    fetchSlots();
    setSelectedTime((current) =>
      current && selectedDate === loadAppointmentDraft()?.date ? current : undefined
    );
    return () => {
      active = false;
    };
  }, [selectedDate, service.id, selectedIds]);

  useEffect(() => {
    if (!hasMounted) return;
    const previous = loadAppointmentDraft() ?? ({} as AppointmentDraft);
    const draft: AppointmentDraft = {
      ...previous,
      serviceId: service.id,
      serviceIds: selectedIds,
      services: selectedServices.map((item) => ({
        id: item.id,
        name: item.name,
        price: item.price,
      })),
      serviceName: service.name,
      servicePrice: service.price,
      date: selectedDate,
      time: selectedTime,
    };
    saveAppointmentDraft(draft);
  }, [hasMounted, selectedDate, selectedTime, service.id, service.name, service.price, selectedIds, selectedServices]);

  return (
    <div className="space-y-10 lg:grid lg:grid-cols-2 lg:items-start lg:gap-10 lg:space-y-0">
      <section className="rounded-[28px] bg-white px-5 py-6 shadow-soft lg:col-span-2">
        <p className="text-xs uppercase tracking-[0.3em] text-ink-400">
          Serviços selecionados
        </p>
        {selectedServices.map((item) => <div key={item.id} className="mt-3 flex items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-semibold text-ink-900">
              {item.name}
            </h1>
            <div className="mt-2 flex items-center gap-2 text-sm text-ink-500">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-ink-100">
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M12 7V12L15 15"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle
                    cx="12"
                    cy="12"
                    r="9"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  />
                </svg>
              </span>
              <span>{formatDuration(item.duration)}</span>
            </div>
          </div>
          <span className="text-lg font-semibold text-ink-900">
            <span className="flex items-center gap-2">{formatCurrency(item.price)}{item.id !== service.id && <button type="button" onClick={() => { setSelectedIds((ids) => ids.filter((id) => id !== item.id)); setSelectedTime(undefined); }} className="text-sm text-red-600" aria-label={`Remover ${item.name}`}>×</button>}</span>
          </span>
        </div>)}
        <p className="mt-4 text-sm font-semibold text-ink-900">Total: {formatCurrency(totalPrice.toFixed(2))} · {totalMinutes} min</p>
        <button type="button" onClick={() => setAddingService((value) => !value)} className="mt-4 rounded-full border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-900">{addingService ? "Fechar serviços" : "+ Adicionar outro serviço"}</button>
        {addingService && <div className="mt-3 max-h-56 space-y-2 overflow-y-auto" aria-label="Outros serviços">{services.filter((item) => !selectedIds.includes(item.id)).map((item) => <button key={item.id} type="button" onClick={() => { setSelectedIds((ids) => [...ids, item.id]); setSelectedTime(undefined); setAddingService(false); }} className="flex w-full justify-between rounded-xl bg-ink-50 px-3 py-2 text-left text-sm"><span>{item.name} · {formatDuration(item.duration)}</span><span>{formatCurrency(item.price)}</span></button>)}</div>}
      </section>

      <section className="min-w-0 space-y-4">
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-[0.3em] text-ink-400">
            Escolha o dia
          </p>
          <h2 className="font-display text-xl font-semibold text-ink-900">
            Datas disponiveis
          </h2>
        </div>
        <DateCarousel
          options={dateOptions}
          selected={selectedDate}
          onSelect={(date) => {
            setSelectedDate(date);
            setSelectedTime(undefined);
          }}
        />
      </section>

      <section className="min-w-0 space-y-4">
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-[0.3em] text-ink-400">
            Escolha o horario
          </p>
          <h2 className="font-display text-xl font-semibold text-ink-900">
            Horarios disponiveis
          </h2>
        </div>

        {slotsLoading ? (
          <div className="rounded-3xl bg-white px-4 py-6 text-sm text-ink-500 shadow-soft">
            Carregando horarios...
          </div>
        ) : slotsError ? (
          <div className="rounded-3xl bg-white px-4 py-6 text-sm text-red-600 shadow-soft">
            {slotsError}
          </div>
        ) : slots.length === 0 ? (
          <div className="rounded-3xl bg-white px-4 py-6 text-sm text-ink-500 shadow-soft">
            Nenhum horario disponivel para este dia.
          </div>
        ) : (
          <SlotsList
            groups={groupedSlots}
            selected={selectedTime}
            onSelect={(time) => {
              setSelectedTime(time);
              trackPortalFlowEvent("time_selected", {
                service_id: service.id,
                date: selectedDate,
                time,
              });
            }}
          />
        )}
      </section>

      {hasMounted && selectedTime && !slotsLoading && slots.includes(selectedTime) ? (
        <div className="fixed bottom-24 left-0 right-0 z-10 border-t border-ink-100 bg-white/95 px-4 py-4 backdrop-blur md:bottom-0">
          <div className="mx-auto w-full max-w-6xl md:px-4">
            <Link
              href={professionalsHref}
              className="inline-flex h-12 w-full items-center justify-center rounded-full bg-ink-900 text-sm font-semibold text-white transition hover:bg-ink-700"
            >
              Selecionar profissional
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
};
