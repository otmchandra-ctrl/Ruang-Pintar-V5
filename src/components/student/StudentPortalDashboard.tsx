"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  GraduationCap,
  LogOut,
  MonitorCheck,
  School,
  UserCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  computeStudentPortalAttendanceSummary,
  type StudentPortalDashboardData,
} from "@/lib/student/portal";
import { HARI_LABELS, formatJamKeLabel, type HariBelajar } from "@/lib/teacher/schedules";

export interface StudentPortalDashboardProps {
  data: StudentPortalDashboardData;
}

const ATTENDANCE_BADGE_MAP: Record<
  string,
  { label: string; className: string }
> = {
  HADIR: {
    label: "Hadir",
    className:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
  },
  TERLAMBAT: {
    label: "Terlambat",
    className:
      "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
  },
  SAKIT: {
    label: "Sakit",
    className:
      "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800",
  },
  IZIN: {
    label: "Izin",
    className:
      "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800",
  },
  ALPA: {
    label: "Alpa",
    className:
      "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800",
  },
};

function formatDateId(dateStr: string): string {
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function StudentPortalDashboard({ data }: StudentPortalDashboardProps) {
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = React.useState(false);

  const student = data.student!;
  const classInfo = data.classInfo!;
  const attendanceRecords = React.useMemo(
    () => data.attendanceRecords ?? [],
    [data.attendanceRecords]
  );
  const schedules = data.schedules ?? [];
  const activeExams = data.activeExams ?? [];

  const summary = React.useMemo(
    () => computeStudentPortalAttendanceSummary(attendanceRecords),
    [attendanceRecords]
  );

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await fetch("/api/student/logout", { method: "POST" });
      router.push("/masuk?peran=siswa");
      router.refresh();
    } finally {
      setIsLoggingOut(false);
    }
  };

  const progressWidth = summary.ratePercent ?? 0;

  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC] dark:bg-[#090D16] text-slate-900 dark:text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
          <Link href="/portal-siswa" className="inline-flex items-center gap-3">
            <Image
              src="/brand/ruang-pintar-mark.png"
              alt="Logo Ruang Pintar"
              width={36}
              height={36}
              className="size-9 object-contain shrink-0"
            />
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                Portal Siswa Ruang Pintar
              </p>
              <p className="text-[13px] text-slate-600 dark:text-slate-400 leading-tight">
                {classInfo.school_name
                  ? `${classInfo.school_name}${classInfo.school_jenjang ? ` (${classInfo.school_jenjang})` : ""}`
                  : classInfo.nama_kelas}
              </p>
            </div>
          </Link>

          <Button
            type="button"
            variant="outline"
            size="sm"
            isLoading={isLoggingOut}
            onClick={handleLogout}
            className="gap-1.5 rounded-xl"
          >
            <LogOut className="size-3.5" />
            <span>Keluar</span>
          </Button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Hero Identitas & Persentase Kehadiran Utama */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-3xl bg-gradient-to-br from-[#1E3A8A] via-[#2563EB] to-[#3B82F6] text-white p-6 sm:p-7 shadow-lg flex flex-col justify-between gap-5">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-[13px] font-semibold uppercase tracking-[0.04em]">
                <GraduationCap className="size-3.5" />
                <span>Kartu Pelajar Digital</span>
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.01em]">
                Halo, {student.nama_lengkap}
              </h1>
              <p className="text-sm sm:text-base text-blue-100">
                Kelas <span className="font-semibold text-white">{classInfo.nama_kelas}</span>
                {" • "}
                {classInfo.mata_pelajaran}
                {classInfo.tingkat ? ` • Tingkat ${classInfo.tingkat}` : ""}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 border-t border-white/20 text-[13px]">
              <div>
                <p className="text-blue-200 font-medium">Kode Siswa</p>
                <p className="num text-base font-bold text-white">{student.kode_siswa}</p>
              </div>
              <div>
                <p className="text-blue-200 font-medium">NISN</p>
                <p className="num text-base font-bold text-white">
                  {student.nisn || "-"}
                </p>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <p className="text-blue-200 font-medium">Guru Pengampu</p>
                <p className="text-sm font-semibold text-white truncate">
                  {classInfo.teacher_name || "Guru Kelas"}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[13px] font-semibold uppercase tracking-[0.04em] text-slate-600 dark:text-slate-400">
                  Persentase Kehadiran
                </p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="num text-4xl font-bold text-slate-900 dark:text-white">
                    {summary.ratePercent !== null ? `${summary.ratePercent}%` : "—"}
                  </span>
                  <span className="text-[13px] font-medium text-slate-600 dark:text-slate-400">
                    dari <span className="num font-semibold">{summary.totalRecorded}</span> pertemuan
                  </span>
                </div>
              </div>
              <div className="size-11 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <UserCheck className="size-5" />
              </div>
            </div>

            <div className="space-y-2">
              <div className="h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    summary.ratePercent === null
                      ? "bg-slate-300"
                      : summary.ratePercent >= 90
                        ? "bg-emerald-500"
                        : summary.ratePercent >= 75
                          ? "bg-blue-600"
                          : "bg-amber-500"
                  }`}
                  style={{ width: `${progressWidth}%` }}
                />
              </div>
              <p className="text-[13px] font-semibold text-slate-700 dark:text-slate-300">
                Status: {summary.statusLabel}
              </p>
            </div>

            <div className="grid grid-cols-5 gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-center">
              <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 py-2 px-1">
                <p className="num text-base font-bold text-emerald-700 dark:text-emerald-400">
                  {summary.hadir}
                </p>
                <p className="text-[13px] font-medium text-slate-600 dark:text-slate-400">Hadir</p>
              </div>
              <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/30 py-2 px-1">
                <p className="num text-base font-bold text-amber-700 dark:text-amber-400">
                  {summary.terlambat}
                </p>
                <p className="text-[13px] font-medium text-slate-600 dark:text-slate-400">Telat</p>
              </div>
              <div className="rounded-xl bg-sky-50/70 dark:bg-sky-950/30 py-2 px-1">
                <p className="num text-base font-bold text-sky-700 dark:text-sky-400">
                  {summary.sakit}
                </p>
                <p className="text-[13px] font-medium text-slate-600 dark:text-slate-400">Sakit</p>
              </div>
              <div className="rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 py-2 px-1">
                <p className="num text-base font-bold text-indigo-700 dark:text-indigo-400">
                  {summary.izin}
                </p>
                <p className="text-[13px] font-medium text-slate-600 dark:text-slate-400">Izin</p>
              </div>
              <div className="rounded-xl bg-rose-50/70 dark:bg-rose-950/30 py-2 px-1">
                <p className="num text-base font-bold text-rose-700 dark:text-rose-400">
                  {summary.alpa}
                </p>
                <p className="text-[13px] font-medium text-slate-600 dark:text-slate-400">Alpa</p>
              </div>
            </div>
          </div>
        </section>

        {/* Riwayat Kehadiran + Sidebar Jadwal & CBT */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="size-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <ClipboardCheck className="size-4" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    Riwayat Presensi &amp; Pertemuan Kelas
                  </h2>
                  <p className="text-[13px] text-slate-600 dark:text-slate-400">
                    Catatan kehadiran Anda yang dikirim langsung oleh guru saat KBM.
                  </p>
                </div>
              </div>
            </div>

            {attendanceRecords.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-8 text-center text-sm text-slate-600 dark:text-slate-400">
                Guru belum mencatat sesi presensi untuk Anda di kelas ini. Persentase kehadiran akan tampil otomatis setelah pertemuan pertama dicatat.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {attendanceRecords.map((item) => {
                  const badge = ATTENDANCE_BADGE_MAP[item.status] ?? {
                    label: item.status,
                    className: "bg-slate-100 text-slate-700 border-slate-200",
                  };

                  return (
                    <div
                      key={item.record_id}
                      className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-[13px] text-slate-600 dark:text-slate-400">
                          <span className="num font-semibold text-slate-800 dark:text-slate-200">
                            {formatDateId(item.tanggal)}
                          </span>
                          <span>•</span>
                          <span className="num">
                            {item.jam_mulai}–{item.jam_selesai} WIB
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          {item.topik_jurnal?.trim() || "Pertemuan Kelas Reguler"}
                        </p>
                        {item.catatan?.trim() && (
                          <p className="text-[13px] text-slate-600 dark:text-slate-400">
                            Catatan guru: {item.catatan}
                          </p>
                        )}
                      </div>

                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[13px] font-semibold border self-start sm:self-center shrink-0 ${badge.className}`}
                      >
                        <CheckCircle2 className="size-3.5" />
                        <span>{badge.label}</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="lg:col-span-4 space-y-5">
            {/* Jadwal Kelas */}
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-3">
              <div className="flex items-center gap-2">
                <Calendar className="size-4 text-blue-600" />
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Jadwal Belajar Kelas
                </h2>
              </div>

              {schedules.length === 0 ? (
                <p className="text-[13px] text-slate-600 dark:text-slate-400">
                  Jadwal mingguan kelas belum disusun oleh guru.
                </p>
              ) : (
                <div className="space-y-2">
                  {schedules.map((sch) => (
                    <div
                      key={sch.id}
                      className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 px-3.5 py-2.5 space-y-0.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-[13px]">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {HARI_LABELS[sch.hari as HariBelajar] ?? sch.hari}
                        </span>
                        {sch.jam_ke_mulai !== null && sch.jam_ke_selesai !== null && (
                          <span className="text-slate-600 dark:text-slate-400">
                            {formatJamKeLabel(sch.jam_ke_mulai, sch.jam_ke_selesai)}
                          </span>
                        )}
                      </div>
                      <p className="text-[13px] text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                        <Clock className="size-3.5 text-slate-500" />
                        <span className="num">
                          {sch.jam_mulai}–{sch.jam_selesai} WIB
                        </span>
                        {sch.ruang ? <span>• {sch.ruang}</span> : null}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Ujian CBT Aktif */}
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-3">
              <div className="flex items-center gap-2">
                <MonitorCheck className="size-4 text-indigo-600" />
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Ujian CBT Aktif
                </h2>
              </div>

              {activeExams.length === 0 ? (
                <p className="text-[13px] text-slate-600 dark:text-slate-400">
                  Belum ada ujian CBT aktif untuk kelas ini.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {activeExams.map((exam) => (
                    <div
                      key={exam.id}
                      className="rounded-2xl border border-indigo-200/70 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/20 p-3.5 space-y-2"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          {exam.judul}
                        </p>
                        <p className="text-[13px] text-slate-600 dark:text-slate-400">
                          Kode: <span className="num font-semibold">{exam.kode_ujian}</span> •{" "}
                          <span className="num">{exam.durasi_menit}</span> menit
                        </p>
                      </div>
                      <Link
                        href={`/ujian/${encodeURIComponent(exam.kode_ujian)}`}
                        className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-blue-600 hover:text-blue-700"
                      >
                        <span>Buka Ruang Ujian</span>
                        <ArrowRight className="size-3.5" />
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-[13px] text-slate-600 dark:text-slate-400 flex items-start gap-2.5">
              <School className="size-4 text-slate-500 shrink-0 mt-0.5" />
              <p>
                Tahun Ajaran <span className="num font-semibold">{classInfo.tahun_ajaran}</span>.
                Bila ada data kehadiran yang keliru atau lupa kata sandi, hubungi{" "}
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {classInfo.teacher_name || "guru kelas Anda"}
                </span>.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
