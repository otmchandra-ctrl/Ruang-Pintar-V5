import Image from "next/image";
import Link from "next/link";
import { GraduationCap, ClipboardCheck, BookOpen } from "lucide-react";
import type { ShellUser } from "@/components/shell/navigation";
import type { ClassSummaryRow, TeacherDashboardMetrics } from "@/lib/teacher/classes";
import {
  HARI_LABELS,
  formatJamKeLabel,
  getTimelineSummary,
  type TeachingScheduleRow,
} from "@/lib/teacher/schedules";
import {
  computeAttendanceDashboardSummary,
  type AttendanceRecordRow,
  type TeachingSessionRow,
} from "@/lib/teacher/attendance";
import {
  computeClassPerformanceSummary,
  type AssessmentRow,
  type GradeEntryRow,
} from "@/lib/teacher/grades";
import { TeacherTrialPill } from "./cockpit/teacher-trial-pill";
import { TeacherHeroActions } from "./cockpit/teacher-hero-actions";
import { TeacherKpiGrid } from "./cockpit/teacher-kpi-grid";
import { PerformanceBarChart } from "./cockpit/performance-bar-chart";
import { TeacherAttendanceCard } from "./cockpit/teacher-attendance-card";
import { TeachingTimelineRail } from "./cockpit/teaching-timeline-rail";
import { TeacherOnboardingGate } from "./teacher-onboarding-modal";

export interface TeacherDashboardProps {
  user: ShellUser;
  classes: ClassSummaryRow[];
  schedules?: TeachingScheduleRow[];
  attendanceSessions?: TeachingSessionRow[];
  attendanceRecords?: AttendanceRecordRow[];
  assessments?: AssessmentRow[];
  gradeEntries?: GradeEntryRow[];
  todayDateStr?: string;
  metrics: TeacherDashboardMetrics;
}

export function TeacherDashboard({
  user,
  classes,
  schedules = [],
  attendanceSessions = [],
  attendanceRecords = [],
  assessments = [],
  gradeEntries = [],
  todayDateStr,
  metrics,
}: TeacherDashboardProps) {
  const schoolDisplay =
    user.school_name ||
    (user.teacher_mode === "TRIAL"
      ? "Ruang Kelas Mandiri (Trial 30 Hari)"
      : "Belum terhubung ke sekolah");

  const timelineSummary = getTimelineSummary(schedules, classes);
  const attendanceSummary = computeAttendanceDashboardSummary(
    attendanceSessions,
    attendanceRecords,
    todayDateStr
  );
  const performanceSummary = computeClassPerformanceSummary(
    classes,
    assessments,
    gradeEntries
  );

  const heroDescription = (() => {
    if (timelineSummary.todayBlocks.length > 0 && timelineSummary.activeHeroBlock) {
      const hero = timelineSummary.activeHeroBlock;
      return `Anda memiliki ${timelineSummary.todayBlocks.length} sesi mengajar hari ini. Sesi ${
        hero.status === "BERLANGSUNG" ? "berlangsung" : "terdekat"
      }: ${hero.nama_kelas} • ${hero.mata_pelajaran} (${formatJamKeLabel(
        hero.jam_ke_mulai,
        hero.jam_ke_selesai
      )}, ${hero.jam_mulai}–${hero.jam_selesai} WIB).`;
    }
    if (timelineSummary.nextBlock) {
      const next = timelineSummary.nextBlock;
      return `Tidak ada jadwal mengajar hari ini. Jadwal berikutnya: ${HARI_LABELS[next.hari]}, ${formatJamKeLabel(
        next.jam_ke_mulai,
        next.jam_ke_selesai
      )} (${next.jam_mulai}–${next.jam_selesai} WIB) — ${next.nama_kelas} • ${next.mata_pelajaran}.`;
    }
    if (metrics.totalRombel === 0) {
      return `Selamat datang di Ruang Pintar (${schoolDisplay}). Buat kelas pertama Anda melalui tombol Kelola Kelas Saya untuk mulai mencatat siswa dan jadwal mengajar.`;
    }
    return `Anda mengelola ${metrics.totalRombel} kelas aktif dengan total ${metrics.totalSiswaBinaan} siswa pada ${metrics.uniqueMapelsCount} mata pelajaran. Atur hari & jam mengajar di menu Jadwal Mengajar.`;
  })();

  const rombelOptions = classes.map((c) => ({
    id: c.id,
    nama: c.nama_kelas,
  }));

  return (
    <div className="w-full">
      <TeacherOnboardingGate user={user} classesCount={classes.length} />
      <div className="space-y-4 sm:space-y-5 pb-10 w-full max-w-7xl mx-auto">
        {/* Mobile Quick Actions Bar (<768px) */}
        <div className="md:hidden rounded-2xl bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-white/80 dark:border-white/15 p-3 shadow-xs space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px] font-semibold text-slate-700 dark:text-slate-200">
              Aksi Cepat Mengajar
            </p>
            <TeacherTrialPill
              teacherMode={user.teacher_mode}
              isTrialActive={user.is_trial_active}
              daysRemaining={user.trial_days_remaining}
              hasPaidPlan={user.has_paid_plan}
              activePlanLabel={user.active_plan_label}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/kelas-saya"
              className="px-3 py-2.5 rounded-xl text-white text-[13px] font-semibold flex items-center justify-center gap-1.5 bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-600 shadow-sm"
            >
              <ClipboardCheck className="h-3.5 w-3.5 shrink-0" />
              <span>Kelas Saya</span>
            </Link>
            <Link
              href="/materi"
              className="px-3 py-2.5 rounded-xl bg-white/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-white/15 text-[13px] font-semibold flex items-center justify-center gap-1.5"
            >
              <BookOpen className="h-3.5 w-3.5 shrink-0" />
              <span>Materi Ajar</span>
            </Link>
          </div>
        </div>

        {/* Main Teaching Cockpit Grid */}
        <div className="pt-1.5 sm:pt-2.5 md:pt-4 grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5 items-start">
          {/* LEFT WORKSPACE (8 Cols) */}
          <div className="order-2 md:order-1 xl:order-1 xl:col-span-8 space-y-4 sm:space-y-5">
            {/* Hero Greeting Banner */}
            <div className="hidden md:flex rounded-[32px] bg-white/70 dark:bg-slate-900/70 backdrop-blur-[24px] border border-white/80 dark:border-white/20 p-5 sm:p-6 shadow-[0_20px_50px_rgba(0,0,0,0.06)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.4)] relative overflow-hidden md:overflow-visible flex-col md:flex-row md:items-center justify-between gap-5">
              <div className="absolute top-0 right-1/4 w-72 h-44 bg-blue-500/10 dark:bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />

              <div className="space-y-3.5 z-10 max-w-xl">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50/80 dark:bg-blue-950/50 text-[#2563EB] dark:text-blue-400 text-[13px] font-semibold tracking-[0.04em] border border-blue-100 dark:border-blue-900/50">
                    <GraduationCap className="h-3.5 w-3.5" />
                    <span>Teaching Command Center</span>
                  </div>
                  <TeacherTrialPill
                    teacherMode={user.teacher_mode}
                    isTrialActive={user.is_trial_active}
                    daysRemaining={user.trial_days_remaining}
                    hasPaidPlan={user.has_paid_plan}
                    activePlanLabel={user.active_plan_label}
                  />
                </div>

                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                    Halo, {user.nama_lengkap}!
                  </h1>
                  <p className="text-[13px] sm:text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-normal">
                    {heroDescription}
                  </p>
                </div>

                <TeacherHeroActions hasClasses={classes.length > 0} />
              </div>

              <div className="relative shrink-0 w-60 sm:w-72 md:w-80 h-48 sm:h-60 md:h-64 mt-4 sm:-mt-24 md:-mt-28 -mb-6 sm:-mb-7 mx-auto md:mr-0 pointer-events-none select-none flex items-end justify-center z-20">
                <Image
                  src="/images/illustrations/astronaut-desk-hero.png"
                  alt="Maskot Astronot Ruang Pintar"
                  fill
                  sizes="(max-width: 768px) 240px, 320px"
                  priority
                  className="object-contain object-bottom drop-shadow-[0_20px_25px_rgba(0,0,0,0.18)] dark:drop-shadow-[0_20px_35px_rgba(37,99,235,0.35)]"
                />
              </div>
            </div>

            {/* KPI Stat Grid */}
            <TeacherKpiGrid
              isSoloTeacher={user.teacher_mode !== "JOIN"}
              totalRombel={metrics.totalRombel}
              activeAssignmentsCount={metrics.activeAssignmentsCount}
              uniqueMapelsCount={metrics.uniqueMapelsCount}
              totalSiswaBinaan={metrics.totalSiswaBinaan}
              totalJamMinggu={metrics.totalJamMinggu}
              totalMenitMinggu={metrics.totalMenitMinggu}
              totalTugasPerluDiperiksa={metrics.totalTugasPerluDiperiksa}
              totalCbtAktif={metrics.totalCbtAktif}
            />

            {/* Dual-Metric Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 items-stretch">
              <PerformanceBarChart
                items={performanceSummary.chartItems}
                averageScore={performanceSummary.overallAverageScore}
              />
              <TeacherAttendanceCard
                hasSessionsToday={attendanceSummary.hasSessionsToday}
                totalSessionsToday={attendanceSummary.totalSessionsToday}
                completedSessionsToday={attendanceSummary.completedSessionsToday}
                completedJournalsCount={attendanceSummary.completedJournalsCount}
                rombelOptions={rombelOptions}
                presensiRecords={attendanceSummary.todayPresensiItems}
              />
            </div>
          </div>

          {/* RIGHT RAIL (4 Cols) */}
          <div className="order-1 md:order-2 xl:order-2 xl:col-span-4">
            <TeachingTimelineRail
              classes={classes}
              timelineSummary={timelineSummary}
              schoolDisplay={schoolDisplay}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
