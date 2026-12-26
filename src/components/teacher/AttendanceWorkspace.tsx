"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  BarChart3,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardCheck,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  History,
  MessageSquareShare,
  Pencil,
  Plus,
  School,
  Search,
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
import type { LearningMaterialRow } from "@/lib/teacher/materials";
import {
  formatJamKeLabel,
  getTimelineSummary,
  type TeachingScheduleRow,
} from "@/lib/teacher/schedules";
import {
  ATTENDANCE_STATUS_OPTIONS,
  buildAttendancePerClassRecap,
  buildAttendanceRecapCsv,
  buildAttendanceWhatsAppRecap,
  buildWhatsAppShareUrl,
  computeAttendanceTally,
  getLatestTopicForClass,
  getTodayJakartaDateString,
  paginateAttendanceStudents,
  resolveSuggestedSessionTiming,
  validateAttendanceSessionInput,
  type AttendanceRecordRow,
  type AttendanceStatus,
  type TeachingSessionRow,
} from "@/lib/teacher/attendance";

const SESSIONS_PER_PAGE = 8;
const STUDENTS_PER_PAGE = 10;

const QUICK_REASON_CHIPS: Record<"TERLAMBAT" | "SAKIT" | "IZIN", string[]> = {
  TERLAMBAT: ["Terlambat < 10 mnt", "Macet di jalan", "Dispensasi OSIS / Ekskul"],
  SAKIT: ["Demam / Flu", "Surat Dokter", "Izin Pulang UKS"],
  IZIN: ["Acara keluarga", "Izin lomba / tugas", "Keperluan mendesak"],
};

const AVATAR_TONES = [
  { bg: "#DBEAFE", fg: "#2563EB" },
  { bg: "#E0E7FF", fg: "#4F46E5" },
  { bg: "#D1FAE5", fg: "#059669" },
  { bg: "#FEF3C7", fg: "#D97706" },
  { bg: "#FCE7F3", fg: "#DB2777" },
  { bg: "#E0F2FE", fg: "#0284C7" },
];

function getAvatarTone(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

type AttendanceTab = "CATAT" | "RIWAYAT" | "REKAP";
type StudentFilterKey = "ALL" | AttendanceStatus;

export interface AttendanceWorkspaceProps {
  classes: ClassSummaryRow[];
  students: StudentSummaryRow[];
  schedules: TeachingScheduleRow[];
  materials?: LearningMaterialRow[];
  initialSessions: TeachingSessionRow[];
  initialRecords: AttendanceRecordRow[];
  initialClassId?: string | null;
  initialTab?: AttendanceTab;
  lockedClassId?: string | null;
  isQuickMode?: boolean;
  todayDateStr?: string;
}

export function AttendanceWorkspace({
  classes,
  students,
  schedules,
  materials = [],
  initialSessions,
  initialRecords,
  initialClassId = null,
  initialTab = "CATAT",
  lockedClassId = null,
  isQuickMode = false,
  todayDateStr,
}: AttendanceWorkspaceProps) {
  const router = useRouter();
  const toast = useWorkspaceToast();
  const resolvedToday = todayDateStr || getTodayJakartaDateString();

  const [sessions, setSessions] = React.useState<TeachingSessionRow[]>(initialSessions);
  const [records, setRecords] = React.useState<AttendanceRecordRow[]>(initialRecords);
  const [activeTab, setActiveTab] = React.useState<AttendanceTab>(initialTab);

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
  const [catatanJurnal, setCatatanJurnal] = React.useState<string>("");
  const [isNotesExpanded, setIsNotesExpanded] = React.useState<boolean>(false);
  const [isMaterialPickerOpen, setIsMaterialPickerOpen] = React.useState<boolean>(false);
  const [studentQuery, setStudentQuery] = React.useState<string>("");
  const [statusFilter, setStatusFilter] = React.useState<StudentFilterKey>("ALL");
  const [studentPage, setStudentPage] = React.useState<number>(1);
  const [statusMap, setStatusMap] = React.useState<Record<string, AttendanceStatus>>({});
  const [notesMap, setNotesMap] = React.useState<Record<string, string>>({});

  // Student Keterangan Modal (T/S/I)
  const [noteModalStudentId, setNoteModalStudentId] = React.useState<string | null>(null);
  const [noteModalDraft, setNoteModalDraft] = React.useState<string>("");

  // SweetAlert2-style Dialog (Confirm All Present / Success Save)
  const [swalDialog, setSwalDialog] = React.useState<{
    mode: "CONFIRM_ALL_PRESENT" | "SUCCESS_ALL_PRESENT" | "ALREADY_ALL_PRESENT" | "SUCCESS_SAVE";
    title: string;
    description: string;
    savedSessionRef?: TeachingSessionRow;
  } | null>(null);

  // History filters
  const [historyClassFilter, setHistoryClassFilter] = React.useState<string>(
    lockedClassId || "ALL"
  );
  const [historySearch, setHistorySearch] = React.useState<string>("");
  const [currentPage, setCurrentPage] = React.useState<number>(1);

  const [isSaving, setIsSaving] = React.useState<boolean>(false);
  const [exportingExcelKey, setExportingExcelKey] = React.useState<string | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);

  const classMap = React.useMemo(() => new Map(classes.map((c) => [c.id, c])), [classes]);
  const activeClass = classMap.get(selectedClassId) ?? null;

  const studentsInClass = React.useMemo(
    () => students.filter((s) => s.class_id === selectedClassId),
    [students, selectedClassId]
  );

  const classMaterials = React.useMemo(
    () => materials.filter((m) => m.class_id === selectedClassId),
    [materials, selectedClassId]
  );

  const latestClassTopic = React.useMemo(
    () => getLatestTopicForClass(selectedClassId, sessions),
    [selectedClassId, sessions]
  );

  const getStudentStatus = React.useCallback(
    (studentId: string): AttendanceStatus => statusMap[studentId] ?? "HADIR",
    [statusMap]
  );

  const filteredStudents = React.useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    return studentsInClass.filter((st) => {
      const matchSearch =
        !q ||
        (st.nama_lengkap || "").toLowerCase().includes(q) ||
        (st.nisn || "").toLowerCase().includes(q);
      const matchFilter =
        statusFilter === "ALL" || getStudentStatus(st.id) === statusFilter;
      return matchSearch && matchFilter;
    });
  }, [studentsInClass, studentQuery, statusFilter, getStudentStatus]);

  const paginatedStudentSlice = React.useMemo(
    () => paginateAttendanceStudents(filteredStudents, studentPage, STUDENTS_PER_PAGE),
    [filteredStudents, studentPage]
  );

  const liveTally = React.useMemo(
    () => computeAttendanceTally(studentsInClass, statusMap),
    [studentsInClass, statusMap]
  );

  const perClassRecap = React.useMemo(
    () => buildAttendancePerClassRecap(classes, sessions, records),
    [classes, sessions, records]
  );

  const handleClassSelect = (nextClassId: string) => {
    setSelectedClassId(nextClassId);
    setEditingSessionId(null);
    const suggested = computeSuggestedTiming(nextClassId, tanggal);
    setSuggestedTiming(suggested);
    setScheduleId(suggested.scheduleId);
    setJamMulai(suggested.jamMulai);
    setJamSelesai(suggested.jamSelesai);
    setIsCustomTimeOpen(false);
    setIsMaterialPickerOpen(false);
    setStudentQuery("");
    setStatusFilter("ALL");
    setStudentPage(1);
    setStatusMap({});
    setNotesMap({});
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
    const nonHadirCount = studentsInClass.filter(
      (st) => getStudentStatus(st.id) !== "HADIR"
    ).length;

    if (nonHadirCount === 0) {
      setSwalDialog({
        mode: "ALREADY_ALL_PRESENT",
        title: "Semua Sudah Hadir",
        description: `Seluruh ${studentsInClass.length} siswa di kelas ${activeClass?.nama_kelas || "ini"} saat ini sudah berstatus Hadir.`,
      });
      return;
    }

    setSwalDialog({
      mode: "CONFIRM_ALL_PRESENT",
      title: "Atur Semua Siswa Hadir?",
      description: `Status & catatan pada ${nonHadirCount} siswa di ${activeClass?.nama_kelas || "kelas ini"} akan diubah menjadi Hadir.`,
    });
  };

  const applyAllPresentReset = () => {
    const next: Record<string, AttendanceStatus> = {};
    for (const st of studentsInClass) {
      next[st.id] = "HADIR";
    }
    setStatusMap(next);
    setNotesMap({});
    setStatusFilter("ALL");
    setStudentPage(1);
    setSwalDialog({
      mode: "SUCCESS_ALL_PRESENT",
      title: "Berhasil!",
      description: `Semua ${studentsInClass.length} siswa di ${activeClass?.nama_kelas || "kelas ini"} kini berstatus Hadir.`,
    });
  };

  const handleSelectStudentStatus = (studentId: string, nextStatus: AttendanceStatus) => {
    setStatusMap((prev) => ({ ...prev, [studentId]: nextStatus }));
    if (nextStatus === "HADIR" || nextStatus === "ALPA") {
      setNotesMap((prev) => {
        if (!prev[studentId]) return prev;
        const copy = { ...prev };
        delete copy[studentId];
        return copy;
      });
      return;
    }

    setNoteModalStudentId(studentId);
    setNoteModalDraft(notesMap[studentId] || "");
  };

  const openNoteModalForStudent = (studentId: string) => {
    setNoteModalStudentId(studentId);
    setNoteModalDraft(notesMap[studentId] || "");
  };

  const saveStudentNoteModal = (valueToSave?: string) => {
    if (!noteModalStudentId) return;
    const trimmed = (valueToSave ?? noteModalDraft).trim();
    setNotesMap((prev) => {
      const copy = { ...prev };
      if (trimmed) {
        copy[noteModalStudentId] = trimmed;
      } else {
        delete copy[noteModalStudentId];
      }
      return copy;
    });
    setNoteModalStudentId(null);
    setNoteModalDraft("");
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
    setIsMaterialPickerOpen(false);
    setTopikJurnal("");
    setCatatanJurnal("");
    setIsNotesExpanded(false);
    setStatusFilter("ALL");
    setStudentPage(1);
    setStatusMap({});
    setNotesMap({});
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
    setCatatanJurnal(session.catatan || "");
    setIsNotesExpanded(Boolean(session.catatan));
    setStatusFilter("ALL");
    setStudentPage(1);

    const sessionRecs = records.filter((r) => r.session_id === session.id);
    const map: Record<string, AttendanceStatus> = {};
    const notes: Record<string, string> = {};
    for (const r of sessionRecs) {
      map[r.student_id] = r.status;
      if (r.catatan?.trim()) notes[r.student_id] = r.catatan.trim();
    }
    setStatusMap(map);
    setNotesMap(notes);
    setActiveTab("CATAT");
  };

  const handleCopyOrShareWhatsApp = async (
    customSession?: TeachingSessionRow,
    mode: "COPY" | "OPEN_WA" = "COPY"
  ) => {
    const cls = customSession
      ? classMap.get(customSession.class_id)
      : activeClass;
    if (!cls) return;

    const targetStudents = students.filter((s) => s.class_id === cls.id);
    let targetMap = statusMap;
    let targetNotes = notesMap;
    if (customSession) {
      const sesRecs = records.filter((r) => r.session_id === customSession.id);
      const map: Record<string, AttendanceStatus> = {};
      const notes: Record<string, string> = {};
      for (const r of sesRecs) {
        map[r.student_id] = r.status;
        if (r.catatan?.trim()) notes[r.student_id] = r.catatan.trim();
      }
      targetMap = map;
      targetNotes = notes;
    }

    const recapText = buildAttendanceWhatsAppRecap({
      className: cls.nama_kelas,
      subjectName: cls.mata_pelajaran,
      tanggal: customSession ? customSession.tanggal : tanggal,
      jamMulai: customSession ? customSession.jam_mulai : jamMulai,
      jamSelesai: customSession ? customSession.jam_selesai : jamSelesai,
      topikJurnal: customSession ? customSession.topik_jurnal : topikJurnal,
      students: targetStudents,
      statusMap: targetMap,
      notesMap: targetNotes,
    });

    if (mode === "OPEN_WA") {
      window.open(
        buildWhatsAppShareUrl(recapText),
        "_blank",
        "noopener,noreferrer"
      );
      toast.info(
        "Membuka WhatsApp",
        `Pilih grup kelas atau wali murid untuk mengirim rekap ${cls.nama_kelas}.`
      );
      return;
    }

    try {
      await navigator.clipboard.writeText(recapText);
      toast.success(
        "Rekap WA disalin ke clipboard",
        `Tinggal tempel (paste) ke grup WhatsApp kelas ${cls.nama_kelas}.`
      );
    } catch {
      window.open(
        buildWhatsAppShareUrl(recapText),
        "_blank",
        "noopener,noreferrer"
      );
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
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
      toast.error("Data sesi belum lengkap", validation.error || undefined);
      return;
    }

    setIsSaving(true);
    try {
      const entries = studentsInClass.map((st) => ({
        studentId: st.id,
        status: getStudentStatus(st.id),
        catatan: notesMap[st.id]?.trim() || null,
      }));

      const res = await saveAttendanceSessionAction({
        sessionId: editingSessionId,
        classId: selectedClassId,
        scheduleId,
        tanggal,
        jamMulai,
        jamSelesai,
        topikJurnal,
        catatan: catatanJurnal,
        entries,
      });

      if (!res.ok || !res.session) {
        const errMsg = res.error || "Gagal menyimpan presensi & jurnal.";
        setErrorMessage(errMsg);
        toast.error("Gagal menyimpan presensi", errMsg);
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
        : `Presensi & jurnal ${activeClass?.nama_kelas || ""} berhasil disimpan.`;
      setSuccessMessage(msg);
      setSwalDialog({
        mode: "SUCCESS_SAVE",
        title: editingSessionId ? "Sesi Diperbarui!" : "Presensi Tersimpan!",
        description: `${activeClass?.nama_kelas || "Kelas"} — ${liveTally.hadir}/${studentsInClass.length} siswa hadir berhasil tercatat.`,
        savedSessionRef: savedSession,
      });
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
    const q = historySearch.trim().toLowerCase();
    return sessions.filter((s) => {
      if (activeFilter !== "ALL" && s.class_id !== activeFilter) return false;
      if (q) {
        const cls = classMap.get(s.class_id);
        const hay = `${s.tanggal} ${s.topik_jurnal || ""} ${s.catatan || ""} ${
          cls?.nama_kelas || ""
        } ${cls?.mata_pelajaran || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sessions, historyClassFilter, lockedClassId, historySearch, classMap]);

  const handleExportAttendanceCsv = () => {
    const targetSessions = filteredSessions.length > 0 ? filteredSessions : sessions;
    if (targetSessions.length === 0) {
      toast.info("Belum ada riwayat sesi untuk diekspor.");
      return;
    }

    const csvContent = buildAttendanceRecapCsv(classes, targetSessions, students, records);
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rekap-presensi-jurnal-${resolvedToday}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(
      "Rekap presensi & jurnal diunduh (.CSV)",
      `${targetSessions.length} sesi KBM siap dibuka di Excel.`
    );
  };

  const handleExportAttendanceExcel = async (targetClassId: string | "ALL") => {
    setExportingExcelKey(targetClassId);
    try {
      const query =
        targetClassId && targetClassId !== "ALL"
          ? `?classId=${encodeURIComponent(targetClassId)}`
          : "";
      const response = await fetch(`/api/export/presensi${query}`, {
        method: "GET",
        credentials: "same-origin",
      });

      if (!response.ok) {
        let errText = "Gagal membuat file Excel (.xlsx).";
        try {
          const payload = (await response.json()) as { error?: string };
          if (payload?.error) errText = payload.error;
        } catch {
          // ignore non-json error response
        }
        toast.error("Gagal mengunduh Excel", errText);
        return;
      }

      const blob = await response.blob();
      const disposition = response.headers.get("Content-Disposition") || "";
      const filenameMatch = disposition.match(/filename="?([^";]+)"?/i);
      const filename =
        filenameMatch?.[1] || `Rekap_Presensi_${resolvedToday}.xlsx`;

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      toast.success(
        "File Excel (.xlsx) berhasil diunduh",
        "Lengkap dengan matriks tanggal pertemuan, warna status, dan jurnal KBM."
      );
    } catch {
      toast.error(
        "Gagal mengunduh Excel",
        "Periksa koneksi internet Anda lalu coba lagi."
      );
    } finally {
      setExportingExcelKey(null);
    }
  };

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
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
            Buat Kelas Terlebih Dahulu
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            Tambahkan minimal satu kelas di menu Kelas Saya sebelum mencatat presensi dan jurnal KBM.
          </p>
          <div className="pt-2">
            <Link
              href="/kelas-saya"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 text-[13px] font-semibold shadow-sm"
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
    <div
      className={
        lockedClassId
          ? "space-y-5 pb-6"
          : "max-w-6xl mx-auto py-4 space-y-5 pb-28 md:pb-10"
      }
    >
      {/* Header (Desktop / Standalone /presensi-kelas) */}
      {!lockedClassId && (
        <div className="hidden md:flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                Presensi &amp; Jurnal KBM
              </h1>
              {isQuickMode && (
                <span className="px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-[13px] font-semibold tracking-[0.04em] text-blue-700 dark:text-blue-300">
                  Mode Presensi Kilat
                </span>
              )}
            </div>
            <p className="text-[13px] sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              Presensi 1-ketuk ramah ponsel—otomatis mengikuti jadwal kelas dan langsung terhubung ke Dashboard.
            </p>
          </div>
        </div>
      )}

      {/* 3 Clean Responsive Tabs */}
      <div
        role="tablist"
        aria-label="Navigasi Presensi dan Jurnal"
        className="grid grid-cols-3 sm:inline-flex gap-1.5 p-1.5 rounded-xl bg-white/85 dark:bg-[#131C31] border border-white/90 dark:border-slate-800 shadow-2xs w-full sm:w-fit"
      >
        {[
          {
            id: "CATAT" as const,
            label: "Catat",
            mobileLabel: "Catat",
            icon: ClipboardCheck,
          },
          {
            id: "RIWAYAT" as const,
            label: `Riwayat Sesi (${sessions.length})`,
            mobileLabel: `Riwayat Sesi`,
            icon: History,
          },
          ...(!lockedClassId
            ? [
                {
                  id: "REKAP" as const,
                  label: `Rekap Total (${classes.length})`,
                  mobileLabel: `Rekap Total`,
                  icon: BarChart3,
                },
              ]
            : []),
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
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2.5 sm:py-2 rounded-lg text-[13px] font-semibold whitespace-nowrap transition-all cursor-pointer ${
                active
                  ? "rp-pill-active text-white"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100/70 dark:hover:bg-slate-800"
              }`}
            >
              <Icon className="size-3.5 shrink-0" />
              <span className="sm:hidden">{tab.mobileLabel}</span>
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-2xl border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/60 px-4 py-3 text-[13px] sm:text-sm text-rose-800 dark:text-rose-200"
        >
          <AlertCircle className="size-4 shrink-0 text-rose-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/60 px-4 py-3 text-[13px] sm:text-sm text-emerald-800 dark:text-emerald-200"
        >
          <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* TAB 1: CATAT PRESENSI (Full-page Mobile-First, Zero Double Scroll) */}
      {activeTab === "CATAT" && (
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Card 1: Identitas Sesi & Jurnal */}
          <div className="rounded-[24px] bg-white/90 dark:bg-[#131C31] border border-slate-200/80 dark:border-slate-700/70 p-4 sm:p-5 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="size-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <ClipboardCheck className="size-4" />
                </div>
                <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                  {editingSessionId ? "Perbarui Sesi & Jurnal" : "Informasi Sesi & Materi"}
                </h2>
              </div>

              {editingSessionId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="inline-flex items-center gap-1 text-[13px] font-semibold text-rose-600 hover:underline cursor-pointer"
                >
                  <X className="size-3.5" />
                  <span>Batal Edit</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              {!lockedClassId && (
                <div className="md:col-span-5">
                  <label
                    htmlFor="attendance-class"
                    className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1"
                  >
                    Kelas &amp; Mapel
                  </label>
                  <select
                    id="attendance-class"
                    value={selectedClassId}
                    disabled={isSaving || Boolean(editingSessionId)}
                    onChange={(e) => handleClassSelect(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0F172A] px-3 text-[13px] sm:text-sm font-semibold text-slate-900 dark:text-slate-100"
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

              <div className={lockedClassId ? "md:col-span-5" : "md:col-span-3"}>
                <label
                  htmlFor="attendance-date"
                  className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1"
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
                  className="num text-[13px] sm:text-sm"
                  inputSize="default"
                />
              </div>

              <div className={lockedClassId ? "md:col-span-7" : "md:col-span-4"}>
                <span className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Waktu Mengajar
                </span>
                <div className="min-h-10 rounded-xl border border-blue-200/80 dark:border-blue-900/60 bg-blue-50/60 dark:bg-blue-950/30 px-3 py-1.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[13px] num font-bold text-blue-800 dark:text-blue-200">
                      <Clock className="size-3.5 text-blue-600 shrink-0" />
                      <span className="truncate">
                        {jamMulai}–{jamSelesai} WIB
                      </span>
                    </div>
                    <p className="text-[13px] text-slate-600 dark:text-slate-400 truncate">
                      {suggestedTiming.source === "SCHEDULE_MATCHED_DAY"
                        ? `Jadwal ${suggestedTiming.hariLabel}${
                            suggestedTiming.jamKeMulai && suggestedTiming.jamKeSelesai
                              ? ` (${formatJamKeLabel(
                                  suggestedTiming.jamKeMulai,
                                  suggestedTiming.jamKeSelesai
                                )})`
                              : ""
                          }`
                        : suggestedTiming.source === "SCHEDULE_OTHER_DAY"
                          ? `Jadwal ${suggestedTiming.hariLabel}`
                          : "Estimasi otomatis"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsCustomTimeOpen((v) => !v)}
                    className="shrink-0 text-[13px] font-semibold text-blue-700 dark:text-blue-300 hover:underline cursor-pointer"
                  >
                    {isCustomTimeOpen ? "Tutup" : "Ubah"}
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

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <label
                  htmlFor="attendance-journal"
                  className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5"
                >
                  <BookOpen className="size-3.5 text-blue-600" />
                  <span>Materi / Topik Jurnal (Opsional)</span>
                </label>
                <div className="flex items-center gap-2.5">
                  {classMaterials.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setIsMaterialPickerOpen((v) => !v)}
                      className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      <span>Pilih dari Materi (<span className="num">{classMaterials.length}</span>)</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsNotesExpanded((v) => !v)}
                    className="inline-flex items-center gap-1 text-[13px] font-semibold text-slate-600 dark:text-slate-400 hover:text-blue-600 cursor-pointer"
                  >
                    {isNotesExpanded ? (
                      <>
                        <ChevronUp className="size-3.5" />
                        <span>Tutup refleksi</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown className="size-3.5" />
                        <span>+ Refleksi</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <Input
                id="attendance-journal"
                value={topikJurnal}
                disabled={isSaving}
                onChange={(e) => setTopikJurnal(e.target.value)}
                placeholder="Boleh kosong — atau ketik topik hari ini"
                inputSize="default"
              />

              {(latestClassTopic || isMaterialPickerOpen) && (
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  {latestClassTopic && topikJurnal.trim() !== latestClassTopic && (
                    <button
                      type="button"
                      onClick={() => setTopikJurnal(latestClassTopic)}
                      className="px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/50 border border-blue-200/80 dark:border-blue-800 text-xs font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-100 cursor-pointer"
                    >
                      Lanjut sesi lalu: &ldquo;{latestClassTopic}&rdquo;
                    </button>
                  )}
                  {isMaterialPickerOpen &&
                    classMaterials.slice(0, 8).map((mat) => (
                      <button
                        key={mat.id}
                        type="button"
                        onClick={() => {
                          setTopikJurnal(
                            mat.bab_topik ? `${mat.bab_topik} — ${mat.judul}` : mat.judul
                          );
                          setIsMaterialPickerOpen(false);
                        }}
                        className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-400 cursor-pointer"
                      >
                        {mat.judul}
                      </button>
                    ))}
                </div>
              )}

              {isNotesExpanded && (
                <textarea
                  rows={2}
                  value={catatanJurnal}
                  disabled={isSaving}
                  onChange={(e) => setCatatanJurnal(e.target.value)}
                  placeholder="Catatan tambahan atau refleksi pembelajaran (opsional)..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0F172A] px-3 py-2 text-[13px] sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              )}
            </div>
          </div>

          {/* Card 2: Daftar Presensi Siswa Mobile-First 1-Tap */}
          <div className="rounded-2xl bg-white/90 dark:bg-[#131C31] border border-white/90 dark:border-slate-700/70 p-4 sm:p-5 shadow-xs space-y-3.5">
            {/* Bar Kontrol Atas: Tally Interaktif + Semua Hadir + Kirim Rekap WA */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="space-y-2 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Users className="size-4 text-blue-600" />
                    <span>Kehadiran Siswa (<span className="num">{studentsInClass.length}</span>)</span>
                  </span>
                </div>

                {/* Interactive Status Filter Pills */}
                {studentsInClass.length > 0 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 text-xs font-semibold">
                    {[
                      { k: "ALL" as const, label: "Semua", count: liveTally.total, active: "rp-pill-active text-white border-transparent" },
                      { k: "HADIR" as const, label: "H", count: liveTally.hadir, active: "bg-emerald-600 text-white border-transparent" },
                      { k: "TERLAMBAT" as const, label: "T", count: liveTally.terlambat, active: "bg-amber-500 text-white border-transparent" },
                      { k: "SAKIT" as const, label: "S", count: liveTally.sakit, active: "bg-sky-600 text-white border-transparent" },
                      { k: "IZIN" as const, label: "I", count: liveTally.izin, active: "bg-indigo-600 text-white border-transparent" },
                      { k: "ALPA" as const, label: "A", count: liveTally.alpa, active: "bg-rose-600 text-white border-transparent" },
                    ].map((pill) => {
                      const active = statusFilter === pill.k;
                      return (
                        <button
                          key={pill.k}
                          type="button"
                          onClick={() => {
                            setStatusFilter((cur) => (cur === pill.k ? "ALL" : pill.k));
                            setStudentPage(1);
                          }}
                          className={`px-2.5 py-1 rounded-lg border shrink-0 flex items-center gap-1 cursor-pointer transition-all ${
                            active
                              ? pill.active
                              : "bg-slate-50/90 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                          }`}
                        >
                          <span>{pill.label}</span>
                          <span className="num font-bold">{pill.count}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {studentsInClass.length > 0 && (
                <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={handleMarkAllPresent}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs sm:text-[13px] font-semibold hover:bg-emerald-100 cursor-pointer"
                  >
                    Semua Hadir
                  </button>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleCopyOrShareWhatsApp(undefined, "COPY")}
                    title="Salin teks rekap ke clipboard untuk ditempel ke grup WhatsApp"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs sm:text-[13px] font-semibold hover:bg-emerald-50 cursor-pointer"
                  >
                    <Copy className="size-3.5" />
                    <span>Salin WA</span>
                  </button>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleCopyOrShareWhatsApp(undefined, "OPEN_WA")}
                    title="Buka langsung di aplikasi WhatsApp dengan teks rekap siap kirim"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-[13px] font-semibold shadow-2xs cursor-pointer"
                  >
                    <MessageSquareShare className="size-3.5" />
                    <span>Buka WA</span>
                  </button>
                </div>
              )}
            </div>

            {studentsInClass.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-6 text-center space-y-2">
                <p className="text-[13px] sm:text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Belum ada siswa terdaftar di kelas {activeClass?.nama_kelas || "ini"}.
                </p>
                <p className="text-[13px] text-slate-600 dark:text-slate-400">
                  Anda tetap bisa menyimpan Jurnal Mengajar hari ini, atau{" "}
                  <Link
                    href={`/kelas-saya/${selectedClassId}?tab=SISWA`}
                    className="text-blue-600 font-semibold hover:underline"
                  >
                    tambahkan siswa di Kelas Saya →
                  </Link>
                </p>
              </div>
            ) : (
              <>
                {/* Search Bar + Legend */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="relative flex-1 max-w-md">
                    <Search className="size-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <Input
                      value={studentQuery}
                      onChange={(e) => {
                        setStudentQuery(e.target.value);
                        setStudentPage(1);
                      }}
                      placeholder="Cari nama siswa atau NISN..."
                      inputSize="sm"
                      className="pl-8"
                    />
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Ketuk <span className="font-semibold">T / S / I</span> untuk isi keterangan catatan
                  </p>
                </div>

                {/* Natural-flow 10-per-page Student Rows with Circular Avatars & Circular Buttons */}
                <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
                  {paginatedStudentSlice.items.length === 0 ? (
                    <div className="p-6 text-center text-[13px] text-slate-600 dark:text-slate-400">
                      Tidak ada siswa pada filter atau pencarian ini.
                    </div>
                  ) : (
                    paginatedStudentSlice.items.map((student) => {
                      const originalIdx = studentsInClass.findIndex((s) => s.id === student.id);
                      const absenNo = String(originalIdx + 1).padStart(2, "0");
                      const currentStatus = getStudentStatus(student.id);
                      const studentNote = notesMap[student.id];
                      const canAddNote =
                        currentStatus === "TERLAMBAT" ||
                        currentStatus === "SAKIT" ||
                        currentStatus === "IZIN";
                      const tone = getAvatarTone(student.id || student.nama_lengkap || absenNo);
                      const activeOpt = ATTENDANCE_STATUS_OPTIONS.find(
                        (o) => o.value === currentStatus
                      );

                      const rowBorderAccent =
                        currentStatus === "ALPA"
                          ? "border-l-4 border-l-rose-500"
                          : currentStatus === "SAKIT"
                            ? "border-l-4 border-l-sky-500"
                            : currentStatus === "IZIN"
                              ? "border-l-4 border-l-indigo-500"
                              : currentStatus === "TERLAMBAT"
                                ? "border-l-4 border-l-amber-500"
                                : "border-l-4 border-l-transparent";

                      return (
                        <div
                          key={student.id}
                          className={`p-3 sm:px-4 sm:py-3 bg-white dark:bg-slate-900/60 flex items-center justify-between gap-2.5 ${rowBorderAccent}`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            {/* Circular Student Portrait Avatar */}
                            <div
                              className="w-9 h-9 rounded-full shrink-0 overflow-hidden flex items-center justify-center ring-2 ring-white dark:ring-slate-800 shadow-2xs"
                              style={{ backgroundColor: tone.bg }}
                              aria-hidden="true"
                            >
                              <svg className="w-9 h-9" viewBox="0 0 36 36" fill="none">
                                <circle cx="18" cy="13.5" r="5.5" fill={tone.fg} opacity="0.85" />
                                <path
                                  d="M7.5 31.5c1.5-5.5 5.8-8.5 10.5-8.5s9 3 10.5 8.5"
                                  fill={tone.fg}
                                  opacity="0.72"
                                />
                              </svg>
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="num text-xs font-bold text-slate-400 shrink-0">
                                  {absenNo}
                                </span>
                                <p className="text-[13px] sm:text-sm font-semibold text-slate-900 dark:text-white truncate">
                                  {student.nama_lengkap}
                                </p>
                              </div>

                              {canAddNote ? (
                                <button
                                  type="button"
                                  onClick={() => openNoteModalForStudent(student.id)}
                                  className="text-xs text-slate-500 dark:text-slate-400 hover:text-[#2563EB] truncate block text-left max-w-full cursor-pointer"
                                >
                                  {activeOpt?.label}
                                  {studentNote ? ` • ${studentNote}` : " • Ketuk isi alasan"}
                                </button>
                              ) : student.nisn ? (
                                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                  NISN <span className="num">{student.nisn}</span>
                                </p>
                              ) : null}
                            </div>
                          </div>

                          {/* Circular 5-Button Status Pills [H T S I A] */}
                          <div
                            role="group"
                            aria-label={`Status kehadiran ${student.nama_lengkap}`}
                            className="flex items-center gap-1 shrink-0"
                          >
                            {ATTENDANCE_STATUS_OPTIONS.map((opt) => {
                              const active = currentStatus === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  disabled={isSaving}
                                  aria-pressed={active}
                                  aria-label={`${student.nama_lengkap}: ${opt.label}`}
                                  title={opt.label}
                                  onClick={() =>
                                    handleSelectStudentStatus(student.id, opt.value)
                                  }
                                  className={`num w-7 h-7 sm:w-8 sm:h-8 rounded-full text-xs font-bold border flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
                                    active
                                      ? opt.activeClass
                                      : "bg-white/85 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-300"
                                  }`}
                                >
                                  {opt.shortLabel}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* 10-Per-Page Pagination Bar */}
                {paginatedStudentSlice.totalPages > 1 && (
                  <div className="rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 p-2.5 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="num text-slate-500 dark:text-slate-400">
                        {paginatedStudentSlice.startNumber}–{paginatedStudentSlice.endNumber} dari{" "}
                        {paginatedStudentSlice.totalItems} siswa
                      </span>
                      <span className="num font-semibold text-[#2563EB] dark:text-blue-400">
                        Hal. {paginatedStudentSlice.currentPage}/{paginatedStudentSlice.totalPages}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-slate-200/60 dark:border-slate-700/60">
                      <button
                        type="button"
                        disabled={paginatedStudentSlice.currentPage <= 1}
                        onClick={() =>
                          setStudentPage((p) => Math.max(1, p - 1))
                        }
                        className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                      >
                        ← Sebelumnya
                      </button>

                      <div className="flex items-center gap-1 overflow-x-auto">
                        {Array.from(
                          { length: paginatedStudentSlice.totalPages },
                          (_, i) => i + 1
                        ).map((pageNum) => (
                          <button
                            key={pageNum}
                            type="button"
                            onClick={() => setStudentPage(pageNum)}
                            className={`num w-8 h-8 rounded-lg text-xs font-bold cursor-pointer transition-all shrink-0 ${
                              pageNum === paginatedStudentSlice.currentPage
                                ? "rp-pill-active text-white"
                                : "text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-700"
                            }`}
                          >
                            {pageNum}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        disabled={
                          paginatedStudentSlice.currentPage >=
                          paginatedStudentSlice.totalPages
                        }
                        onClick={() =>
                          setStudentPage((p) =>
                            Math.min(paginatedStudentSlice.totalPages, p + 1)
                          )
                        }
                        className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                      >
                        Next →
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Desktop Save CTA */}
            <div className="hidden md:flex items-center justify-between gap-3 pt-2">
              <p className="text-[13px] text-slate-600 dark:text-slate-400">
                {studentsInClass.length > 0
                  ? (
                    <>
                      <span className="num font-semibold">{liveTally.hadir}</span> Hadir •{" "}
                      <span className="num font-semibold">{liveTally.terlambat}</span> Terlambat •{" "}
                      <span className="num font-semibold">{liveTally.sakit + liveTally.izin + liveTally.alpa}</span> Tidak Hadir
                    </>
                  )
                  : "Simpan jurnal materi tanpa data siswa"}
              </p>
              <Button type="submit" variant="cobalt" isLoading={isSaving} className="min-w-[240px]">
                {editingSessionId ? "Simpan Perubahan Sesi" : "Simpan Presensi & Jurnal"}
              </Button>
            </div>
          </div>

          {/* Mobile Sticky Bottom Save Bar (always reachable with 1 thumb above curved bottom nav) */}
          <div className="md:hidden fixed bottom-[86px] left-3 right-3 z-30 rounded-xl bg-white/95 dark:bg-[#162038] backdrop-blur-xl border border-white/90 dark:border-slate-700/80 shadow-[0_12px_30px_rgba(15,23,42,0.16)] dark:shadow-[0_16px_36px_rgba(2,6,23,0.55)] p-2.5 flex items-center justify-between gap-2.5">
            <div className="min-w-0 pl-1">
              <p className="text-[13px] font-semibold text-slate-900 dark:text-white truncate">
                {studentsInClass.length > 0
                  ? (
                    <span className="num">
                      H:{liveTally.hadir} • T:{liveTally.terlambat} • Absen:{liveTally.sakit + liveTally.izin + liveTally.alpa}
                    </span>
                  )
                  : activeClass?.nama_kelas || "Jurnal KBM"}
              </p>
              <p className="num text-[13px] text-slate-600 dark:text-slate-400 truncate">
                {tanggal} • {jamMulai}–{jamSelesai}
              </p>
            </div>
            <Button
              type="button"
              variant="cobalt"
              size="sm"
              isLoading={isSaving}
              onClick={() => handleSubmit()}
              className="shrink-0"
            >
              {editingSessionId ? "Perbarui" : "Simpan Presensi"}
            </Button>
          </div>
        </form>
      )}

      {/* TAB 2: RIWAYAT SESI KBM (Mobile-friendly Card List) */}
      {activeTab === "RIWAYAT" && (
        <div className="rounded-[24px] bg-white/90 dark:bg-[#131C31] border border-slate-200/80 dark:border-slate-700/70 p-4 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Riwayat Sesi &amp; Jurnal (<span className="num">{filteredSessions.length}</span>)
              </h2>
              <p className="text-[13px] text-slate-600 dark:text-slate-400">
                Ketuk Edit untuk mengubah presensi, atau Rekap WA untuk salin ringkasan.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="relative">
                <Search className="size-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={historySearch}
                  onChange={(e) => {
                    setHistorySearch(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Cari materi / tanggal..."
                  inputSize="sm"
                  className="pl-8 sm:w-48"
                />
              </div>

              {!lockedClassId && (
                <select
                  aria-label="Filter riwayat berdasarkan kelas"
                  value={historyClassFilter}
                  onChange={(e) => {
                    setHistoryClassFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="h-9 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0F172A] px-2.5 text-[13px] font-semibold text-slate-800 dark:text-slate-200"
                >
                  <option value="ALL">Semua Kelas ({sessions.length})</option>
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.nama_kelas}
                    </option>
                  ))}
                </select>
              )}

              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  isLoading={
                    exportingExcelKey ===
                    (lockedClassId ||
                      (historyClassFilter !== "ALL" ? historyClassFilter : "ALL"))
                  }
                  onClick={() =>
                    handleExportAttendanceExcel(
                      lockedClassId ||
                        (historyClassFilter !== "ALL" ? historyClassFilter : "ALL")
                    )
                  }
                  disabled={filteredSessions.length === 0 || exportingExcelKey !== null}
                  className="border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50"
                >
                  <FileSpreadsheet className="size-3.5 mr-1.5" />
                  Excel (.xlsx)
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleExportAttendanceCsv}
                  disabled={filteredSessions.length === 0}
                >
                  <Download className="size-3.5 mr-1.5" />
                  CSV
                </Button>
              </div>
            </div>
          </div>

          {paginatedSessions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-8 text-center space-y-2">
              <Calendar className="size-9 text-slate-500 mx-auto" />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Belum Ada Riwayat Presensi &amp; Jurnal
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("CATAT")}
                className="text-[13px] font-semibold text-blue-600 hover:underline cursor-pointer"
              >
                + Catat Presensi Pertama →
              </button>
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
                    className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      editingSessionId === ses.id
                        ? "bg-blue-50/80 dark:bg-blue-950/40 border-blue-500"
                        : "bg-white dark:bg-slate-900/60 border-slate-200/80 dark:border-slate-800"
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-[13px]">
                        <span className="num px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold">
                          {ses.tanggal}
                        </span>
                        <span className="num inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 font-semibold">
                          <Clock className="size-3.5" />
                          {ses.jam_mulai}–{ses.jam_selesai} WIB
                        </span>
                      </div>

                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {cls ? `${cls.nama_kelas} — ${cls.mata_pelajaran}` : "Kelas"}
                      </p>

                      <p className="text-[13px] text-slate-600 dark:text-slate-300">
                        {ses.topik_jurnal ? (
                          <span>Jurnal: {ses.topik_jurnal}</span>
                        ) : (
                          <span className="italic text-slate-600 dark:text-slate-400">Belum ada catatan jurnal</span>
                        )}
                      </p>

                      {sesRecs.length > 0 && (
                        <div className="flex items-center gap-2 pt-0.5 text-[13px]">
                          <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                            Hadir: <span className="num">{hadirCount}/{sesRecs.length}</span>
                          </span>
                          {absentCount > 0 && (
                            <span className="text-rose-600 dark:text-rose-400 font-semibold">
                              Tidak Hadir: <span className="num">{absentCount}</span>
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => handleCopyOrShareWhatsApp(ses, "COPY")}
                        title="Salin teks rekap ke clipboard"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-200 cursor-pointer"
                      >
                        <Copy className="size-3.5" />
                        <span>Salin</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyOrShareWhatsApp(ses, "OPEN_WA")}
                        title="Buka langsung di aplikasi WhatsApp"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-100 cursor-pointer"
                      >
                        <ExternalLink className="size-3.5" />
                        <span>Buka WA</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStartEditSession(ses)}
                        aria-label={`Edit sesi ${ses.tanggal}`}
                        title="Edit Sesi"
                        className="p-2 rounded-xl text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
                      >
                        <Pencil className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSession(ses.id)}
                        aria-label={`Hapus sesi ${ses.tanggal}`}
                        title="Hapus Sesi"
                        className="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>
                );
              })}

              {totalPages > 1 && (
                <div className="pt-2 flex items-center justify-between text-[13px]">
                  <span className="text-slate-600 dark:text-slate-400">
                    Halaman <span className="num font-semibold">{safePage}</span> dari <span className="num font-semibold">{totalPages}</span>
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
      )}

      {/* TAB 3: REKAP PER ROMBEL + UNDUH EXCEL (.XLSX) */}
      {activeTab === "REKAP" && !lockedClassId && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white/90 dark:bg-[#131C31] border border-slate-200/80 dark:border-slate-700/70 p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
                Rekap Kehadiran &amp; Ekspor Excel Resmi
              </h2>
              <p className="text-[13px] text-slate-600 dark:text-slate-400">
                Unduh file <span className="font-semibold">.xlsx</span> lengkap dengan kop kelas, matriks tanggal berwarna, total akumulasi, dan jurnal KBM.
              </p>
            </div>
            <Button
              type="button"
              variant="cobalt"
              size="sm"
              isLoading={exportingExcelKey === "ALL"}
              disabled={exportingExcelKey !== null}
              onClick={() => handleExportAttendanceExcel("ALL")}
              className="shrink-0"
            >
              <FileSpreadsheet className="size-4 mr-1.5" />
              Unduh Semua Kelas (.xlsx)
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {perClassRecap.map((item) => (
              <div
                key={item.classId}
                className="rounded-[24px] bg-white/90 dark:bg-[#131C31] border border-slate-200/80 dark:border-slate-700/70 p-5 shadow-xs flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-lg font-semibold text-slate-900 dark:text-white truncate">
                        {item.namaKelas}
                      </h3>
                      <p className="text-[13px] text-slate-600 dark:text-slate-400 truncate">{item.mataPelajaran}</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[13px] font-semibold text-slate-700 dark:text-slate-200 shrink-0">
                      <span className="num">{item.sessionsCount}</span> Sesi
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between">
                      <span className="num text-2xl font-bold text-slate-900 dark:text-white">
                        {item.attendanceRate !== null ? `${item.attendanceRate}%` : "-"}
                      </span>
                      <span className="text-[13px] text-slate-600 dark:text-slate-400">
                        {item.attendanceRate !== null ? "Rata Kehadiran" : "Belum ada catatan"}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-600 to-sky-400 transition-all"
                        style={{ width: `${item.attendanceRate ?? 0}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-[13px] font-semibold">
                    <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                      H:<span className="num">{item.hadir}</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                      T:<span className="num">{item.terlambat}</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300">
                      S:<span className="num">{item.sakit}</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
                      I:<span className="num">{item.izin}</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300">
                      A:<span className="num">{item.alpa}</span>
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap">
                  <Link
                    href={`/kelas-saya/${item.classId}`}
                    className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600"
                  >
                    Detail Kelas
                  </Link>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={exportingExcelKey !== null}
                      onClick={() => handleExportAttendanceExcel(item.classId)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-100 cursor-pointer disabled:opacity-50"
                    >
                      <FileSpreadsheet className="size-3.5" />
                      <span>{exportingExcelKey === item.classId ? "Mengunduh..." : "Excel"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleClassSelect(item.classId);
                        setActiveTab("CATAT");
                      }}
                      className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      Catat →
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL KETERANGAN SISWA (TERLAMBAT / SAKIT / IZIN) */}
      {noteModalStudentId && (() => {
        const targetStudent = studentsInClass.find((s) => s.id === noteModalStudentId);
        if (!targetStudent) return null;
        const targetStatus = getStudentStatus(targetStudent.id);
        const statusOption = ATTENDANCE_STATUS_OPTIONS.find((o) => o.value === targetStatus);
        const chips =
          targetStatus === "TERLAMBAT" || targetStatus === "SAKIT" || targetStatus === "IZIN"
            ? QUICK_REASON_CHIPS[targetStatus]
            : [];
        const tone = getAvatarTone(targetStudent.id || targetStudent.nama_lengkap || "01");

        return (
          <div
            className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setNoteModalStudentId(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="rp-note-modal-title"
              className="w-full max-w-[420px] rounded-t-2xl sm:rounded-xl bg-white dark:bg-[#131C31] border border-slate-200/80 dark:border-slate-700/80 text-slate-900 dark:text-white p-4 space-y-3.5 shadow-2xl"
              style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="w-9 h-9 rounded-full shrink-0 overflow-hidden flex items-center justify-center"
                    style={{ backgroundColor: tone.bg }}
                  >
                    <svg className="w-9 h-9" viewBox="0 0 36 36" fill="none" aria-hidden="true">
                      <circle cx="18" cy="13.5" r="5.5" fill={tone.fg} opacity="0.85" />
                      <path d="M7.5 31.5c1.5-5.5 5.8-8.5 10.5-8.5s9 3 10.5 8.5" fill={tone.fg} opacity="0.72" />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 id="rp-note-modal-title" className="text-sm font-bold truncate">
                        {targetStudent.nama_lengkap}
                      </h3>
                      {statusOption && (
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold shrink-0 ${statusOption.activeClass}`}>
                          {statusOption.label}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Tambahkan catatan alasan (otomatis masuk Rekap WA)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setNoteModalStudentId(null)}
                  className="w-8 h-8 rounded-full text-slate-400 hover:text-slate-700 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {chips.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {chips.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => saveStudentNoteModal(chip)}
                      className={`px-2.5 py-1 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                        noteModalDraft === chip
                          ? "bg-[#2563EB] text-white"
                          : "bg-blue-50 dark:bg-slate-800 text-blue-700 dark:text-slate-200 hover:bg-blue-100"
                      }`}
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              )}

              <Input
                value={noteModalDraft}
                onChange={(e) => setNoteModalDraft(e.target.value)}
                placeholder="Ketik keterangan lain (opsional)..."
                inputSize="default"
              />

              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => setNoteModalStudentId(null)}
                  className="h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Lewati
                </button>
                <button
                  type="button"
                  onClick={() => saveStudentNoteModal()}
                  className="h-10 rounded-lg rp-pill-active text-white text-xs font-semibold cursor-pointer"
                >
                  Simpan Keterangan
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* SWEETALERT2-STYLE CONFIRM & SUCCESS MODAL */}
      {swalDialog && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setSwalDialog(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="rp-swal-title"
            className="w-full max-w-[350px] rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200/80 dark:border-slate-700/80 text-slate-900 dark:text-white p-5 text-center space-y-3.5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className={`mx-auto w-14 h-14 rounded-full border-2 flex items-center justify-center ${
                swalDialog.mode === "CONFIRM_ALL_PRESENT"
                  ? "bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-700/60 text-amber-500 dark:text-amber-400"
                  : "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-700/60 text-emerald-600 dark:text-emerald-400"
              }`}
            >
              {swalDialog.mode === "CONFIRM_ALL_PRESENT" ? (
                <AlertTriangle className="w-7 h-7" />
              ) : (
                <Check className="w-7 h-7" strokeWidth={2.5} />
              )}
            </div>

            <div className="space-y-1">
              <h3 id="rp-swal-title" className="font-display text-base font-bold">
                {swalDialog.title}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {swalDialog.description}
              </p>
            </div>

            <div className="flex items-center justify-center gap-2 pt-1">
              {swalDialog.mode === "CONFIRM_ALL_PRESENT" ? (
                <>
                  <button
                    type="button"
                    onClick={() => setSwalDialog(null)}
                    className="h-10 px-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={applyAllPresentReset}
                    className="h-10 px-4 rounded-lg rp-pill-active text-white text-xs font-semibold cursor-pointer"
                  >
                    Ya, Hadir Semua
                  </button>
                </>
              ) : swalDialog.mode === "SUCCESS_SAVE" && swalDialog.savedSessionRef ? (
                <>
                  <button
                    type="button"
                    onClick={() => setSwalDialog(null)}
                    className="h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    Tutup
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const ref = swalDialog.savedSessionRef;
                      setSwalDialog(null);
                      if (ref) handleCopyOrShareWhatsApp(ref, "COPY");
                    }}
                    className="h-10 px-3 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold cursor-pointer"
                  >
                    Salin WA
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const ref = swalDialog.savedSessionRef;
                      setSwalDialog(null);
                      if (ref) handleCopyOrShareWhatsApp(ref, "OPEN_WA");
                    }}
                    className="h-10 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Buka WA
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setSwalDialog(null)}
                  className="h-10 px-6 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                >
                  OK
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
