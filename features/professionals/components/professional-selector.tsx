"use client";

import Image from "next/image";
import type { ProfessionalProfile } from "../types/professional-profile";

type ProfessionalSelectorProps = {
  professionals: ProfessionalProfile[];
  selectedId?: number;
  onSelect: (professional: ProfessionalProfile) => void;
};

export const ProfessionalSelector = ({
  professionals,
  selectedId,
  onSelect,
}: ProfessionalSelectorProps) => {
  return (
    <div className="grid grid-cols-2 gap-2 sm:gap-3">
      {professionals.map((professional) => {
        const isActive = professional.id === selectedId;
        return (
          <button
            key={professional.id}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelect(professional)}
            className={`flex min-h-14 items-center gap-2 rounded-2xl p-2 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 sm:gap-3 sm:px-3 ${
              isActive
                ? "bg-ink-900 text-white"
                : "bg-white text-ink-700 hover:bg-sand-100"
            } shadow-soft`}
          >
            <div aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-ink-100 text-xs font-semibold text-ink-700">
              {professional.user_profile_pic ? (
                <Image
                  src={`/api/images/professionals/${professional.id}`}
                  alt=""
                  width={36}
                  height={36}
                  className="h-full w-full rounded-full object-cover"
                  loading="lazy"
                />
              ) : (
                professional.user_name
                  .split(" ")
                  .map((part) => part[0])
                  .join("")
                  .slice(0, 2)
              )}
            </div>
            <span className="min-w-0 text-sm font-semibold leading-tight [overflow-wrap:anywhere]">{professional.user_name}</span>
          </button>
        );
      })}
    </div>
  );
};
