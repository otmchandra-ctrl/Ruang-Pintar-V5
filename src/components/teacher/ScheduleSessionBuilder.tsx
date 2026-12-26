"use client";

import * as React from "react";
import { Plus, Trash2 } from "lucide-react";
import { TimePicker24H } from "@/components/ui/time-picker-24h";
import {
  HARI_LABELS,
  HARI_OPTIONS,
  calculateEndTime,
  computeTotalJpFromSessions,
  formatJamKeLabel,
  type HariBelajar,
  type ScheduleDraftSession,
} from "@/lib/teacher/schedules";

export interface ScheduleSessionBuilderProps {
  sessions: ScheduleDraftSession[];
  onChange: (next: ScheduleDraftSession[]) => void;
  menitPerJp?: number;
  disabled?: boolean;
  allowEmpty?: boolean;
  idPrefix?: string;
}

const NEXT_DAY_SUGGESTION: HariBelajar[] = [
  "SENIN",
  "KAMIS",
  "SELASA",
  "JUMAT",
  "RABU",
  "SABTU",
];

/**
 * Clean multi-session schedule builder (style inspired by V4 Gambar 3, enhanced with
 * 24-hour WIB picker, automatic end-time math, and live session summary).
 */
export function ScheduleSessionBuilder({
  sessions,
  onChange,
  menitPerJp = 45,
  disabled = false,
  allowEmpty = true,
  idPrefix = "sched",
}: ScheduleSessionBuilderProps) {
  const safeMenitPerJp = Math.max(15, Math.min(120, menitPerJp || 45));

  const updateRow = (index: number, patch: Partial<ScheduleDraftSession>) => {
    const next = sessions.map((row, idx) => {
      if (idx !== index) return row;
      const merged: ScheduleDraftSession = { ...row, ...patch };
      if (merged.jamKeSelesai < merged.jamKeMulai) {
        merged.jamKeSelesai = merged.jamKeMulai;
      }

      if (
        patch.jamMulai !== undefined ||
        patch.jamKeMulai !== undefined ||
        patch.jamKeSelesai !== undefined
      ) {
        if (patch.jamSelesai === undefined) {
          const jpCount = Math.max(1, merged.jamKeSelesai - merged.jamKeMulai + 1);
          merged.jamSelesai = calculateEndTime(merged.jamMulai, jpCount, safeMenitPerJp);
        }
      }

      return merged;
    });
    onChange(next);
  };

  const addRow = () => {
    const usedDays = new Set(sessions.map((s) => s.hari));
    const suggestedDay =
      NEXT_DAY_SUGGESTION.find((d) => !usedDays.has(d)) ?? "SELASA";
    const last = sessions[sessions.length - 1];
    const startJp = last ? last.jamKeMulai : 1;
    const endJp = last ? last.jamKeSelesai : 2;
    const startTime = last ? last.jamMulai : "08:00";
    const endTime = calculateEndTime(
      startTime,
      Math.max(1, endJp - startJp + 1),
      safeMenitPerJp
    );

    onChange([
      ...sessions,
      {
        hari: suggestedDay,
        jamKeMulai: startJp,
        jamKeSelesai: endJp,
        jamMulai: startTime,
        jamSelesai: endTime,
      },
    ]);
  };

  const removeRow = (index: number) => {
    if (!allowEmpty && sessions.length <= 1) return;
    onChange(sessions.filter((_, idx) => idx !== index));
  };

  const totalJp = computeTotalJpFromSessions(sessions, 0);

  return (
    <div className="space-y-3">
      {sessions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 p-4 text-center space-y-2">
          <p className="text-[13px] font-semibold text-slate-600 dark:text-slate-300">
            Belum ada sesi jadwal ditambahkan (bisa diatur nanti dari menu Jadwal Saya).
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {sessions.map((row, idx) => {
            const canDelete = allowEmpty || sessions.length > 1;
            return (
              <div
                key={`${idx}-${row.hari}`}
                className="rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/75 dark:bg-[#0F172A]/85 p-3.5 space-y-3"
              >
                <div className="grid grid-cols-12 gap-2 items-end">
                  <div className="col-span-5 sm:col-span-3 space-y-1">
                    <label
                      htmlFor={`${idPrefix}-jam-mulai-${idx}`}
                      className="text-[13px] font-semibold text-slate-600 dark:text-slate-300 block"
                    >
                      Jam Ke
                    </label>
                    <select
                      id={`${idPrefix}-jam-mulai-${idx}`}
                      value={row.jamKeMulai}
                      disabled={disabled}
                      onChange={(e) => {
                        const startJp = Number(e.target.value);
                        const span = Math.max(0, row.jamKeSelesai - row.jamKeMulai);
                        updateRow(idx, {
                          jamKeMulai: startJp,
                          jamKeSelesai: Math.min(12, startJp + span),
                        });
                      }}
                      className="h-9.5 w-full rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0F172A] px-2.5 text-[13px] font-semibold text-slate-900 dark:text-slate-100"
                    >
                      {Array.from({ length: 12 }, (_, n) => n + 1).map((n) => (
                        <option key={n} value={n}>
                          Ke-{n}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-span-5 sm:col-span-3 space-y-1">
                    <label
                      htmlFor={`${idPrefix}-jam-selesai-${idx}`}
                      className="text-[13px] font-semibold text-slate-600 dark:text-slate-300 block"
                    >
                      Sampai
                    </label>
                    <select
                      id={`${idPrefix}-jam-selesai-${idx}`}
                      value={row.jamKeSelesai}
                      disabled={disabled}
                      onChange={(e) => updateRow(idx, { jamKeSelesai: Number(e.target.value) })}
                      className="h-9.5 w-full rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0F172A] px-2.5 text-[13px] font-semibold text-slate-900 dark:text-slate-100"
                    >
                      {Array.from({ length: 12 }, (_, n) => n + 1)
                        .filter((n) => n >= row.jamKeMulai)
                        .map((n) => (
                          <option key={n} value={n}>
                            Ke-{n}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div className="col-span-10 sm:col-span-5 space-y-1">
                    <label
                      htmlFor={`${idPrefix}-hari-${idx}`}
                      className="text-[13px] font-semibold text-slate-600 dark:text-slate-300 block"
                    >
                      Hari
                    </label>
                    <select
                      id={`${idPrefix}-hari-${idx}`}
                      value={row.hari}
                      disabled={disabled}
                      onChange={(e) =>
                        updateRow(idx, { hari: e.target.value as HariBelajar })
                      }
                      className="h-9.5 w-full rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0F172A] px-2.5 text-[13px] font-semibold text-slate-900 dark:text-slate-100"
                    >
                      {HARI_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                      <option value="MINGGU">Minggu</option>
                    </select>
                  </div>

                  <div className="col-span-2 sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      disabled={disabled || !canDelete}
                      onClick={() => removeRow(idx)}
                      aria-label={`Hapus sesi ${idx + 1}`}
                      title={canDelete ? "Hapus sesi ini" : "Minimal 1 sesi"}
                      className="h-9.5 w-9.5 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <TimePicker24H
                    id={`${idPrefix}-start-${idx}`}
                    label="Jam mulai (24 Jam)"
                    value={row.jamMulai}
                    disabled={disabled}
                    onChange={(val) => updateRow(idx, { jamMulai: val })}
                  />
                  <TimePicker24H
                    id={`${idPrefix}-end-${idx}`}
                    label="Jam selesai (24 Jam)"
                    value={row.jamSelesai}
                    disabled={disabled}
                    onChange={(val) => updateRow(idx, { jamSelesai: val })}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Daftar sesi preview card (clean summary like Gambar 3) */}
      {sessions.length > 0 && (
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-[#0F172A] p-3.5 space-y-2">
          <div className="flex items-center justify-between text-[13px]">
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              Daftar sesi
            </span>
            <span className="text-[13px] font-semibold text-blue-600 dark:text-blue-400">
              {totalJp} JP / minggu • {safeMenitPerJp}m/JP
            </span>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {sessions.map((row, idx) => (
              <div
                key={`preview-${idx}`}
                className="py-1.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2 text-[13px]"
              >
                <span className="font-semibold tracking-[0.04em] text-slate-800 dark:text-slate-200">
                  {formatJamKeLabel(row.jamKeMulai, row.jamKeSelesai)}
                </span>
                <span className="text-slate-600 dark:text-slate-300 font-semibold">
                  {HARI_LABELS[row.hari]},{" "}
                  <span className="num">
                    {row.jamMulai}–{row.jamSelesai} WIB
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        disabled={disabled}
        onClick={addRow}
        className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 px-3.5 py-2 text-[13px] font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors cursor-pointer"
      >
        <Plus className="size-3.5" />
        <span>Tambah jam mengajar</span>
      </button>
    </div>
  );
}
