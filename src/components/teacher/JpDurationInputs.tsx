"use client";

import * as React from "react";
import { Input } from "@/components/ui/input";

const JP_PRESETS = [2, 3, 4] as const;
const MENIT_PRESETS = [35, 40, 45] as const;

export interface JpDurationInputsProps {
  jpPerMinggu: number;
  menitPerJp: number;
  onJpChange: (value: number) => void;
  onMenitChange: (value: number) => void;
  disabled?: boolean;
  idPrefix?: string;
}

/**
 * Shared compact selector for weekly JP load and minutes per JP across onboarding and class forms.
 */
export function JpDurationInputs({
  jpPerMinggu,
  menitPerJp,
  onJpChange,
  onMenitChange,
  disabled = false,
  idPrefix = "class",
}: JpDurationInputsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div className="space-y-1.5">
        <label
          htmlFor={`${idPrefix}-jp`}
          className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block"
        >
          Beban (JP / Minggu)
        </label>
        <div className="flex items-center gap-1.5">
          {JP_PRESETS.map((preset) => {
            const active = jpPerMinggu === preset;
            return (
              <button
                key={preset}
                type="button"
                disabled={disabled}
                onClick={() => onJpChange(preset)}
                className={`px-2.5 h-9 rounded-xl text-[13px] font-semibold border transition-all cursor-pointer shrink-0 ${
                  active
                    ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                    : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-300"
                }`}
              >
                <span className="num">{preset}</span> JP
              </button>
            );
          })}
          <Input
            id={`${idPrefix}-jp`}
            type="number"
            min={1}
            max={40}
            value={jpPerMinggu || ""}
            disabled={disabled}
            onChange={(e) => {
              const parsed = Number.parseInt(e.target.value, 10);
              onJpChange(Number.isFinite(parsed) ? parsed : 1);
            }}
            aria-label="Jumlah JP per minggu"
            inputSize="sm"
            className="w-16 text-center num font-semibold"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor={`${idPrefix}-menit`}
          className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block"
        >
          Durasi 1 JP (Menit)
        </label>
        <div className="flex items-center gap-1.5">
          {MENIT_PRESETS.map((preset) => {
            const active = menitPerJp === preset;
            return (
              <button
                key={preset}
                type="button"
                disabled={disabled}
                onClick={() => onMenitChange(preset)}
                className={`px-2.5 h-9 rounded-xl text-[13px] font-semibold border transition-all cursor-pointer shrink-0 ${
                  active
                    ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                    : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-300"
                }`}
              >
                <span className="num">{preset}</span>m
              </button>
            );
          })}
          <Input
            id={`${idPrefix}-menit`}
            type="number"
            min={15}
            max={120}
            value={menitPerJp || ""}
            disabled={disabled}
            onChange={(e) => {
              const parsed = Number.parseInt(e.target.value, 10);
              onMenitChange(Number.isFinite(parsed) ? parsed : 45);
            }}
            aria-label="Durasi menit per JP"
            inputSize="sm"
            className="w-16 text-center num font-semibold"
          />
        </div>
      </div>
    </div>
  );
}
