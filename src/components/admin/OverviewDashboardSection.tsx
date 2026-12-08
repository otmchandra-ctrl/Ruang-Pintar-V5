"use client";

import * as React from "react";
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  GraduationCap,
  HelpCircle,
  History,
  Plus,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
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
  type WeeklyKbmPoint,
} from "@/lib/admin/super-admin";

const GUIDE_STORAGE_KEY = "rp_superadmin_guide_hidden_v1";
const GUIDE_EVENT = "rp-superadmin-guide-change";

function subscribeGuidePreference(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(GUIDE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(GUIDE_EVENT, onStoreChange);
  };
}

function getGuideDismissedSnapshot(): boolean {
  try {
    return window.localStorage.getItem(GUIDE_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function getGuideServerSnapshot(): boolean {
  return false;
}

export interface OverviewDashboardSectionProps {
  metrics: SaasOverviewMetrics;
  schools: SuperAdminSchoolItem[];
  attentionSchools: SchoolAttentionItem[];
  auditLogs: SuperAdminAuditLogItem[];
  weeklyKbm: {
    totalSessions: number;
    peakDayLabel: string;
    points: WeeklyKbmPoint[];
  };
  attendanceMetrics: PlatformAttendanceMetrics;
  busyTeacherId: string | null;
  busySchoolId: string | null;
  actionLabels: Record<string, string>;
  formatTimestamp: (iso: string) => string;
  onExtendTrial: (teacher: SuperAdminTeacherItem, days: number) => void;
  onActivateTeacherPro: (teacher: SuperAdminTeacherItem) => void;
  onToggleSchoolStatus: (school: SuperAdminSchoolItem) => void;
  onOpenSchoolLicense: (school: SuperAdminSchoolItem) => void;
  onInspectSchool: (school: SuperAdminSchoolItem) => void;
  onOpenCreateSchool: () => void;
  onSwitchToSchoolsTab: () => void;
  onSelectLog: (log: SuperAdminAuditLogItem) => void;
}

export function OverviewDashboardSection({
  metrics,
  schools,
  attentionSchools,
  auditLogs,
  weeklyKbm,
  attendanceMetrics,
  busyTeacherId,
  busySchoolId,
  actionLabels,
  formatTimestamp,
  onExtendTrial,
  onActivateTeacherPro,
  onToggleSchoolStatus,
  onOpenSchoolLicense,
  onInspectSchool,
  onOpenCreateSchool,
  onSwitchToSchoolsTab,
  onSelectLog,
}: OverviewDashboardSectionProps) {
  const guideDismissed = React.useSyncExternalStore(
    subscribeGuidePreference,
    getGuideDismissedSnapshot,
    getGuideServerSnapshot
  );
  const [logPage, setLogPage] = React.useState<number>(1);

  const handleToggleGuide = (hide: boolean) => {
    try {
      window.localStorage.setItem(GUIDE_STORAGE_KEY, hide ? "1" : "0");
      window.dispatchEvent(new Event(GUIDE_EVENT));
    } catch {
      // Ignore storage access issues
    }
  };

  const pagedLogs = paginateAuditLogs(auditLogs, logPage, 5);
  const recentSchools = schools.slice(0, 5);
  const followUpTotal = metrics.expiringSoonTeachers.length + attentionSchools.length;
  const hasActivityData = weeklyKbm.totalSessions > 0 || attendanceMetrics.total > 0;

  const linePath =
    weeklyKbm.points.length > 0
      ? weeklyKbm.points.reduce((acc, pt, idx) => {
          if (idx === 0) return `M ${pt.x} ${pt.y}`;
          const prev = weeklyKbm.points[idx - 1];
          const midX = (prev.x + pt.x) / 2;
          return `${acc} C ${midX} ${prev.y}, ${midX} ${pt.y}, ${pt.x} ${pt.y}`;
        }, "")
      : "";
  const areaPath =
    linePath && weeklyKbm.points.length > 0
      ? `${linePath} L ${weeklyKbm.points[weeklyKbm.points.length - 1].x} 115 L ${weeklyKbm.points[0].x} 115 Z`
      : "";

  return (
    <div className="space-y-5">
      {/* Panduan Singkat 3 Langkah (Opsional & Bisa Ditutup) */}
      {!guideDismissed ? (
        <div className="rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <BookOpenCheck className="size-4 text-blue-600 shrink-0" />
              <span>Cara Kerja Cepat Super Admin (3 Langkah)</span>
            </div>
            <button
              type="button"
              onClick={() => handleToggleGuide(true)}
              className="text-xs font-semibold text-blue-700 dark:text-blue-300 hover:underline cursor-pointer min-h-[32px] px-2"
            >
              Saya sudah paham, sembunyikan
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-blue-100 dark:border-slate-800 p-3 space-y-0.5">
              <p className="font-bold text-slate-900 dark:text-white">
                1. Cek pendaftar & tindak lanjut
              </p>
              <p className="text-slate-600 dark:text-slate-400">
                Lihat bagian kiri bawah untuk guru yang uji cobanya habis atau sekolah baru.
              </p>
            </div>
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-blue-100 dark:border-slate-800 p-3 space-y-0.5">
              <p className="font-bold text-slate-900 dark:text-white">
                2. Aktifkan paket atau perpanjang
              </p>
              <p className="text-slate-600 dark:text-slate-400">
                Klik tombol langsung (+30 Hari Uji Coba, Pro, atau Atur Paket Sekolah).
              </p>
            </div>
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-blue-100 dark:border-slate-800 p-3 space-y-0.5">
              <p className="font-bold text-slate-900 dark:text-white">
                3. Pantau catatan perubahan
              </p>
              <p className="text-slate-600 dark:text-slate-400">
                Semua perubahan tersimpan otomatis di panel Catatan Aktivitas sebelah kanan.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => handleToggleGuide(false)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-blue-600 cursor-pointer"
          >
            <HelpCircle className="size-3.5" /> Tampilkan panduan singkat
          </button>
        </div>
      )}

      {/* 4 Kartu Angka Inti */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Sekolah Terdaftar</span>
            <Building2 className="size-4 text-blue-600" />
          </div>
          <p className="font-mono text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            {metrics.totalSchools}
          </p>
          <p className="text-xs text-slate-500">
            <strong className="text-indigo-600 dark:text-indigo-400">
              {metrics.licensedSchoolsCount}
            </strong>{" "}
            sekolah berbayar aktif
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Guru Terdaftar</span>
            <UserCheck className="size-4 text-emerald-600" />
          </div>
          <p className="font-mono text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            {metrics.totalTeachers}
          </p>
          <p className="text-xs text-slate-500">
            <strong className="text-emerald-600">
              {metrics.paidTeachersCount + metrics.schoolSponsoredTeachersCount}
            </strong>{" "}
            berbayar • <strong className="text-sky-600">{metrics.trialActiveCount}</strong> uji coba
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Total Siswa</span>
            <Users className="size-4 text-sky-600" />
          </div>
          <p className="font-mono text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            {metrics.totalStudents}
          </p>
          <p className="text-xs text-slate-500">
            {metrics.totalClasses} kelas • {metrics.totalGuardians} wali murid
          </p>
        </div>

        <div className="rounded-2xl bg-blue-600 text-white p-4 sm:p-5 space-y-1 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-blue-100">
            <span>Perkiraan Pemasukan / Bln</span>
            <TrendingUp className="size-4 text-blue-200" />
          </div>
          <p className="font-mono text-xl sm:text-2xl font-bold">
            {formatRupiah(metrics.estimatedTotalMrr)}
          </p>
          <p className="text-[11px] text-blue-100">
            Guru {formatRupiah(metrics.estimatedTeacherMrr)} • Sekolah{" "}
            {formatRupiah(metrics.estimatedSchoolMrr)}
          </p>
          {metrics.totalTeacherIncentivePool > 0 && (
            <p className="text-[11px] text-blue-100/90 pt-0.5">
              Dana insentif guru: {formatRupiah(metrics.totalTeacherIncentivePool)}
            </p>
          )}
        </div>
      </div>

      {/* Area Kerja Utama 2 Kolom */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* KOLOM KIRI: Pekerjaan Harian (Tindak Lanjut + Daftar Sekolah) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Blok 1: Perlu Tindak Lanjut */}
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle
                  className={`size-5 shrink-0 ${
                    followUpTotal > 0 ? "text-amber-600" : "text-emerald-600"
                  }`}
                />
                <div>
                  <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                    Perlu Tindak Lanjut
                  </h2>
                  <p className="text-xs text-slate-500">
                    Akun guru dengan uji coba hampir habis/berakhir atau sekolah yang nonaktif.
                  </p>
                </div>
              </div>
              <span
                className={`font-mono text-xs font-bold px-2.5 py-1 rounded-full shrink-0 ${
                  followUpTotal > 0
                    ? "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                    : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                }`}
              >
                {followUpTotal} item
              </span>
            </div>

            {followUpTotal === 0 ? (
              <div className="rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900 p-3.5 flex items-center gap-2.5 text-xs text-emerald-900 dark:text-emerald-200">
                <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                <span>
                  Semua akun guru dan sekolah berada dalam status aktif atau masa uji coba aman.
                </span>
              </div>
            ) : (
              <div className="space-y-2.5">
                {attentionSchools.map(({ school, reason }) => (
                  <div
                    key={`attn-school-${school.id}`}
                    className="rounded-2xl border border-amber-200/80 dark:border-amber-900/60 bg-amber-50/30 dark:bg-amber-950/15 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-slate-900 dark:text-white">
                          {school.nama}
                        </span>
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800">
                          {reason}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        {school.jenjang} • {school.teacher_count} guru • {school.student_count} siswa
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {reason === "Ditangguhkan" ? (
                        <Button
                          type="button"
                          size="sm"
                          disabled={busySchoolId === school.id}
                          onClick={() => onToggleSchoolStatus(school)}
                          className="rounded-xl text-xs min-h-[38px] bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                          Aktifkan Kembali
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => onOpenSchoolLicense(school)}
                          className="rounded-xl text-xs min-h-[38px] bg-blue-600 hover:bg-blue-700 text-white"
                        >
                          Perpanjang Paket
                        </Button>
                      )}
                    </div>
                  </div>
                ))}

                {metrics.expiringSoonTeachers.slice(0, 6).map(({ teacher, effective }) => (
                  <div
                    key={teacher.id}
                    className="rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-slate-900 dark:text-white">
                          {teacher.nama_lengkap}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${effective.badgeClass}`}
                        >
                          {effective.label}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 truncate">
                        {teacher.email} • {teacher.school_nama ?? "Guru Mandiri"} •{" "}
                        {teacher.class_count} kelas / {teacher.student_count} siswa
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busyTeacherId === teacher.id}
                        onClick={() => onExtendTrial(teacher, 30)}
                        className="rounded-xl text-xs min-h-[38px]"
                      >
                        +30 Hari Uji Coba
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        disabled={busyTeacherId === teacher.id}
                        onClick={() => onActivateTeacherPro(teacher)}
                        className="rounded-xl text-xs min-h-[38px] bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        Aktifkan Pro
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Blok 2: Daftar Sekolah Terbaru */}
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                  Daftar Sekolah Terbaru
                </h2>
                <p className="text-xs text-slate-500">
                  Klik Tinjau Isi untuk melihat daftar guru, atau Atur Paket untuk mengubah langganan.
                </p>
              </div>
              {schools.length > 0 && (
                <button
                  type="button"
                  onClick={onSwitchToSchoolsTab}
                  className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700 cursor-pointer min-h-[36px]"
                >
                  <span>Kelola semua ({schools.length})</span>
                  <ArrowRight className="size-3.5" />
                </button>
              )}
            </div>

            {recentSchools.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center space-y-3">
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                  Belum ada sekolah terdaftar. Daftarkan sekolah mitra pertama Anda atau tunggu guru membuat sekolah saat mendaftar.
                </p>
                <Button
                  type="button"
                  size="sm"
                  onClick={onOpenCreateSchool}
                  className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white min-h-[40px] text-xs"
                >
                  <Plus className="size-4 mr-1.5" /> Tambah Sekolah Baru
                </Button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {recentSchools.map((school) => {
                  const isSuspended = school.subscription?.status === "SUSPENDED";
                  const planLabel = resolveSchoolPlanLabel(school.subscription);
                  return (
                    <div
                      key={school.id}
                      className="rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            {school.jenjang}
                          </span>
                          <span className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                            {school.nama}
                          </span>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                              isSuspended
                                ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800"
                                : "bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
                            }`}
                          >
                            {planLabel}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">
                          {school.teacher_count} guru • {school.class_count} kelas •{" "}
                          {school.student_count} siswa
                          {school.lokasi ? ` • ${school.lokasi}` : ""}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => onInspectSchool(school)}
                          className="rounded-xl text-xs min-h-[38px]"
                        >
                          <Eye className="size-3.5 mr-1" /> Tinjau Isi
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => onOpenSchoolLicense(school)}
                          className="rounded-xl text-xs min-h-[38px] bg-blue-600 hover:bg-blue-700 text-white"
                        >
                          <GraduationCap className="size-3.5 mr-1" /> Atur Paket
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* KOLOM KANAN: Catatan Aktivitas (5/halaman) & Ringkasan Aktivitas Belajar */}
        <div className="lg:col-span-5 space-y-5">
          {/* Blok 3: Catatan Aktivitas Terbaru */}
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <History className="size-5 text-blue-600 shrink-0" />
                <div>
                  <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                    Catatan Aktivitas
                  </h2>
                  <p className="text-xs text-slate-500">
                    Riwayat perubahan paket & sekolah terbaru.
                  </p>
                </div>
              </div>
              <span className="font-mono text-xs text-slate-500">{auditLogs.length} catatan</span>
            </div>

            {pagedLogs.items.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-4 text-xs text-slate-500 leading-relaxed">
                Belum ada catatan perubahan paket atau data sekolah. Setiap tindakan yang Anda lakukan di halaman ini akan tercatat otomatis di sini.
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  {pagedLogs.items.map((log) => (
                    <button
                      key={log.id}
                      type="button"
                      onClick={() => onSelectLog(log)}
                      className="w-full text-left rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3 hover:border-blue-300 dark:hover:border-blue-700 transition-colors cursor-pointer space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {actionLabels[log.action] ?? log.action}
                        </span>
                        <span className="font-mono text-[11px] text-slate-500 shrink-0">
                          {formatTimestamp(log.created_at)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                        {formatAuditLogSummary(log)}
                      </p>
                    </button>
                  ))}
                </div>

                {pagedLogs.totalPages > 1 && (
                  <div className="flex items-center justify-between pt-1 text-xs">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={pagedLogs.page <= 1}
                      onClick={() => setLogPage((p) => Math.max(1, p - 1))}
                      className="rounded-xl min-h-[36px] text-xs"
                    >
                      <ChevronLeft className="size-3.5 mr-1" /> Sebelumnya
                    </Button>
                    <span className="font-mono text-slate-500">
                      Hal {pagedLogs.page} / {pagedLogs.totalPages}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={pagedLogs.page >= pagedLogs.totalPages}
                      onClick={() => setLogPage((p) => Math.min(pagedLogs.totalPages, p + 1))}
                      className="rounded-xl min-h-[36px] text-xs"
                    >
                      Berikutnya <ChevronRight className="size-3.5 ml-1" />
                    </Button>
                  </div>
                )}
              </>
            )}
          </section>

          {/* Blok 4: Aktivitas Belajar Minggu Ini (Ringkas bila belum ada data) */}
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BarChart3 className="size-5 text-blue-600 shrink-0" />
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Aktivitas Belajar Minggu Ini
                </h2>
              </div>
              {hasActivityData && (
                <span className="font-mono text-xs font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 px-2.5 py-0.5 rounded-full">
                  {weeklyKbm.totalSessions} sesi
                </span>
              )}
            </div>

            {!hasActivityData ? (
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 p-3.5">
                Belum ada catatan sesi belajar atau presensi yang masuk minggu ini. Grafik kegiatan kelas akan tampil otomatis di sini begitu guru mulai mengisi jurnal mengajar.
              </p>
            ) : (
              <div className="space-y-3">
                <svg className="w-full h-32" viewBox="0 0 500 128" aria-label="Grafik Aktivitas Mingguan">
                  <defs>
                    <linearGradient id="v5KbmArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2563EB" stopOpacity="0.25" />
                      <stop offset="100%" stopColor="#2563EB" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>
                  {areaPath && <path d={areaPath} fill="url(#v5KbmArea)" />}
                  {linePath && (
                    <path d={linePath} fill="none" stroke="#2563EB" strokeWidth="3" strokeLinecap="round" />
                  )}
                  {weeklyKbm.points.map((pt) => (
                    <g key={pt.day}>
                      <circle cx={pt.x} cy={pt.y} r="4" fill="#2563EB" stroke="#ffffff" strokeWidth="2" />
                      <text
                        x={pt.x}
                        y={Math.max(14, pt.y - 9)}
                        textAnchor="middle"
                        className="fill-slate-700 dark:fill-slate-300 text-[10px] font-mono font-bold"
                      >
                        {pt.count}
                      </text>
                      <text
                        x={pt.x}
                        y="124"
                        textAnchor="middle"
                        className="fill-slate-500 text-[10px] font-medium"
                      >
                        {pt.day.slice(0, 3)}
                      </text>
                    </g>
                  ))}
                </svg>

                <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <span className="text-slate-500 block">Hari Teraktif</span>
                    <strong className="text-slate-900 dark:text-white">{weeklyKbm.peakDayLabel}</strong>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-500 block">Rata-Rata Hadir</span>
                    <strong className="font-mono text-emerald-600">
                      {attendanceMetrics.hadirRate !== null ? `${attendanceMetrics.hadirRate}%` : "—"}
                    </strong>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
