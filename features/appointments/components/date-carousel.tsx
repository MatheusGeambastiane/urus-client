"use client";

import type { DateOption } from "../utils/date";

type DateCarouselProps = {
  options: DateOption[];
  selected: string;
  onSelect: (value: string) => void;
};

export const DateCarousel = ({
  options,
  selected,
  onSelect,
}: DateCarouselProps) => {
  return (
    <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 scrollbar-hide md:mx-0 md:px-0">
      {options.map((option) => {
        const isActive = option.key === selected;
        return (
          <button
            key={option.key}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelect(option.key)}
            className={`min-w-20 rounded-2xl px-3 py-2 text-left text-sm transition ${
              isActive
                ? "bg-ink-900 text-white"
                : "bg-white text-ink-700"
            } shadow-soft`}
          >
            <span className="block text-xs uppercase tracking-[0.2em] opacity-70">
              {option.weekday}
            </span>
            <span className="block whitespace-nowrap text-sm font-semibold">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
};
