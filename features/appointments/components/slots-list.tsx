"use client";

import type { SlotGroup } from "../utils/group-slots";

type SlotsListProps = {
  groups: SlotGroup[];
  selected?: string;
  onSelect: (slot: string) => void;
};

export const SlotsList = ({ groups, selected, onSelect }: SlotsListProps) => {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-1">
      {groups.map((group) => (
        <section key={group.label} className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-ink-500">
              {group.label}
            </h3>
            <span className="text-xs text-ink-400">
              {group.slots.length} horários
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {group.slots.map((slot) => {
              const isActive = slot === selected;
              return (
                <button
                  key={slot}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onSelect(slot)}
                  className={`min-h-11 rounded-2xl px-3 py-2 text-sm font-semibold transition ${
                    isActive
                      ? "bg-ink-900 text-white"
                      : "bg-white text-ink-700"
                  } shadow-soft`}
                >
                  {slot}
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
};
