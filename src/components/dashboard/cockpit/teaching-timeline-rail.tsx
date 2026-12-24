"use client";

import Link from "next/link";
import {
  BookOpen,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronRight,
  Clock,
  PlusCircle,
} from "lucide-react";
import { TeacherLiveBadge } from "./teacher-live-badge";
import type { ClassSummaryRow } from "@/lib/teacher/classes";
import { HARI_LABELS, type TimelineSummary } from "@/lib/teacher/schedules";

export function TeachingTimelineRail({
  classes = [],
  timelineSummary,
}: {
  classes?: ClassSummaryRow[];
  timelineSummary?: TimelineSummary;
  schoolDisplay?: string;
}) {
  const todayBlocks = timelineSummary?.todayBlocks ?? [];
  const allTodayFinished = timelineSummary?.allTodayFinished ?? false;
  const activeHero = timelineSummary?.activeHeroBlock ?? null;
  const otherTodayBlocks = timelineSummary?.otherTodayBlocks ?? [];
  const nextDayBlocks = timelineSummary?.nextDayBlocks ?? [];

  const isTodayMode = Boolean(activeHero);
  const heroBlock = activeHero ?? nextDayBlocks[0] ?? null;
  const secondaryBlocks = isTodayMode ? otherTodayBlocks : nextDayBlocks.slice(1);

  const heroStatusBadge = (() => {
    if (!heroBlock) return "";
    if (isTodayMode) {
      if (allTodayFinished) return "SEMUA SESI SELESAI";
      if (heroBlock.status === "BERLANGSUNG") return "SEDANG BERLANGSUNG";
      return "SESI BERIKUTNYA";
    }
    return `JADWAL ${HARI_LABELS[heroBlock.hari].toUpperCase()}`;
  })();

  const headerSubtitle = (() => {
    if (todayBlocks.length > 0) {
      return `${todayBlocks.length} sesi mengajar hari ini`;
    }
    if (nextDayBlocks.length > 0) {
      return `${nextDayBlocks.length} sesi terjadwal hari ${HARI_LABELS[nextDayBlocks[0].hari]}`;
    }
    if (classes.length > 0) {
      return `${classes.length} kelas aktif • belum dijadwalkan`;
    }
    return "Belum ada kelas terjadwal";
  })();

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Card 1: Jadwal Mengajar (Exact V4 Layout) */}
      <div className="rounded-[28px] bg-white/85 dark:bg-slate-900/80 backdrop-blur-[20px] border border-slate-200/70 dark:border-white/15 p-5 sm:p-6 shadow-[0_16px_40px_rgba(15,23,42,0.04)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.45)] space-y-4">
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="space-y-0.5 min-w-0">
            <h3 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
              Jadwal Mengajar
            </h3>
            <p className="text-[13px] text-slate-600 dark:text-slate-400">{headerSubtitle}</p>
          </div>
          <TeacherLiveBadge />
        </div>

        {heroBlock ? (
          <div className="space-y-3 relative pl-4 border-l-2 border-dashed border-blue-200/90 dark:border-slate-700">
            {/* Hero Session Card (#2563EB) */}
            <div className="relative">
              <div className="absolute -left-[23px] top-4 h-3 w-3 rounded-full bg-[#2563EB] ring-4 ring-white dark:ring-slate-900 shadow-xs" />

              <div className="p-4 sm:p-5 rounded-2xl bg-[#2563EB] text-white shadow-[0_12px_28px_rgba(37,99,235,0.22)] space-y-3.5">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="space-y-1 min-w-0">
                    <span className="inline-block text-[13px] font-semibold uppercase tracking-[0.04em] px-2.5 py-0.5 rounded-full bg-white/18 text-white">
                      {heroStatusBadge}
                    </span>
                    <h4 className="text-sm sm:text-base font-semibold text-white leading-snug line-clamp-1 pt-0.5">
                      {heroBlock.mata_pelajaran}
                    </h4>
                    <p className="text-[13px] text-blue-100 font-medium truncate">
                      Kelas {heroBlock.nama_kelas} • {heroBlock.ruangan || "Ruang Kelas"}
                    </p>
                  </div>

                  <div className="h-8 w-8 rounded-xl bg-white/14 flex items-center justify-center text-white shrink-0">
                    <BookOpen className="h-4 w-4 text-white" />
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-blue-50 num font-semibold text-[13px]">
                  <Clock className="h-3.5 w-3.5 text-blue-200 shrink-0" />
                  <span>
                    {heroBlock.jam_mulai} - {heroBlock.jam_selesai}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <Link
                    href={`/kelas-saya/${heroBlock.class_id}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/14 hover:bg-white/24 text-white font-semibold text-[13px] transition-colors border border-white/25"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                    <span>Masuk Kelas</span>
                  </Link>
                  <Link
                    href={`/presensi-kelas?classId=${heroBlock.class_id}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white hover:bg-blue-50 text-[#2563EB] font-semibold text-[13px] shadow-xs transition-colors"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Presensi Sesi Ini</span>
                  </Link>
                </div>
              </div>
            </div>

            {/* Secondary Session Cards (Exact V4 3-part row: Subject + JP pill | Start/End Time | > + Presensi) */}
            {secondaryBlocks.map((block) => (
              <div key={block.id} className="relative">
                <div className="absolute -left-[22px] top-4 h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-600 ring-4 ring-white dark:ring-slate-900" />
                <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800/60 border border-slate-200/80 dark:border-white/10 hover:border-blue-300/80 transition-colors flex items-center justify-between gap-2.5 shadow-2xs">
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <h5 className="text-[13px] font-semibold text-slate-900 dark:text-white truncate">
                        {block.mata_pelajaran}
                      </h5>
                      <span className="text-[13px] font-semibold tracking-[0.04em] px-1.5 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/70 text-blue-600 dark:text-blue-300 shrink-0">
                        {block.jp_sesi} JP
                      </span>
                    </div>
                    <p className="text-[13px] text-slate-600 dark:text-slate-400 truncate">
                      Kelas {block.nama_kelas} • {block.ruangan || "Ruang Kelas"}
                    </p>
                  </div>

                  <div className="text-right num shrink-0">
                    <span className="text-[13px] font-bold text-slate-800 dark:text-slate-100 block leading-tight">
                      {block.jam_mulai}
                    </span>
                    <span className="text-[13px] text-slate-600 dark:text-slate-400 block leading-tight">
                      s/d {block.jam_selesai}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <Link
                      href={`/kelas-saya/${block.class_id}`}
                      aria-label={`Masuk kelas ${block.nama_kelas}`}
                      title={`Masuk Kelas ${block.nama_kelas}`}
                      className="h-7 w-7 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900 hover:border-blue-400 hover:text-blue-600 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      href={`/presensi-kelas?classId=${block.class_id}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-blue-50/80 hover:bg-blue-100 dark:bg-blue-950/60 dark:hover:bg-blue-900/60 text-blue-600 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800 text-[13px] font-semibold transition-colors"
                    >
                      <CheckCircle2 className="h-3 w-3 shrink-0" />
                      <span>Presensi</span>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : classes.length === 0 ? (
          <div className="p-6 rounded-2xl bg-slate-50/80 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-700 text-center space-y-2.5">
            <CalendarIcon className="h-7 w-7 text-slate-400 mx-auto" />
            <h4 className="text-[13px] sm:text-sm font-semibold text-slate-800 dark:text-white">
              Belum Ada Kelas Dibuat
            </h4>
            <p className="text-[13px] text-slate-600 dark:text-slate-400 max-w-xs mx-auto leading-normal">
              Buat kelas pertama Anda untuk mulai mengatur jadwal mengajar, presensi, dan nilai.
            </p>
            <Link
              href="/kelas-saya"
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 text-[13px] font-semibold shadow-xs transition-colors"
            >
              <PlusCircle className="size-3.5" />
              <span>Buat Kelas Pertama</span>
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {classes.slice(0, 3).map((cls) => (
              <Link
                key={cls.id}
                href="/jadwal-saya"
                className="block p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/80 dark:border-white/10 hover:border-blue-300 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="text-[13px] font-semibold text-slate-900 dark:text-white truncate">
                      {cls.mata_pelajaran}
                    </h4>
                    <p className="text-[13px] text-slate-600 dark:text-slate-400 truncate">
                      Kelas {cls.nama_kelas} • {cls.jp_per_minggu ?? 2} JP ({cls.menit_per_jp ?? 45}m)
                    </p>
                  </div>
                  <ChevronRight className="size-4 text-slate-500 shrink-0" />
                </div>
              </Link>
            ))}

            <Link
              href="/jadwal-saya"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 text-[13px] font-semibold transition-colors"
            >
              <Clock className="size-3.5" />
              <span>Atur Hari &amp; Jam Mengajar</span>
            </Link>
          </div>
        )}
      </div>

      {/* Card 2: Agenda & Pengumuman (Exact V4 Layout) */}
      <div className="rounded-[28px] bg-white/85 dark:bg-slate-900/80 backdrop-blur-[20px] border border-slate-200/70 dark:border-white/15 p-5 sm:p-6 shadow-[0_12px_36px_rgba(15,23,42,0.03)] dark:shadow-[0_12px_36px_rgba(0,0,0,0.4)] space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-0.5">
            <h3 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
              Agenda &amp; Pengumuman
            </h3>
            <p className="text-[13px] text-slate-600 dark:text-slate-400">
              Kegiatan akademik dan informasi resmi sekolah
            </p>
          </div>

          <Link
            href="/kalender-akademik"
            className="text-[13px] font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-0.5 shrink-0 pt-1"
          >
            <span>Semua</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="py-6 px-4 rounded-2xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 text-center flex flex-col items-center justify-center space-y-1.5">
          <CalendarIcon className="h-6 w-6 text-slate-500 dark:text-slate-400 mb-0.5" />
          <h4 className="text-[13px] sm:text-sm font-semibold text-slate-800 dark:text-slate-200">
            Belum Ada Agenda Terdekat
          </h4>
          <p className="text-[13px] text-slate-600 dark:text-slate-400 max-w-xs mx-auto leading-normal">
            Kalender akademik sekolah belum memiliki jadwal kegiatan mendatang
          </p>
        </div>
      </div>
    </div>
  );
}
