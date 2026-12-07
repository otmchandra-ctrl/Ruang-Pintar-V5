"use client";

import Link from "next/link";
import {
  BookOpen,
  Calendar as CalendarIcon,
  ChevronRight,
  Clock,
  PlusCircle,
  School,
} from "lucide-react";
import { TeacherLiveBadge } from "./teacher-live-badge";
import type { ClassSummaryRow } from "@/lib/teacher/classes";
import {
  HARI_LABELS,
  formatJamKeLabel,
  type TimelineSummary,
} from "@/lib/teacher/schedules";

export function TeachingTimelineRail({
  classes = [],
  timelineSummary,
  schoolDisplay,
}: {
  classes?: ClassSummaryRow[];
  timelineSummary?: TimelineSummary;
  schoolDisplay: string;
}) {
  const todayBlocks = timelineSummary?.todayBlocks ?? [];
  const activeHero = timelineSummary?.activeHeroBlock ?? null;
  const otherBlocks = timelineSummary?.otherTodayBlocks ?? [];
  const nextBlock = timelineSummary?.nextBlock ?? null;
  const totalSchedules = timelineSummary?.totalSchedulesCount ?? 0;

  const activeBadgeLabel =
    activeHero?.status === "BERLANGSUNG"
      ? "Sedang Berlangsung"
      : activeHero?.status === "SELESAI"
        ? "Selesai Hari Ini"
        : "Sesi Berikutnya";

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="rounded-[28px] bg-white/70 dark:bg-slate-900/70 backdrop-blur-[24px] border border-white/80 dark:border-white/15 p-5 sm:p-6 shadow-[0_20px_50px_rgba(37,99,235,0.08)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.45)] space-y-3.5">
        <div className="space-y-1.5 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white tracking-tight">
              Jadwal Mengajar
            </h3>
            <TeacherLiveBadge />
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {todayBlocks.length > 0
              ? `${timelineSummary?.todayLabel}: ${todayBlocks.length} sesi mengajar`
              : nextBlock
                ? `Berikutnya: ${HARI_LABELS[nextBlock.hari]} ${nextBlock.jam_mulai} WIB`
                : classes.length > 0
                  ? `${classes.length} kelas aktif • belum dijadwalkan`
                  : "Belum ada kelas terjadwal"}
          </p>
        </div>

        {/* Kondisi 1: Ada sesi mengajar hari ini */}
        {activeHero ? (
          <div className="space-y-3.5 relative pl-4 border-l-2 border-dashed border-blue-200 dark:border-slate-700">
            <div className="relative">
              <div className="absolute -left-[23px] top-4 h-3.5 w-3.5 rounded-full bg-blue-600 ring-4 ring-white dark:ring-slate-900 shadow-sm" />

              <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] text-white shadow-lg shadow-blue-500/20 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <span className="inline-block font-mono text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/20 text-white border border-white/20">
                      {activeBadgeLabel}
                    </span>
                    <h4 className="text-sm sm:text-base font-extrabold line-clamp-1 text-white pt-1">
                      {activeHero.mata_pelajaran}
                    </h4>
                    <p className="text-xs text-blue-100 font-medium">
                      Kelas {activeHero.nama_kelas}
                      {activeHero.ruangan ? ` • ${activeHero.ruangan}` : ""}
                    </p>
                  </div>

                  <div className="p-2 rounded-xl bg-white/10 backdrop-blur-md text-white shrink-0">
                    <BookOpen className="h-4 w-4 text-white" />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-blue-100 font-mono font-semibold text-xs">
                  <Clock className="h-3.5 w-3.5 text-blue-200 shrink-0" />
                  <span>
                    {HARI_LABELS[activeHero.hari]},{" "}
                    {formatJamKeLabel(activeHero.jam_ke_mulai, activeHero.jam_ke_selesai)}
                  </span>
                  <span>•</span>
                  <span>
                    {activeHero.jam_mulai}–{activeHero.jam_selesai} WIB ({activeHero.durasi_menit} mnt)
                  </span>
                </div>

                <div className="pt-2 border-t border-white/20 flex items-center justify-between gap-2">
                  <Link
                    href={`/kelas-saya/${activeHero.class_id}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white font-semibold text-xs transition-all border border-white/20"
                  >
                    <span>Masuk Kelas</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href={`/presensi-kelas?classId=${activeHero.class_id}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white hover:bg-blue-50 text-[#2563EB] font-bold text-xs shadow-sm transition-all"
                  >
                    <span>Presensi Sesi</span>
                  </Link>
                </div>
              </div>
            </div>

            {otherBlocks.map((block) => (
              <div key={block.id} className="relative">
                <div className="absolute -left-[21px] top-3.5 h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-600 ring-4 ring-white dark:ring-slate-900" />
                <Link
                  href="/jadwal-saya"
                  className="p-3.5 rounded-2xl bg-white/85 dark:bg-slate-800/60 border border-slate-200/70 dark:border-white/10 hover:border-blue-300 transition-all flex items-center justify-between gap-3 shadow-2xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h5 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {block.mata_pelajaran}
                      </h5>
                      <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200/60">
                        {formatJamKeLabel(block.jam_ke_mulai, block.jam_ke_selesai)} • {block.jp_sesi} JP
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      Kelas {block.nama_kelas} • {block.durasi_menit} menit
                      {block.ruangan ? ` • ${block.ruangan}` : ""}
                    </p>
                  </div>

                  <div className="text-right font-mono shrink-0">
                    <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200 block">
                      {block.jam_mulai}
                    </span>
                    <span className="text-[10px] text-slate-400 block">
                      s/d {block.jam_selesai}
                    </span>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        ) : nextBlock ? (
          /* Kondisi 2: Hari ini libur/kosong, tapi jadwal minggu ini sudah diatur */
          <div className="space-y-3">
            <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  Jadwal Terdekat ({HARI_LABELS[nextBlock.hari]})
                </span>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                  {formatJamKeLabel(nextBlock.jam_ke_mulai, nextBlock.jam_ke_selesai)}
                </span>
              </div>

              <div>
                <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {nextBlock.nama_kelas} — {nextBlock.mata_pelajaran}
                </h4>
                <p className="text-xs font-mono text-slate-600 dark:text-slate-300 mt-1 flex items-center gap-1.5">
                  <Clock className="size-3.5 text-blue-600 shrink-0" />
                  <span>
                    {nextBlock.jam_mulai}–{nextBlock.jam_selesai} WIB ({nextBlock.jp_sesi} JP •{" "}
                    {nextBlock.durasi_menit} menit)
                  </span>
                </p>
              </div>
            </div>

            <Link
              href="/jadwal-saya"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 text-xs font-bold shadow-xs transition-colors"
            >
              <CalendarIcon className="size-3.5" />
              <span>Kelola Semua Jadwal ({totalSchedules})</span>
            </Link>
          </div>
        ) : classes.length === 0 ? (
          /* Kondisi 3a: Belum ada kelas */
          <div className="p-6 rounded-2xl bg-gradient-to-br from-blue-50/60 via-slate-50 to-indigo-50/40 dark:from-blue-950/40 dark:via-slate-900/70 dark:to-blue-900/30 border border-dashed border-blue-200/80 dark:border-blue-500/30 text-center space-y-2.5">
            <CalendarIcon className="h-8 w-8 text-blue-500/70 dark:text-blue-400 mx-auto" />
            <h4 className="font-mono text-xs font-bold text-slate-800 dark:text-white">
              Belum Ada Kelas Dibuat
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-xs mx-auto leading-relaxed">
              Buat kelas pertama Anda untuk mulai mengatur jadwal mengajar, presensi, dan nilai.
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
          /* Kondisi 3b: Sudah ada kelas, tapi belum ada jadwal hari/jam */
          <div className="space-y-3">
            {classes.slice(0, 3).map((cls, index) => (
              <Link
                key={cls.id}
                href="/jadwal-saya"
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
                      className={`text-xs leading-snug line-clamp-2 ${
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

            <Link
              href="/jadwal-saya"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 px-4 py-2.5 text-xs font-bold transition-colors"
            >
              <Clock className="size-3.5" />
              <span>Atur Hari &amp; Jam Mengajar</span>
            </Link>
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
