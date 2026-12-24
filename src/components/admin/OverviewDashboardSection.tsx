"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpRight,
  Ban,
  BarChart3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  GraduationCap,
  MoreVertical,
  Pencil,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  buildSuperAdminStatusSummary,
  computeUserTrafficAnalytics,
  filterAuditLogsByTarget,
  formatAuditLogSummary,
  formatRupiah,
  paginateAuditLogs,
  resolveSchoolPlanLabel,
  type PlatformAttendanceMetrics,
  type SaasOverviewMetrics,
  type SchoolAttentionItem,
  type SuperAdminAuditLogItem,
  type SuperAdminSchoolItem,
  type SuperAdminTeacherItem,
  type SuperAdminUserTrafficDays,
} from "@/lib/admin/super-admin";

export interface OverviewDashboardSectionProps {
  currentUserName: string;
  metrics: SaasOverviewMetrics;
  schools: SuperAdminSchoolItem[];
  attentionSchools: SchoolAttentionItem[];
  auditLogs: SuperAdminAuditLogItem[];
  userTrafficDays?: SuperAdminUserTrafficDays;
  activeUsersToday: number;
  activeUsers30d: number;
  totalSessionsCount: number;
  totalCbtExamsCount: number;
  attendanceMetrics: PlatformAttendanceMetrics;
  busyTeacherId: string | null;
  busySchoolId: string | null;
  actionLabels: Record<string, string>;
  formatTimestamp: (iso: string) => string;
  onExtendTrial: (teacher: SuperAdminTeacherItem, days: number) => void;
  onActivateTeacherPro: (teacher: SuperAdminTeacherItem) => void;
  onToggleSchoolStatus: (school: SuperAdminSchoolItem) => void;
  onOpenSchoolLicense: (school: SuperAdminSchoolItem) => void;
  onEditSchoolMeta: (school: SuperAdminSchoolItem) => void;
  onInspectSchool: (school: SuperAdminSchoolItem) => void;
  onOpenCreateSchool: () => void;
  onSelectLog: (log: SuperAdminAuditLogItem) => void;
}

export function OverviewDashboardSection({
  currentUserName,
  metrics,
  schools,
  attentionSchools,
  auditLogs,
  userTrafficDays,
  activeUsersToday,
  activeUsers30d,
  totalSessionsCount,
  totalCbtExamsCount,
  attendanceMetrics,
  busyTeacherId,
  busySchoolId,
  actionLabels,
  formatTimestamp,
  onExtendTrial,
  onActivateTeacherPro,
  onToggleSchoolStatus,
  onOpenSchoolLicense,
  onEditSchoolMeta,
  onInspectSchool,
  onOpenCreateSchool,
  onSelectLog,
}: OverviewDashboardSectionProps) {
  const [logTargetFilter, setLogTargetFilter] = React.useState<"ALL" | "SCHOOL" | "TEACHER">("ALL");
  const [logPage, setLogPage] = React.useState<number>(1);
  const [openMenuSchoolId, setOpenMenuSchoolId] = React.useState<string | null>(null);
  const menuContainerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setOpenMenuSchoolId(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenuSchoolId(null);
    };
    if (openMenuSchoolId) {
      document.addEventListener("mousedown", onDocClick);
      window.addEventListener("keydown", onKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [openMenuSchoolId]);

  const followUpTotal = metrics.expiringSoonTeachers.length + attentionSchools.length;
  const freeOrTrialSchools = Math.max(0, metrics.totalSchools - metrics.licensedSchoolsCount);
  const welcomeSummary = buildSuperAdminStatusSummary({
    totalSchools: metrics.totalSchools,
    totalTeachers: metrics.totalTeachers,
    followUpTeachersCount: metrics.expiringSoonTeachers.length,
    followUpSchoolsCount: attentionSchools.length,
  });

  const traffic = computeUserTrafficAnalytics(userTrafficDays);
  const linePath =
    traffic.points.length > 0
      ? traffic.points.reduce((acc, pt, idx) => {
          if (idx === 0) return `M ${pt.x} ${pt.y}`;
          const prev = traffic.points[idx - 1];
          const midX = (prev.x + pt.x) / 2;
          return `${acc} C ${midX} ${prev.y}, ${midX} ${pt.y}, ${pt.x} ${pt.y}`;
        }, "")
      : "";
  const areaPath =
    linePath && traffic.points.length > 0
      ? `${linePath} L ${traffic.points[traffic.points.length - 1].x} 115 L ${traffic.points[0].x} 115 Z`
      : "";

  const filteredLogs = filterAuditLogsByTarget(auditLogs, logTargetFilter);
  const pagedLogs = paginateAuditLogs(filteredLogs, logPage, 5);
  const displayedSchools = schools.slice(0, 6);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5 items-start">
      {/* LEFT WORKSPACE (8 Columns) */}
      <div className="xl:col-span-8 space-y-4 sm:space-y-5">
        {/* Welcome Banner (V4-inspired clean typographic card) */}
        <section className="rounded-[28px] bg-white/85 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-100 dark:border-blue-900 text-blue-700 dark:text-blue-300 text-[13px] font-semibold tracking-[0.04em]">
              Kontrol Platform
            </span>
            <span className="text-[13px] text-slate-600 dark:text-slate-400">
              <span className="num font-semibold">{metrics.sessionsToday}</span> sesi belajar hari ini
            </span>
          </div>

          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Halo, {currentUserName || "Super Admin"}!
            </h1>
            <p className="text-[13px] sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              {welcomeSummary} Pilih sekolah di bawah untuk meninjau daftar guru atau mengatur paket.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
            <Link
              href="/super-admin/sekolah"
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-4 min-h-[42px] text-[13px] font-semibold shadow-xs transition-colors"
            >
              <span>Kelola Sekolah & Paket</span>
              <ArrowUpRight className="size-3.5" />
            </Link>
            <Button
              type="button"
              variant="outline"
              onClick={onOpenCreateSchool}
              className="rounded-xl min-h-[42px] text-[13px] font-semibold"
            >
              <Plus className="size-3.5 mr-1.5" /> Tambah Sekolah
            </Button>
            <Link
              href="/super-admin/aktivitas"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 px-3.5 min-h-[42px] text-[13px] font-semibold transition-colors"
            >
              <span>Riwayat Aktivitas (<span className="num">{auditLogs.length}</span>)</span>
            </Link>
          </div>
        </section>

        {/* 4 Clean Typographic KPI Cards */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          <Link
            href="/super-admin/sekolah"
            className="rounded-2xl bg-white/85 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 p-4 shadow-2xs transition-colors space-y-1 flex flex-col justify-between"
          >
            <span className="block text-[13px] font-semibold uppercase tracking-[0.04em] text-slate-600 dark:text-slate-400 whitespace-nowrap">
              Total Sekolah
            </span>
            <p className="num text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              {metrics.totalSchools}
            </p>
            <p className="text-[13px] text-slate-600 dark:text-slate-400 leading-snug">
              <span className="num">{metrics.licensedSchoolsCount}</span> berbayar • <span className="num">{freeOrTrialSchools}</span> trial
            </p>
          </Link>

          <Link
            href="/super-admin/pengguna"
            className="rounded-2xl bg-white/85 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 p-4 shadow-2xs transition-colors space-y-1 flex flex-col justify-between"
          >
            <span className="block text-[13px] font-semibold uppercase tracking-[0.04em] text-slate-600 dark:text-slate-400 whitespace-nowrap">
              Total Siswa
            </span>
            <p className="num text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              {metrics.totalStudents}
            </p>
            <p className="text-[13px] text-slate-600 dark:text-slate-400 leading-snug">
              <span className="num">{metrics.totalTeachers}</span> guru • <span className="num">{metrics.totalClasses}</span> kelas
            </p>
          </Link>

          <a
            href="#tindak-lanjut"
            className={`rounded-2xl bg-white/85 dark:bg-slate-900/90 border p-4 shadow-2xs transition-colors space-y-1 flex flex-col justify-between ${
              followUpTotal > 0
                ? "border-amber-300 dark:border-amber-800 hover:border-amber-400"
                : "border-slate-200/80 dark:border-slate-800 hover:border-slate-300"
            }`}
          >
            <span className="block text-[13px] font-semibold uppercase tracking-[0.04em] text-slate-600 dark:text-slate-400 whitespace-nowrap">
              Perlu Dicek
            </span>
            <p
              className={`num text-2xl sm:text-3xl font-bold ${
                followUpTotal > 0 ? "text-amber-600 dark:text-amber-400" : "text-slate-900 dark:text-white"
              }`}
            >
              {followUpTotal}
            </p>
            <p className="text-[13px] text-slate-600 dark:text-slate-400 leading-snug">
              <span className="num">{metrics.expiringSoonTeachers.length}</span> trial • <span className="num">{attentionSchools.length}</span> nonaktif
            </p>
          </a>

          <div className="rounded-2xl bg-white/85 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 p-4 shadow-2xs space-y-1 flex flex-col justify-between">
            <span className="block text-[13px] font-semibold uppercase tracking-[0.04em] text-slate-600 dark:text-slate-400 whitespace-nowrap">
              Total Pemasukan
            </span>
            <p className="num text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              {formatRupiah(metrics.estimatedTotalMrr)}
            </p>
            <p className="text-[13px] text-slate-600 dark:text-slate-400 leading-snug">
              <span className="num">{metrics.activeCbtExams}</span> CBT aktif
            </p>
          </div>
        </section>

        {/* Conditional Follow-up List (only takes space when items actually need attention) */}
        {followUpTotal > 0 && (
          <section
            id="tindak-lanjut"
            className="rounded-2xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/70 p-4 sm:p-5 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="size-4 text-amber-600 shrink-0" />
                <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                  Perlu Tindak Lanjut ({followUpTotal})
                </h2>
              </div>
              <Link
                href="/super-admin/pengguna"
                className="text-[13px] font-semibold text-blue-600 hover:underline"
              >
                Lihat Semua Guru
              </Link>
            </div>

            <div className="space-y-2">
              {attentionSchools.map(({ school, reason }) => (
                <div
                  key={`attn-school-${school.id}`}
                  className="rounded-xl border border-amber-200/70 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/20 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-[13px] sm:text-sm text-slate-900 dark:text-white">
                      {school.nama}
                    </span>
                    <span className="ml-2 text-[13px] font-semibold text-rose-700 dark:text-rose-300">
                      ({reason})
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {reason === "Ditangguhkan" ? (
                      <Button
                        type="button"
                        size="sm"
                        disabled={busySchoolId === school.id}
                        onClick={() => onToggleSchoolStatus(school)}
                        className="rounded-xl text-[13px] min-h-[34px] bg-emerald-600 hover:bg-emerald-700 text-white"
                      >
                        Aktifkan Kembali
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => onOpenSchoolLicense(school)}
                        className="rounded-xl text-[13px] min-h-[34px] bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        Perpanjang Paket
                      </Button>
                    )}
                  </div>
                </div>
              ))}

              {metrics.expiringSoonTeachers.slice(0, 4).map(({ teacher, effective }) => (
                <div
                  key={teacher.id}
                  className="rounded-xl border border-slate-200/80 dark:border-slate-800 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[13px] sm:text-sm text-slate-900 dark:text-white">
                        {teacher.nama_lengkap}
                      </span>
                      <span
                        className={`text-[13px] font-semibold tracking-[0.04em] px-2 py-0.5 rounded-full border ${effective.badgeClass}`}
                      >
                        {effective.label}
                      </span>
                    </div>
                    <p className="text-[13px] text-slate-600 dark:text-slate-400 truncate">
                      {teacher.email} • {teacher.school_nama ?? "Guru Mandiri"}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busyTeacherId === teacher.id}
                      onClick={() => onExtendTrial(teacher, 30)}
                      className="rounded-xl text-[13px] min-h-[34px]"
                    >
                      +30 Hari Uji Coba
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={busyTeacherId === teacher.id}
                      onClick={() => onActivateTeacherPro(teacher)}
                      className="rounded-xl text-[13px] min-h-[34px] bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      Aktifkan Pro
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Daftar Sekolah (V4 Clean Table on Desktop, Thumb-Friendly Cards on Mobile) */}
        <section
          ref={menuContainerRef}
          className="rounded-2xl bg-white/85 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
                Daftar Sekolah
              </h2>
              <p className="text-[13px] text-slate-600 dark:text-slate-400 mt-0.5">
                Klik tombol titik tiga (⋮) untuk meninjau daftar guru, mengatur paket, atau mengubah profil sekolah.
              </p>
            </div>
            <Link
              href="/super-admin/sekolah"
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-blue-600 hover:text-blue-700 shrink-0 min-h-[32px]"
            >
              <span>Kelola Semua</span>
              <ChevronRight className="size-3.5" />
            </Link>
          </div>

          {displayedSchools.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center space-y-3">
              <p className="text-[13px] sm:text-sm text-slate-600 dark:text-slate-400">
                Belum ada sekolah terdaftar. Daftarkan sekolah pertama Anda untuk mulai mengelola paket.
              </p>
              <Button
                type="button"
                size="sm"
                onClick={onOpenCreateSchool}
                className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white min-h-[40px] text-[13px]"
              >
                <Plus className="size-4 mr-1.5" /> Tambah Sekolah
              </Button>
            </div>
          ) : (
            <>
              {/* Desktop Clean Table */}
              <div className="hidden md:block">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800 text-[13px] font-semibold uppercase tracking-[0.04em] text-slate-600 dark:text-slate-400">
                      <th className="pb-2.5 font-semibold">Sekolah</th>
                      <th className="pb-2.5 font-semibold">Paket</th>
                      <th className="pb-2.5 font-semibold">Skala</th>
                      <th className="pb-2.5 font-semibold text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                    {displayedSchools.map((school) => {
                      const sub = school.subscription;
                      const isSuspended = sub?.status === "SUSPENDED";
                      const isLicensed =
                        Boolean(sub && sub.plan_tier !== "FREE" && sub.status === "ACTIVE");
                      const planLabel = resolveSchoolPlanLabel(sub);
                      const menuOpen = openMenuSchoolId === school.id;

                      return (
                        <tr
                          key={school.id}
                          className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                        >
                          <td className="py-3 pr-3">
                            <button
                              type="button"
                              onClick={() => onInspectSchool(school)}
                              className="text-left group cursor-pointer"
                            >
                              <span className="font-semibold text-slate-900 dark:text-white group-hover:text-blue-600 transition-colors block">
                                {school.nama}
                              </span>
                              <span className="text-[13px] text-slate-600 dark:text-slate-400 block">
                                {school.jenjang} • NPSN: <span className="num">{school.npsn || "-"}</span>
                              </span>
                            </button>
                          </td>
                          <td className="py-3 pr-3">
                            <span
                              className={`text-[13px] font-semibold ${
                                isSuspended
                                  ? "text-rose-600 dark:text-rose-400"
                                  : isLicensed
                                    ? "text-blue-700 dark:text-blue-400"
                                    : "text-slate-600 dark:text-slate-400"
                              }`}
                            >
                              {planLabel}
                            </span>
                          </td>
                          <td className="py-3 pr-3 text-[13px] text-slate-600 dark:text-slate-300">
                            <span className="num font-semibold">{school.student_count}</span> siswa • <span className="num font-semibold">{school.teacher_count}</span> guru
                          </td>
                          <td className="py-3 text-right relative">
                            <button
                              type="button"
                              aria-label={`Aksi untuk ${school.nama}`}
                              aria-expanded={menuOpen}
                              onClick={() =>
                                setOpenMenuSchoolId(menuOpen ? null : school.id)
                              }
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <MoreVertical className="size-4" />
                            </button>

                            {menuOpen && (
                              <div className="absolute right-0 top-11 z-50 w-48 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl ring-1 ring-slate-200/80 dark:ring-slate-700 p-1.5 text-left text-[13px]">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuSchoolId(null);
                                    onInspectSchool(school);
                                  }}
                                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
                                >
                                  <Eye className="size-3.5 text-blue-600" /> Tinjau Isi Sekolah
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuSchoolId(null);
                                    onOpenSchoolLicense(school);
                                  }}
                                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
                                >
                                  <GraduationCap className="size-3.5 text-indigo-600" /> Atur Paket
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuSchoolId(null);
                                    onEditSchoolMeta(school);
                                  }}
                                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
                                >
                                  <Pencil className="size-3.5 text-slate-500" /> Edit Profil
                                </button>
                                <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                                <button
                                  type="button"
                                  disabled={busySchoolId === school.id}
                                  onClick={() => {
                                    setOpenMenuSchoolId(null);
                                    onToggleSchoolStatus(school);
                                  }}
                                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold cursor-pointer ${
                                    isSuspended ? "text-emerald-600" : "text-rose-600"
                                  }`}
                                >
                                  {isSuspended ? (
                                    <>
                                      <CheckCircle2 className="size-3.5" /> Aktifkan Sekolah
                                    </>
                                  ) : (
                                    <>
                                      <Ban className="size-3.5" /> Tangguhkan
                                    </>
                                  )}
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Friendly Cards */}
              <div className="md:hidden space-y-2.5">
                {displayedSchools.map((school) => (
                  <div
                    key={school.id}
                    className="rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                          {school.nama}
                        </h3>
                        <p className="text-[13px] text-slate-600 dark:text-slate-400">
                          {school.jenjang} • {resolveSchoolPlanLabel(school.subscription)}
                        </p>
                      </div>
                      <span className="text-[13px] text-slate-600 dark:text-slate-300 shrink-0">
                        <span className="num font-semibold">{school.student_count}</span> siswa • <span className="num font-semibold">{school.teacher_count}</span> guru
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onInspectSchool(school)}
                        className="rounded-xl min-h-[40px] text-[13px]"
                      >
                        <Eye className="size-3.5 mr-1" /> Tinjau Isi
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => onOpenSchoolLicense(school)}
                        className="rounded-xl min-h-[40px] text-[13px] bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        <GraduationCap className="size-3.5 mr-1" /> Atur Paket
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      </div>

      {/* RIGHT RAIL (4 Columns): Ringkasan Platform + Catatan Aktivitas */}
      <div className="xl:col-span-4 space-y-4 sm:space-y-5">
        {/* Trafik Pengguna Aktif (Diagram Gelombang Mingguan Sen–Min) */}
        <section className="rounded-2xl bg-white/85 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <BarChart3 className="size-4.5 text-blue-600 shrink-0" />
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Trafik Pengguna Aktif
                </h2>
              </div>
              <p className="text-[13px] text-slate-600 dark:text-slate-400 mt-0.5">
                Pengguna unik aktif per hari (30 hari terakhir)
              </p>
            </div>
            <span className="text-[13px] font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 px-2.5 py-0.5 rounded-full shrink-0">
              <span className="num">{activeUsers30d}</span> pengguna
            </span>
          </div>

          <div className="w-full overflow-hidden">
            <svg
              className="w-full h-32"
              viewBox="0 0 500 128"
              aria-label="Grafik Trafik Pengguna Aktif Senin sampai Minggu"
            >
              <defs>
                <linearGradient id="v5UserTrafficArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563EB" stopOpacity="0.26" />
                  <stop offset="100%" stopColor="#2563EB" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              {areaPath && <path d={areaPath} fill="url(#v5UserTrafficArea)" />}
              {linePath && (
                <path
                  d={linePath}
                  fill="none"
                  stroke="#2563EB"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              )}
              {traffic.points.map((pt) => (
                <g key={pt.day}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={pt.isPeak ? "5" : "3.8"}
                    fill={pt.isPeak ? "#1D4ED8" : "#2563EB"}
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                  <text
                    x={pt.x}
                    y={Math.max(14, pt.y - 9)}
                    textAnchor="middle"
                    className={`text-[13px] num font-bold ${
                      pt.isPeak
                        ? "fill-blue-700 dark:fill-blue-300"
                        : "fill-slate-700 dark:fill-slate-300"
                    }`}
                  >
                    {pt.count}
                  </text>
                  <text
                    x={pt.x}
                    y="124"
                    textAnchor="middle"
                    className={`text-[13px] ${
                      pt.isPeak
                        ? "fill-blue-700 dark:fill-blue-300 font-semibold"
                        : "fill-slate-600 dark:fill-slate-400 font-medium"
                    }`}
                  >
                    {pt.shortDay}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[13px] pt-2 border-t border-slate-100 dark:border-slate-800">
            <div>
              <span className="text-slate-600 dark:text-slate-400 block">Hari Trafik Tertinggi</span>
              <strong className="text-slate-900 dark:text-white font-semibold">
                {traffic.peakCount > 0
                  ? `${traffic.peakDayLabel} (${traffic.peakCount})`
                  : traffic.peakDayLabel}
              </strong>
            </div>
            <div className="text-right">
              <span className="text-slate-600 dark:text-slate-400 block">Aktif Hari Ini</span>
              <strong className="text-blue-600 dark:text-blue-400 font-semibold">
                <span className="num">{activeUsersToday}</span> pengguna
              </strong>
            </div>
          </div>
        </section>

        {/* Ringkasan Platform (V4 compact real-data widget) */}
        <section className="rounded-2xl bg-white/85 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Ringkasan Platform
            </h2>
            <span className="text-[13px] font-semibold tracking-[0.04em] text-slate-600 dark:text-slate-400">Data Riil</span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-[13px]">
            <div className="py-2 flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-400">Sesi KBM Tercatat</span>
              <strong className="num text-slate-900 dark:text-white">
                {totalSessionsCount}
              </strong>
            </div>
            <div className="py-2 flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-400">Kehadiran Tercatat</span>
              <strong className="num text-slate-900 dark:text-white">
                {attendanceMetrics.hadirRate !== null ? `${attendanceMetrics.hadirRate}%` : "Belum ada"}
              </strong>
            </div>
            <div className="py-2 flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-400">Ujian CBT</span>
              <strong className="text-slate-900 dark:text-white font-semibold">
                <span className="num">{metrics.activeCbtExams}</span> aktif / <span className="num">{totalCbtExamsCount}</span>
              </strong>
            </div>
            <div className="py-2 flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-400">Wali Murid</span>
              <strong className="num text-slate-900 dark:text-white">
                {metrics.totalGuardians}
              </strong>
            </div>
            <div className="py-2 flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-400">Alokasi Insentif Guru</span>
              <strong className="num text-emerald-600 dark:text-emerald-400">
                {formatRupiah(metrics.totalTeacherIncentivePool)}
              </strong>
            </div>
          </div>
        </section>

        {/* Catatan Aktivitas (V4 Log Audit Style: Filter + 5 rows/page + Pagination) */}
        <section
          id="catatan-aktivitas"
          className="rounded-2xl bg-white/85 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Catatan Aktivitas
            </h2>

            <div className="inline-flex items-center rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5 text-[13px] font-semibold">
              {(
                [
                  { id: "ALL", label: "Semua" },
                  { id: "SCHOOL", label: "Sekolah" },
                  { id: "TEACHER", label: "Guru" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setLogTargetFilter(tab.id);
                    setLogPage(1);
                  }}
                  className={`px-2 py-1 rounded-lg transition-colors cursor-pointer ${
                    logTargetFilter === tab.id
                      ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {pagedLogs.items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-4 text-[13px] text-slate-600 dark:text-slate-400 leading-relaxed">
              Belum ada catatan perubahan paket atau sekolah. Setiap perubahan yang Anda simpan akan muncul di sini.
            </div>
          ) : (
            <>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {pagedLogs.items.map((log) => (
                  <button
                    key={log.id}
                    type="button"
                    onClick={() => onSelectLog(log)}
                    className="w-full py-2.5 flex items-center justify-between gap-2 text-left hover:bg-slate-50/70 dark:hover:bg-slate-800/30 rounded-lg px-1.5 -mx-1.5 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[13px] font-semibold text-blue-700 dark:text-blue-400">
                          {actionLabels[log.action] ?? log.action}
                        </span>
                        <span className="text-[13px] font-semibold text-slate-600 dark:text-slate-400">
                          • {log.target_type === "SCHOOL" ? "Sekolah" : "Guru"}
                        </span>
                      </div>
                      <p className="text-[13px] text-slate-600 dark:text-slate-400 truncate">
                        {formatAuditLogSummary(log)} • <span className="num">{formatTimestamp(log.created_at)}</span>
                      </p>
                    </div>
                    <ChevronRight className="size-3.5 text-slate-500 shrink-0" />
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-[13px]">
                <span className="num text-[13px] text-slate-600 dark:text-slate-400">
                  {pagedLogs.page} / {pagedLogs.totalPages}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Halaman catatan sebelumnya"
                    disabled={pagedLogs.page <= 1}
                    onClick={() => setLogPage((p) => Math.max(1, p - 1))}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Halaman catatan berikutnya"
                    disabled={pagedLogs.page >= pagedLogs.totalPages}
                    onClick={() => setLogPage((p) => Math.min(pagedLogs.totalPages, p + 1))}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="size-3.5" />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
