"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Award,
  BookOpen,
  Calendar,
  ClipboardCheck,
  Clock,
  Loader2,
  School,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { useWorkspaceToast } from "@/components/ui/workspace-toast";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { revalidateWorkspaceRoutes } from "@/app/actions/workspace";
import {
  validateStudentInput,
  type ClassSummaryRow,
  type StudentSummaryRow,
} from "@/lib/teacher/classes";
import {
  HARI_LABELS,
  formatJamKeLabel,
  type TeachingScheduleRow,
} from "@/lib/teacher/schedules";
import {
  buildClassAttendanceBreakdown,
  type AttendanceRecordRow,
  type TeachingSessionRow,
} from "@/lib/teacher/attendance";
import { AttendanceWorkspace } from "./AttendanceWorkspace";

export type ClassHubTab = "RINGKASAN" | "SISWA" | "PRESENSI";

export interface ClassHubDetailProps {
  teacherId: string;
  classItem: ClassSummaryRow;
  initialStudents: StudentSummaryRow[];
  classSchedules: TeachingScheduleRow[];
  initialSessions: TeachingSessionRow[];
  initialRecords: AttendanceRecordRow[];
  materialsCount?: number;
  assessmentsCount?: number;
  classAverageScore?: number | null;
  initialTab?: ClassHubTab;
  todayDateStr: string;
}

export function ClassHubDetail({
  teacherId,
  classItem,
  initialStudents,
  classSchedules,
  initialSessions,
  initialRecords,
  materialsCount = 0,
  assessmentsCount = 0,
  classAverageScore = null,
  initialTab = "RINGKASAN",
  todayDateStr,
}: ClassHubDetailProps) {
  const router = useRouter();
  const toast = useWorkspaceToast();
  const [activeTab, setActiveTab] = React.useState<ClassHubTab>(initialTab);
  const [students, setStudents] = React.useState<StudentSummaryRow[]>(initialStudents);

  const [studentName, setStudentName] = React.useState("");
  const [studentNisn, setStudentNisn] = React.useState("");
  const [studentGender, setStudentGender] = React.useState<"L" | "P">("L");
  const [isAddingStudent, setIsAddingStudent] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const breakdown = React.useMemo(
    () => buildClassAttendanceBreakdown(students, initialRecords),
    [students, initialRecords]
  );

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const check = validateStudentInput({
      namaLengkap: studentName,
      nisn: studentNisn,
      jenisKelamin: studentGender,
    });
    if (!check.valid) {
      setErrorMessage(check.error);
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setIsAddingStudent(true);
    try {
      const { data, error } = await supabase
        .from("students")
        .insert({
          class_id: classItem.id,
          teacher_id: teacherId,
          nama_lengkap: studentName.trim(),
          nisn: studentNisn.trim() || null,
          jenis_kelamin: studentGender,
        })
        .select("id, class_id, nama_lengkap, nisn, jenis_kelamin, created_at")
        .single();

      if (error || !data) {
        setErrorMessage(error?.message || "Gagal menambahkan siswa.");
        return;
      }

      const added = data as StudentSummaryRow;
      setStudents((prev) => [...prev, added]);
      setStudentName("");
      setStudentNisn("");
      toast.success(
        `Siswa "${added.nama_lengkap}" ditambahkan`,
        `Masuk ke kelas ${classItem.nama_kelas}.`
      );
      await revalidateWorkspaceRoutes();
      router.refresh();
    } finally {
      setIsAddingStudent(false);
    }
  };

  const handleDeleteStudent = async (studentId: string) => {
    setErrorMessage(null);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const { error } = await supabase
      .from("students")
      .delete()
      .eq("id", studentId)
      .eq("teacher_id", teacherId);

    if (error) {
      setErrorMessage(error.message || "Gagal menghapus siswa.");
      return;
    }

    const removed = students.find((s) => s.id === studentId);
    setStudents((prev) => prev.filter((s) => s.id !== studentId));
    toast.info(`Siswa "${removed?.nama_lengkap || ""}" dihapus dari kelas.`);
    await revalidateWorkspaceRoutes();
    router.refresh();
  };

  return (
    <div className="max-w-7xl mx-auto py-4 space-y-5">
      {/* Header Hub Kelas */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <Link
            href="/kelas-saya"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline"
          >
            <ArrowLeft className="size-3.5" />
            <span>Kembali ke Daftar Kelas</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              {classItem.nama_kelas}
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-xs font-bold text-blue-700 dark:text-blue-300">
              {classItem.mata_pelajaran}
            </span>
          </div>

          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-mono">
            {classItem.tingkat ? `Tingkat ${classItem.tingkat} • ` : ""}
            {classItem.tahun_ajaran || "2026/2027"} • {classItem.jp_per_minggu ?? 2} JP (
            {classItem.menit_per_jp ?? 45} mnt/JP)
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Link
            href={`/materi?classId=${classItem.id}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-400 text-slate-700 dark:text-slate-200 px-3.5 py-2.5 text-xs font-bold shadow-2xs"
          >
            <BookOpen className="size-4 text-blue-600" />
            <span>Materi ({materialsCount})</span>
          </Link>
          <Link
            href={`/penilaian?classId=${classItem.id}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-400 text-slate-700 dark:text-slate-200 px-3.5 py-2.5 text-xs font-bold shadow-2xs"
          >
            <Award className="size-4 text-blue-600" />
            <span>
              Nilai ({assessmentsCount}
              {classAverageScore !== null ? ` • ${classAverageScore.toFixed(1)}` : ""})
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setActiveTab("PRESENSI")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 text-xs font-bold shadow-xs cursor-pointer"
          >
            <ClipboardCheck className="size-4" />
            <span>Presensi &amp; Jurnal Kelas Ini</span>
          </button>
        </div>
      </div>

      {/* Pengingat jadwal kosong (adaptasi pola terbaik workers.dev) */}
      {classSchedules.length === 0 && (
        <div className="rounded-2xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/90 dark:bg-amber-950/30 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-amber-900 dark:text-amber-200">
            Kelas ini belum memiliki jadwal hari &amp; jam mengajar mingguan.
          </span>
          <Link
            href="/jadwal-saya"
            className="inline-flex items-center gap-1 font-bold text-amber-800 dark:text-amber-300 hover:underline shrink-0"
          >
            <Clock className="size-3.5" />
            <span>Atur Jam Mengajar →</span>
          </Link>
        </div>
      )}

      {/* Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Menu Ruang Kelas"
        className="inline-flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 shadow-2xs"
      >
        {[
          { id: "RINGKASAN" as const, label: "Ringkasan", icon: School },
          { id: "SISWA" as const, label: `Siswa (${students.length})`, icon: Users },
          {
            id: "PRESENSI" as const,
            label: `Presensi & Jurnal (${initialSessions.length})`,
            icon: ClipboardCheck,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                active
                  ? "bg-blue-600 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <Icon className="size-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Ringkasan */}
      {activeTab === "RINGKASAN" && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 p-4 shadow-2xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Total Siswa
              </span>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
                {students.length}
              </p>
            </div>
            <div className="rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 p-4 shadow-2xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Sesi Terlaksana
              </span>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
                {initialSessions.length}
              </p>
            </div>
            <div className="rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 p-4 shadow-2xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Rata Kehadiran
              </span>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
                {breakdown.overallRate !== null ? `${breakdown.overallRate}%` : "-"}
              </p>
              <span className="text-[10.5px] text-slate-500">
                {breakdown.overallRate !== null ? "Dari seluruh presensi" : "Belum ada catatan"}
              </span>
            </div>
            <div className="rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 p-4 shadow-2xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Slot Jadwal
              </span>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
                {classSchedules.length}
              </p>
              <span className="text-[10.5px] text-slate-500">Sesi per minggu</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-[24px] bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Jadwal Mengajar Kelas Ini
                </h2>
                <Link
                  href="/jadwal-saya"
                  className="text-xs font-bold text-blue-600 hover:underline"
                >
                  Kelola →
                </Link>
              </div>
              {classSchedules.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">
                  Belum ada slot jadwal untuk kelas ini.
                </p>
              ) : (
                <div className="space-y-2">
                  {classSchedules.map((sch) => (
                    <div
                      key={sch.id}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-blue-600 text-white font-bold text-[10px]">
                          {HARI_LABELS[sch.hari]}
                        </span>
                        <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                          {formatJamKeLabel(sch.jam_ke_mulai, sch.jam_ke_selesai)}
                        </span>
                      </div>
                      <span className="font-mono font-bold text-blue-700 dark:text-blue-400">
                        {sch.jam_mulai}–{sch.jam_selesai} WIB
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-[24px] bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Jurnal KBM Terbaru
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab("PRESENSI")}
                  className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
                >
                  Catat Baru →
                </button>
              </div>
              {initialSessions.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">
                  Belum ada catatan jurnal KBM untuk kelas ini.
                </p>
              ) : (
                <div className="space-y-2">
                  {initialSessions.slice(0, 4).map((ses) => (
                    <div
                      key={ses.id}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700 space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between font-mono text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1 font-bold text-slate-700 dark:text-slate-200">
                          <Calendar className="size-3" />
                          {ses.tanggal}
                        </span>
                        <span>
                          {ses.jam_mulai}–{ses.jam_selesai} WIB
                        </span>
                      </div>
                      <p className="font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                        <BookOpen className="size-3.5 text-blue-600 shrink-0" />
                        <span>{ses.topik_jurnal || "Sesi tatap muka"}</span>
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Siswa */}
      {activeTab === "SISWA" && (
        <div className="rounded-[24px] bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-5">
          {errorMessage && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
            >
              <AlertCircle className="size-4 shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleAddStudent} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-7">
                <Input
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="Nama Lengkap Siswa"
                  required
                  inputSize="default"
                />
              </div>
              <div className="sm:col-span-5">
                <Input
                  value={studentNisn}
                  onChange={(e) => setStudentNisn(e.target.value)}
                  placeholder="NISN (Opsional)"
                  inputSize="default"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                  Jenis Kelamin:
                </span>
                <div
                  role="group"
                  aria-label="Jenis Kelamin Siswa"
                  className="inline-grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700"
                >
                  <button
                    type="button"
                    aria-pressed={studentGender === "L"}
                    onClick={() => setStudentGender("L")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      studentGender === "L"
                        ? "bg-white dark:bg-slate-900 text-[#2563EB] dark:text-blue-400 shadow-2xs"
                        : "text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    Laki-laki
                  </button>
                  <button
                    type="button"
                    aria-pressed={studentGender === "P"}
                    onClick={() => setStudentGender("P")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      studentGender === "P"
                        ? "bg-white dark:bg-slate-900 text-[#2563EB] dark:text-blue-400 shadow-2xs"
                        : "text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    Perempuan
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isAddingStudent}
                className="h-10 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 shadow-xs shrink-0"
              >
                {isAddingStudent ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <>
                    <UserPlus className="size-3.5" />
                    <span>Tambah Siswa</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {students.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-8 text-center text-sm text-slate-500">
              Belum ada siswa di kelas {classItem.nama_kelas}. Tambahkan siswa lewat formulir di atas.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
              {students.map((st, idx) => {
                const stat = breakdown.perStudent.get(st.id);
                return (
                  <div
                    key={st.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 bg-white dark:bg-slate-900/50"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono size-7 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {st.nama_lengkap}
                        </p>
                        <p className="text-xs text-slate-500">
                          {st.jenis_kelamin === "P" ? "Perempuan" : "Laki-laki"}
                          {st.nisn ? ` • NISN: ${st.nisn}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 justify-between sm:justify-end">
                      {stat && stat.totalRecorded > 0 ? (
                        <div className="font-mono text-[11px] flex items-center gap-2 text-slate-600 dark:text-slate-300">
                          <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                            H:{stat.hadir + stat.terlambat}
                          </span>
                          <span>S/I:{stat.sakit + stat.izin}</span>
                          <span className="text-rose-600 dark:text-rose-400">A:{stat.alpa}</span>
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-bold">
                            {stat.ratePercent}%
                          </span>
                        </div>
                      ) : (
                        <span className="font-mono text-[11px] text-slate-400">
                          Belum ada absensi
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => handleDeleteStudent(st.id)}
                        aria-label={`Hapus ${st.nama_lengkap}`}
                        className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Presensi & Jurnal inline */}
      {activeTab === "PRESENSI" && (
        <AttendanceWorkspace
          classes={[classItem]}
          students={students}
          schedules={classSchedules}
          initialSessions={initialSessions}
          initialRecords={initialRecords}
          lockedClassId={classItem.id}
          todayDateStr={todayDateStr}
        />
      )}
    </div>
  );
}
