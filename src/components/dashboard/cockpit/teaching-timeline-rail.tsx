"use client";

import Link from "next/link";
import { Calendar as CalendarIcon, ChevronRight, School, PlusCircle } from "lucide-react";
import { TeacherLiveBadge } from "./teacher-live-badge";
import type { ClassSummaryRow } from "@/lib/teacher/classes";

export function TeachingTimelineRail({
  classes = [],
  schoolDisplay,
}: {
  classes?: ClassSummaryRow[];
  schoolDisplay: string;
}) {
  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="rounded-[28px] bg-white/70 dark:bg-slate-900/70 backdrop-blur-[24px] border border-white/80 dark:border-white/15 p-5 sm:p-6 shadow-[0_20px_50px_rgba(37,99,235,0.08)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.45)] space-y-3.5">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white tracking-tight">
              Kelas &amp; Jadwal Mengajar
            </h3>
            <span className="text-[11px] text-slate-400 dark:text-slate-500">
              {classes.length > 0
                ? `${classes.length} kelas aktif di ruang kerja Anda`
                : "Belum ada kelas terjadwal"}
            </span>
          </div>

          <TeacherLiveBadge />
        </div>

        {classes.length === 0 ? (
          <div className="p-6 rounded-2xl bg-gradient-to-br from-blue-50/60 via-slate-50 to-indigo-50/40 dark:from-blue-950/40 dark:via-slate-900/70 dark:to-blue-900/30 border border-dashed border-blue-200/80 dark:border-blue-500/30 text-center space-y-2.5">
            <CalendarIcon className="h-8 w-8 text-blue-500/70 dark:text-blue-400 mx-auto" />
            <h4 className="font-mono text-xs font-bold text-slate-800 dark:text-white">
              Belum Ada Kelas Dibuat
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-xs mx-auto leading-relaxed">
              Buat kelas pertama Anda untuk mulai mencatat data siswa, presensi, dan nilai.
            </p>
            <Link
              href="/kelas-saya"
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 text-xs font-bold shadow-sm transition-colors"
            >
              <PlusCircle className="size-3.5" />
              <span>Buat Kelas Pertama</span>
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {classes.slice(0, 4).map((cls, index) => (
              <Link
                key={cls.id}
                href="/kelas-saya"
                className={`block p-3.5 rounded-2xl transition-all border ${
                  index === 0
                    ? "bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] text-white border-blue-500 shadow-md shadow-blue-500/20"
                    : "bg-white/85 dark:bg-slate-800/70 border-slate-200/70 dark:border-white/10 hover:border-blue-300 text-slate-900 dark:text-white"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider ${
                        index === 0 ? "text-blue-100" : "text-blue-600 dark:text-blue-400"
                      }`}
                    >
                      {cls.tingkat ? `Tingkat ${cls.tingkat}` : "Kelas Aktif"} •{" "}
                      {cls.tahun_ajaran || "2026/2027"}
                    </span>
                    <h4 className="text-sm font-extrabold truncate">{cls.nama_kelas}</h4>
                    <p
                      className={`text-xs truncate ${
                        index === 0 ? "text-blue-100" : "text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      {cls.mata_pelajaran} • {cls.jp_per_minggu ?? 2} JP ({cls.menit_per_jp ?? 45}m)
                    </p>
                  </div>
                  <ChevronRight
                    className={`size-4 shrink-0 ${
                      index === 0 ? "text-white" : "text-slate-400"
                    }`}
                  />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-[28px] bg-white/70 dark:bg-slate-900/70 backdrop-blur-[20px] border border-white/80 dark:border-white/15 p-5 sm:p-6 shadow-[0_12px_36px_rgba(0,0,0,0.04)] dark:shadow-[0_12px_36px_rgba(0,0,0,0.4)] space-y-3.5">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="font-mono text-sm sm:text-base font-extrabold text-slate-900 dark:text-white tracking-tight">
              Agenda &amp; Konteks Sekolah
            </h3>
            <span className="text-[11px] text-slate-400 dark:text-slate-500">
              {schoolDisplay}
            </span>
          </div>

          <Link
            href="/kalender-akademik"
            className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-0.5"
          >
            <span>Semua</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="py-5 px-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-blue-500/10 text-center flex flex-col items-center justify-center space-y-2">
          <div className="h-10 w-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shadow-2xs">
            <School className="h-5 w-5" />
          </div>
          <h4 className="font-mono text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
            Ruang Kerja Siap Digunakan
          </h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-xs mx-auto leading-relaxed">
            Kalender akademik &amp; pengumuman resmi sekolah akan muncul otomatis saat modul komunikasi diaktifkan.
          </p>
        </div>
      </div>
    </div>
  );
}
