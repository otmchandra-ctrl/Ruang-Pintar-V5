"use client";

import * as React from "react";
import { Clock } from "lucide-react";

const HOURS_24 = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES_60 = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));

export interface TimePicker24HProps {
  id: string;
  label: string;
  value: string;
  onChange: (hhmm: string) => void;
  disabled?: boolean;
  suffix?: string;
}

/**
 * Locale-independent 24-hour time selector (00:00–23:59) so browsers never render AM/PM.
 */
export function TimePicker24H({
  id,
  label,
  value,
  onChange,
  disabled = false,
  suffix = "WIB",
}: TimePicker24HProps) {
  const [rawHour = "07", rawMinute = "30"] = (value || "07:30").split(":");
  const hour = HOURS_24.includes(rawHour) ? rawHour : "07";
  const minute = MINUTES_60.includes(rawMinute) ? rawMinute : "00";

  return (
    <div>
      <label
        htmlFor={`${id}-hour`}
        className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1"
      >
        {label}
      </label>
      <div className="flex items-center gap-1 h-10 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0F172A] focus-within:ring-2 focus-within:ring-blue-500/30 focus-within:border-blue-600 transition-colors">
        <Clock className="size-3.5 text-slate-500 shrink-0 mr-0.5" aria-hidden="true" />
        <select
          id={`${id}-hour`}
          aria-label={`${label} (Jam)`}
          value={hour}
          disabled={disabled}
          onChange={(e) => onChange(`${e.target.value}:${minute}`)}
          className="num text-[13px] sm:text-sm font-bold bg-transparent text-slate-900 dark:text-slate-100 focus:outline-none cursor-pointer"
        >
          {HOURS_24.map((h) => (
            <option key={h} value={h} className="bg-white dark:bg-slate-900">
              {h}
            </option>
          ))}
        </select>
        <span className="num text-[13px] font-bold text-slate-600 dark:text-slate-400 select-none">:</span>
        <select
          id={`${id}-minute`}
          aria-label={`${label} (Menit)`}
          value={minute}
          disabled={disabled}
          onChange={(e) => onChange(`${hour}:${e.target.value}`)}
          className="num text-[13px] sm:text-sm font-bold bg-transparent text-slate-900 dark:text-slate-100 focus:outline-none cursor-pointer"
        >
          {MINUTES_60.map((m) => (
            <option key={m} value={m} className="bg-white dark:bg-slate-900">
              {m}
            </option>
          ))}
        </select>
        {suffix && (
          <span className="ml-auto num text-[13px] font-semibold text-slate-600 dark:text-slate-400 select-none">
            {suffix}
          </span>
        )}
      </div>
    </div>
  );
}
