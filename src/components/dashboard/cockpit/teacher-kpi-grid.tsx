"use client";

import Link from "next/link";
import {
  StaggerContainer,
  StaggerItem,
  InteractiveCard,
} from "@/components/motion/motion-elements";
import { AnimatedCounter } from "@/components/motion/animated-counter";

export interface TeacherKpiGridProps {
  isSoloTeacher?: boolean;
  totalRombel: number;
  activeAssignmentsCount: number;
  uniqueMapelsCount: number;
  totalSiswaBinaan: number;
  totalJamMinggu: number;
  totalMenitMinggu?: number;
  totalTugasPerluDiperiksa: number;
  totalCbtAktif: number;
}

export function TeacherKpiGrid({
  isSoloTeacher = true,
  totalRombel,
  activeAssignmentsCount,
  uniqueMapelsCount,
  totalSiswaBinaan,
  totalJamMinggu,
  totalMenitMinggu = 0,
  totalTugasPerluDiperiksa,
  totalCbtAktif,
}: TeacherKpiGridProps) {
  return (
    <StaggerContainer
      staggerDelay={0.06}
      delayChildren={0.02}
      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4"
    >
      <StaggerItem>
        <Link href="/kelas-saya" className="block h-full group">
          <InteractiveCard
            hoverY={-3}
            hoverScale={1.02}
            className="h-full p-4 rounded-2xl bg-white/75 dark:bg-slate-900/75 backdrop-blur-[16px] border border-white/80 dark:border-white/15 shadow-[0_8px_24px_rgba(0,0,0,0.03)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.25)] hover:shadow-md transition-all flex flex-col justify-between cursor-pointer"
          >
            <span className="text-[13px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-[0.04em] block">
              {isSoloTeacher ? "Total Kelas" : "Rombel Diajar"}
            </span>
            <div className="mt-2.5">
              <div className="num text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight leading-none">
                <AnimatedCounter value={totalRombel} decimals={0} />
              </div>
              <div className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 mt-1 whitespace-nowrap">
                Rombel
              </div>
              <p className="text-[13px] font-normal text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                {activeAssignmentsCount} Kelas • {uniqueMapelsCount} Mapel
              </p>
            </div>
          </InteractiveCard>
        </Link>
      </StaggerItem>

      <StaggerItem>
        <Link href="/kelas-saya" className="block h-full group">
          <InteractiveCard
            hoverY={-3}
            hoverScale={1.02}
            className="h-full p-4 rounded-2xl bg-white/75 dark:bg-slate-900/75 backdrop-blur-[16px] border border-white/80 dark:border-white/15 shadow-[0_8px_24px_rgba(0,0,0,0.03)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.25)] hover:shadow-md transition-all flex flex-col justify-between cursor-pointer"
          >
            <span className="text-[13px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-[0.04em] block">
              {isSoloTeacher ? "Siswa Kelas" : "Siswa Binaan"}
            </span>
            <div className="mt-2.5">
              <div className="num text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight leading-none">
                <AnimatedCounter value={totalSiswaBinaan} decimals={0} />
              </div>
              <div className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 mt-1 whitespace-nowrap">
                Siswa
              </div>
              <p className="text-[13px] font-normal text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                Siswa terdaftar
              </p>
            </div>
          </InteractiveCard>
        </Link>
      </StaggerItem>

      <StaggerItem>
        <Link href="/jadwal-saya" className="block h-full group">
          <InteractiveCard
            hoverY={-3}
            hoverScale={1.02}
            className="h-full p-4 rounded-2xl bg-white/75 dark:bg-slate-900/75 backdrop-blur-[16px] border border-white/80 dark:border-white/15 shadow-[0_8px_24px_rgba(0,0,0,0.03)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.25)] hover:shadow-md transition-all flex flex-col justify-between cursor-pointer"
          >
            <span className="text-[13px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-[0.04em] block">
              Beban KBM
            </span>
            <div className="mt-2.5">
              <div className="num text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight leading-none">
                <AnimatedCounter value={totalJamMinggu} decimals={0} />
              </div>
              <div className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 mt-1 whitespace-nowrap">
                JP / Minggu
              </div>
              <p className="text-[13px] font-normal text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                {totalMenitMinggu > 0
                  ? `${totalMenitMinggu} mnt / mgg`
                  : "Belum dijadwalkan"}
              </p>
            </div>
          </InteractiveCard>
        </Link>
      </StaggerItem>

      <StaggerItem>
        <Link href="/sesi-pembelajaran" className="block h-full group">
          <InteractiveCard
            hoverY={-3}
            hoverScale={1.02}
            className="h-full p-4 rounded-2xl bg-white/75 dark:bg-slate-900/75 backdrop-blur-[16px] border border-white/80 dark:border-white/15 shadow-[0_8px_24px_rgba(0,0,0,0.03)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.25)] hover:shadow-md transition-all flex flex-col justify-between cursor-pointer"
          >
            <span className="text-[13px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-[0.04em] block">
              Koreksi Tugas
            </span>
            <div className="mt-2.5">
              <div className="num text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight leading-none">
                <AnimatedCounter value={totalTugasPerluDiperiksa} decimals={0} />
              </div>
              <div className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 mt-1 whitespace-nowrap">
                Tugas
              </div>
              <p className="text-[13px] font-normal text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                {totalTugasPerluDiperiksa > 0 ? "Perlu diperiksa" : "Sudah terkoreksi"}
              </p>
            </div>
          </InteractiveCard>
        </Link>
      </StaggerItem>

      <StaggerItem className="col-span-2 sm:col-span-1">
        <Link href="/cbt-ujian" className="block h-full group">
          <InteractiveCard
            hoverY={-3}
            hoverScale={1.02}
            className="h-full p-4 rounded-2xl bg-white/75 dark:bg-slate-900/75 backdrop-blur-[16px] border border-white/80 dark:border-white/15 shadow-[0_8px_24px_rgba(0,0,0,0.03)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.25)] hover:shadow-md transition-all flex flex-col justify-between cursor-pointer"
          >
            <span className="text-[13px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-[0.04em] block">
              CBT Aktif
            </span>
            <div className="mt-2.5">
              <div className="num text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight leading-none">
                <AnimatedCounter value={totalCbtAktif} decimals={0} />
              </div>
              <div className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 mt-1 whitespace-nowrap">
                Ujian CBT
              </div>
              <p className="text-[13px] font-normal text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                {totalCbtAktif > 0 ? "Ujian berlangsung" : "Belum ada ujian"}
              </p>
            </div>
          </InteractiveCard>
        </Link>
      </StaggerItem>
    </StaggerContainer>
  );
}
