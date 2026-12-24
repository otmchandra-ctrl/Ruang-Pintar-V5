"use client";

import Link from "next/link";
import { Clock, ShieldCheck } from "lucide-react";

export interface TeacherTrialPillProps {
  teacherMode: "TRIAL" | "JOIN" | null;
  isTrialActive: boolean;
  daysRemaining: number;
  hasPaidPlan?: boolean;
  activePlanLabel?: string | null;
}

export function TeacherTrialPill({
  teacherMode,
  isTrialActive,
  daysRemaining,
  hasPaidPlan = false,
  activePlanLabel,
}: TeacherTrialPillProps) {
  if (hasPaidPlan) {
    return (
      <div
        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50/90 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[13px] font-semibold tracking-[0.04em] border border-emerald-200/80 dark:border-emerald-800/60 shadow-2xs"
        title="Paket langganan aktif"
      >
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
        <span>{activePlanLabel || "Guru Pro"}</span>
      </div>
    );
  }

  if (teacherMode === "JOIN") {
    return (
      <div
        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50/90 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 text-[13px] font-semibold tracking-[0.04em] border border-emerald-200/80 dark:border-emerald-800/60 shadow-2xs"
        title="Terhubung ke sekolah mitra"
      >
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
        <span>Sekolah Terhubung</span>
      </div>
    );
  }

  return (
    <Link
      href="/#biaya"
      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50/90 hover:bg-blue-100/90 dark:bg-blue-950/50 dark:hover:bg-blue-900/60 text-[#2563EB] dark:text-blue-400 text-[13px] font-semibold tracking-[0.04em] border border-blue-200/80 dark:border-blue-800/60 shadow-2xs transition-all group"
      title="Status masa coba gratis 30 hari"
    >
      <Clock className="h-3.5 w-3.5 group-hover:rotate-12 transition-transform" />
      <span>
        {isTrialActive ? `Uji Coba: ${daysRemaining} Hari` : "Masa Trial Berakhir"}
      </span>
      <span className="hidden sm:inline text-[13px] text-blue-600 dark:text-blue-300 font-normal">
        (Upgrade)
      </span>
    </Link>
  );
}
