"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Pencil,
  Plus,
  School,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { TimePicker24H } from "@/components/ui/time-picker-24h";
import { useWorkspaceToast } from "@/components/ui/workspace-toast";
import {
  deleteAttendanceSessionAction,
  saveAttendanceSessionAction,
} from "@/app/actions/workspace";
import type { ClassSummaryRow, StudentSummaryRow } from "@/lib/teacher/classes";
import {
  formatJamKeLabel,
  getTimelineSummary,
  type TeachingScheduleRow,
} from "@/lib/teacher/schedules";
import {
  ATTENDANCE_STATUS_OPTIONS,
  getTodayJakartaDateString,
  resolveSuggestedSessionTiming,
  validateAttendanceSessionInput,
  type AttendanceRecordRow,
  type AttendanceStatus,
  type TeachingSessionRow,
} from "@/lib/teacher/attendance";

const SESSIONS_PER_PAGE = 8;

export interface AttendanceWorkspaceProps {
  classes: ClassSummaryRow[];
  students: StudentSummaryRow[];
  schedules: TeachingScheduleRow[];
  initialSessions: TeachingSessionRow[];
  initialRecords: AttendanceRecordRow[];
  initialClassId?: string | null;
  lockedClassId?: string | null;
  isQuickMode?: boolean;
  todayDateStr?: string;
}

export function AttendanceWorkspace({
  classes,
  students,
  schedules,
  initialSessions,
  initialRecords,
  initialClassId = null,
  lockedClassId = null,
  isQuickMode = false,
  todayDateStr,
}: AttendanceWorkspaceProps) {
  const router = useRouter();
  const toast = useWorkspaceToast();
  const resolvedToday = todayDateStr || getTodayJakartaDateString();

  const [sessions, setSessions] = React.useState<TeachingSessionRow[]>(initialSessions);
  const [records, setRecords] = React.useState<AttendanceRecordRow[]>(initialRecords);

  const timelineSummary = React.useMemo(
    () => getTimelineSummary(schedules, classes),
    [schedules, classes]
  );

  const defaultClassId =
    lockedClassId ||
    (initialClassId && classes.some((c) => c.id === initialClassId) ? initialClassId : null) ||
    timelineSummary.activeHeroBlock?.class_id ||
    classes[0]?.id ||
    "";

  const [editingSessionId, setEditingSessionId] = React.useState<string | null>(null);
  const [selectedClassId, setSelectedClassId] = React.useState<string>(defaultClassId);
  const [tanggal, setTanggal] = React.useState<string>(resolvedToday);

  const computeSuggestedTiming = React.useCallback(
    (targetClassId: string, targetDate: string) =>
      resolveSuggestedSessionTiming(targetClassId, targetDate, schedules, classes),
    [schedules, classes]
  );

  const initialTiming = computeSuggestedTiming(defaultClassId, resolvedToday);
  const [suggestedTiming, setSuggestedTiming] = React.useState(initialTiming);
  const [scheduleId, setScheduleId] = React.useState<string | null>(initialTiming.scheduleId);
  const [jamMulai, setJamMulai] = React.useState<string>(initialTiming.jamMulai);
  const [jamSelesai, setJamSelesai] = React.useState<string>(initialTiming.jamSelesai);
  const [isCustomTimeOpen, setIsCustomTimeOpen] = React.useState<boolean>(false);
  const [topikJurnal, setTopikJurnal] = React.useState<string>("");
  const [statusMap, setStatusMap] = React.useState<Record<string, AttendanceStatus>>({});

  const [historyClassFilter, setHistoryClassFilter] = React.useState<string>(
    lockedClassId || "ALL"
  );
  const [currentPage, setCurrentPage] = React.useState<number>(1);
  const [isSaving, setIsSaving] = React.useState<boolean>(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);

  const classMap = React.useMemo(() => new Map(classes.map((c) => [c.id, c])), [classes]);

  const studentsInClass = React.useMemo(
    () => students.filter((s) => s.class_id === selectedClassId),
    [students, selectedClassId]
  );

  const getStudentStatus = (studentId: string): AttendanceStatus =>
    statusMap[studentId] ?? "HADIR";

  const handleClassSelect = (nextClassId: string) => {
    setSelectedClassId(nextClassId);
    setEditingSessionId(null);
    const suggested = computeSuggestedTiming(nextClassId, tanggal);
    setSuggestedTiming(suggested);
    setScheduleId(suggested.scheduleId);
    setJamMulai(suggested.jamMulai);
    setJamSelesai(suggested.jamSelesai);
    setIsCustomTimeOpen(false);
    setStatusMap({});
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const handleDateChange = (nextDate: string) => {
    setTanggal(nextDate);
    if (!editingSessionId) {
      const suggested = computeSuggestedTiming(selectedClassId, nextDate);
      setSuggestedTiming(suggested);
      setScheduleId(suggested.scheduleId);
      setJamMulai(suggested.jamMulai);
      setJamSelesai(suggested.jamSelesai);
    }
  };

  const handleMarkAllPresent = () => {
    const next: Record<string, AttendanceStatus> = {};
    for (const st of studentsInClass) {
      next[st.id] = "HADIR";
    }
    setStatusMap(next);
  };

  const resetForm = () => {
    const suggested = computeSuggestedTiming(selectedClassId, resolvedToday);
    setEditingSessionId(null);
    setTanggal(resolvedToday);
    setSuggestedTiming(suggested);
    setScheduleId(suggested.scheduleId);
    setJamMulai(suggested.jamMulai);
    setJamSelesai(suggested.jamSelesai);
    setIsCustomTimeOpen(false);
    setTopikJurnal("");
    setStatusMap({});
    setErrorMessage(null);
  };

  const handleStartEditSession = (session: TeachingSessionRow) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setEditingSessionId(session.id);
    setSelectedClassId(session.class_id);
    setScheduleId(session.schedule_id ?? null);
    setTanggal(session.tanggal);
    setJamMulai(session.jam_mulai);
    setJamSelesai(session.jam_selesai);
    setIsCustomTimeOpen(true);
    setTopikJurnal(session.topik_jurnal || "");

    const sessionRecs = records.filter((r) => r.session_id === session.id);
    const map: Record<string, AttendanceStatus> = {};
    for (const r of sessionRecs) {
      map[r.student_id] = r.status;
    }
    setStatusMap(map);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const validation = validateAttendanceSessionInput({
      classId: selectedClassId,
      tanggal,
      jamMulai,
      jamSelesai,
      topikJurnal,
    });
    if (!validation.valid) {
      setErrorMessage(validation.error);
      return;
    }

    setIsSaving(true);
    try {
      const entries = studentsInClass.map((st) => ({
        studentId: st.id,
        status: getStudentStatus(st.id),
      }));

      const res = await saveAttendanceSessionAction({
        sessionId: editingSessionId,
        classId: selectedClassId,
        scheduleId,
        tanggal,
        jamMulai,
        jamSelesai,
        topikJurnal,
        entries,
      });

      if (!res.ok || !res.session) {
        setErrorMessage(res.error || "Gagal menyimpan presensi & jurnal.");
        return;
      }

      const savedSession = res.session;
      const savedRecords = res.records || [];

      setSessions((prev) => {
        const exists = prev.some((s) => s.id === savedSession.id);
        return exists
          ? prev.map((s) => (s.id === savedSession.id ? savedSession : s))
          : [savedSession, ...prev];
      });

      setRecords((prev) => [
        ...prev.filter((r) => r.session_id !== savedSession.id),
        ...savedRecords,
      ]);

      const msg = editingSessionId
        ? "Perubahan sesi presensi & jurnal berhasil disimpan."
        : `Presensi & jurnal ${classMap.get(selectedClassId)?.nama_kelas || ""} berhasil disimpan.`;
      setSuccessMessage(msg);
      toast.success(editingSessionId ? "Sesi presensi diperbarui" : "Presensi & jurnal tersimpan", msg);
      resetForm();
      router.refresh();
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    setErrorMessage(null);
    setSuccessMessage(null);

    const res = await deleteAttendanceSessionAction(sessionId);
    if (!res.ok) {
      setErrorMessage(res.error || "Gagal menghapus sesi.");
      return;
    }

    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    setRecords((prev) => prev.filter((r) => r.session_id !== sessionId));
    toast.info("Sesi presensi & jurnal dihapus.");
    if (editingSessionId === sessionId) {
      resetForm();
    }
    router.refresh();
  };

  const filteredSessions = React.useMemo(() => {
    const activeFilter = lockedClassId || historyClassFilter;
    if (activeFilter === "ALL") return sessions;
    return sessions.filter((s) => s.class_id === activeFilter);
  }, [sessions, historyClassFilter, lockedClassId]);

  const totalPages = Math.max(1, Math.ceil(filteredSessions.length / SESSIONS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedSessions = filteredSessions.slice(
    (safePage - 1) * SESSIONS_PER_PAGE,
    safePage * SESSIONS_PER_PAGE
  );

  if (classes.length === 0) {
    return (
      <div className="max-w-4xl mx-auto py-8">
        <div className="rounded-3xl border border-dashed border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 p-10 text-center space-y-3">
          <School className="size-10 text-blue-600 mx-auto" />
          <h2 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
            Buat Kelas Terlebih Dahulu
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            Tambahkan minimal satu kelas di menu Kelas Saya sebelum mencatat presensi dan jurnal KBM.
          </p>
          <div className="pt-2">
            <Link
              href="/kelas-saya"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 text-xs font-bold shadow-sm"
            >
              <Plus className="size-4" />
              <span>Buka Kelas Saya</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={lockedClassId ? "space-y-6" : "max-w-7xl mx-auto py-4 space-y-6"}>
      {!lockedClassId && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                Presensi &amp; Jurnal KBM
              </h1>
              {isQuickMode && (
                <span className="px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-[11px] font-mono font-bold text-blue-700 dark:text-blue-300">
                  Mode Presensi Kilat
                </span>
              )}
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              Catat kehadiran siswa dan materi ajar hari ini; metrik Rekap Presensi Dashboard langsung terbarui.
            </p>
          </div>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <AlertCircle className="size-4 shrink-0 text-rose-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
          <span>{successMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Presensi & Jurnal */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-6 rounded-[24px] bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="size-8 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                <ClipboardCheck className="size-4" />
              </div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {editingSessionId ? "Perbarui Sesi Presensi & Jurnal" : "Catat Presensi & Jurnal"}
              </h2>
            </div>

            {editingSessionId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
              >
                <X className="size-3.5" />
                <span>Batal Edit</span>
              </button>
            )}
          </div>

          <div className="space-y-3">
            {!lockedClassId && (
              <div>
                <label
                  htmlFor="attendance-class"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1"
                >
                  Pilih Kelas
                </label>
                <select
                  id="attendance-class"
                  value={selectedClassId}
                  disabled={isSaving || Boolean(editingSessionId)}
                  onChange={(e) => handleClassSelect(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100"
                >
                  {classes.map((cls) => {
                    const stCount = students.filter((s) => s.class_id === cls.id).length;
                    return (
                      <option key={cls.id} value={cls.id}>
                        {cls.nama_kelas} — {cls.mata_pelajaran} ({stCount} Siswa)
                      </option>
                    );
                  })}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
              <div className="sm:col-span-5">
                <label
                  htmlFor="attendance-date"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1"
                >
                  Tanggal Sesi
                </label>
                <Input
                  id="attendance-date"
                  type="date"
                  value={tanggal}
                  disabled={isSaving}
                  onChange={(e) => handleDateChange(e.target.value)}
                  required
                  className="font-mono text-xs sm:text-sm"
                  inputSize="default"
                />
              </div>

              <div className="sm:col-span-7">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Waktu Mengajar
                </span>
                <div className="min-h-10 rounded-xl border border-blue-200/80 dark:border-blue-900/60 bg-blue-50/60 dark:bg-blue-950/30 px-3 py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-blue-800 dark:text-blue-200">
                      <Clock className="size-3.5 text-blue-600 shrink-0" />
                      <span className="truncate">
                        {jamMulai}–{jamSelesai} WIB
                      </span>
                    </div>
                    <p className="text-[10.5px] text-slate-600 dark:text-slate-400 truncate">
                      {suggestedTiming.source === "SCHEDULE_MATCHED_DAY"
                        ? `Mengikuti jadwal ${suggestedTiming.hariLabel}${
                            suggestedTiming.jamKeMulai && suggestedTiming.jamKeSelesai
                              ? ` (${formatJamKeLabel(
                                  suggestedTiming.jamKeMulai,
                                  suggestedTiming.jamKeSelesai
                                )})`
                              : ""
                          }`
                        : suggestedTiming.source === "SCHEDULE_OTHER_DAY"
                          ? `Sesuai jadwal ${suggestedTiming.hariLabel}`
                          : "Estimasi otomatis durasi kelas"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsCustomTimeOpen((v) => !v)}
                    className="shrink-0 text-[11px] font-bold text-blue-700 dark:text-blue-300 hover:underline cursor-pointer"
                  >
                    {isCustomTimeOpen ? "Tutup" : "Ubah waktu"}
                  </button>
                </div>
              </div>
            </div>

            {isCustomTimeOpen && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 p-3">
                <TimePicker24H
                  id="att-start"
                  label="Jam Mulai (24 Jam)"
                  value={jamMulai}
                  disabled={isSaving}
                  onChange={setJamMulai}
                />

                <TimePicker24H
                  id="att-end"
                  label="Jam Selesai (24 Jam)"
                  value={jamSelesai}
                  disabled={isSaving}
                  onChange={setJamSelesai}
                />
              </div>
            )}

            <div>
              <label
                htmlFor="attendance-journal"
                className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 mb-1"
              >
                <BookOpen className="size-3.5 text-blue-600" />
                <span>Materi / Jurnal Mengajar Hari Ini</span>
              </label>
              <Input
                id="attendance-journal"
                value={topikJurnal}
                disabled={isSaving}
                onChange={(e) => setTopikJurnal(e.target.value)}
                placeholder="cth: Bab 2 — Persamaan Linear & Latihan Soal"
                inputSize="default"
              />
            </div>

            {/* Daftar Siswa 1-Klik */}
            <div className="pt-2 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <Users className="size-3.5 text-blue-600" />
                  <span>Kehadiran Siswa ({studentsInClass.length})</span>
                </span>
                {studentsInClass.length > 0 && (
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={handleMarkAllPresent}
                    className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold hover:bg-emerald-100 cursor-pointer"
                  >
                    Tandai Semua Hadir
                  </button>
                )}
              </div>

              {studentsInClass.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-4 text-center space-y-1.5">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Belum ada siswa di kelas ini.
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Anda tetap bisa menyimpan Jurnal Mengajar hari ini, atau{" "}
                    <Link
                      href={`/kelas-saya/${selectedClassId}`}
                      className="text-blue-600 font-bold hover:underline"
                    >
                      tambahkan siswa di Detail Kelas
                    </Link>
                    .
                  </p>
                </div>
              ) : (
                <div className="max-h-[340px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-800">
                  {studentsInClass.map((student, idx) => {
                    const currentStatus = getStudentStatus(student.id);
                    return (
                      <div
                        key={student.id}
                        className="p-3 bg-white dark:bg-slate-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono size-6 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-bold flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <span className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {student.nama_lengkap}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 shrink-0 flex-wrap">
                          {ATTENDANCE_STATUS_OPTIONS.map((opt) => {
                            const active = currentStatus === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                disabled={isSaving}
                                aria-pressed={active}
                                onClick={() =>
                                  setStatusMap((prev) => ({
                                    ...prev,
                                    [student.id]: opt.value,
                                  }))
                                }
                                className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                                  active
                                    ? opt.activeClass
                                    : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300"
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <Button type="submit" variant="cobalt" isLoading={isSaving} className="w-full">
            {editingSessionId ? "Simpan Perubahan Sesi" : "Simpan Presensi & Jurnal"}
          </Button>
        </form>

        {/* Riwayat Sesi KBM */}
        <div className="lg:col-span-6 rounded-[24px] bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Riwayat Sesi &amp; Jurnal ({filteredSessions.length})
              </h2>
              <p className="text-xs text-slate-500">
                Rekap sesi tatap muka dan catatan materi ajar.
              </p>
            </div>

            {!lockedClassId && (
              <select
                aria-label="Filter riwayat berdasarkan kelas"
                value={historyClassFilter}
                onChange={(e) => {
                  setHistoryClassFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                <option value="ALL">Semua Kelas ({sessions.length})</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.nama_kelas}
                  </option>
                ))}
              </select>
            )}
          </div>

          {paginatedSessions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-8 text-center space-y-2">
              <Calendar className="size-9 text-slate-400 mx-auto" />
              <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                Belum Ada Riwayat Presensi &amp; Jurnal
              </p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Isi materi mengajar dan tandai kehadiran siswa di panel sebelah kiri lalu klik simpan.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {paginatedSessions.map((ses) => {
                const cls = classMap.get(ses.class_id);
                const sesRecs = records.filter((r) => r.session_id === ses.id);
                const hadirCount = sesRecs.filter(
                  (r) => r.status === "HADIR" || r.status === "TERLAMBAT"
                ).length;
                const absentCount = sesRecs.filter(
                  (r) => r.status === "SAKIT" || r.status === "IZIN" || r.status === "ALPA"
                ).length;

                return (
                  <div
                    key={ses.id}
                    className={`p-4 rounded-2xl border transition-all flex items-start justify-between gap-3 ${
                      editingSessionId === ses.id
                        ? "bg-blue-50/80 dark:bg-blue-950/40 border-blue-500"
                        : "bg-white dark:bg-slate-900/60 border-slate-200/80 dark:border-slate-800"
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="font-mono px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold">
                          {ses.tanggal}
                        </span>
                        <span className="font-mono inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 font-bold">
                          <Clock className="size-3.5" />
                          {ses.jam_mulai}–{ses.jam_selesai} WIB
                        </span>
                      </div>

                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {cls ? `${cls.nama_kelas} — ${cls.mata_pelajaran}` : "Kelas"}
                      </p>

                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        {ses.topik_jurnal ? (
                          <span>Jurnal: {ses.topik_jurnal}</span>
                        ) : (
                          <span className="italic text-slate-400">Belum ada catatan jurnal</span>
                        )}
                      </p>

                      {sesRecs.length > 0 && (
                        <div className="flex items-center gap-2 pt-1 font-mono text-[11px]">
                          <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                            Hadir: {hadirCount}/{sesRecs.length}
                          </span>
                          {absentCount > 0 && (
                            <span className="text-rose-600 dark:text-rose-400 font-bold">
                              Tidak Hadir: {absentCount}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleStartEditSession(ses)}
                        aria-label={`Edit sesi ${ses.tanggal}`}
                        title="Edit Sesi"
                        className="p-2 rounded-xl text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
                      >
                        <Pencil className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSession(ses.id)}
                        aria-label={`Hapus sesi ${ses.tanggal}`}
                        title="Hapus Sesi"
                        className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>
                );
              })}

              {totalPages > 1 && (
                <div className="pt-2 flex items-center justify-between text-xs">
                  <span className="font-mono text-slate-500">
                    Halaman {safePage} dari {totalPages}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={safePage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    >
                      <ChevronLeft className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={safePage >= totalPages}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    >
                      <ChevronRight className="size-3.5" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
