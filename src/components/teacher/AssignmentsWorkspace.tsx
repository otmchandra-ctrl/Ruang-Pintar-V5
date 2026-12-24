"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ExternalLink,
  FileCheck2,
  Link2,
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
  deleteAssignmentAction,
  saveAssignmentAction,
  saveAssignmentSubmissionsBatchAction,
  toggleAssignmentStatusAction,
} from "@/app/actions/workspace";
import type { ClassSummaryRow, StudentSummaryRow } from "@/lib/teacher/classes";
import { parseScoreInput } from "@/lib/teacher/grades";
import {
  ASSIGNMENT_KIND_OPTIONS,
  SUBMISSION_STATUS_OPTIONS,
  buildAssignmentWhatsAppRecap,
  buildAssignmentsPerClassSummary,
  computeAssignmentProgress,
  validateAssignmentInput,
  type AssignmentKind,
  type AssignmentRow,
  type AssignmentStatus,
  type AssignmentSubmissionRow,
  type SubmissionStatus,
} from "@/lib/teacher/assignments";

type AssignmentsTab = "DAFTAR" | "PERIKSA" | "REKAP";

export interface AssignmentsWorkspaceProps {
  classes: ClassSummaryRow[];
  students: StudentSummaryRow[];
  initialAssignments: AssignmentRow[];
  initialSubmissions: AssignmentSubmissionRow[];
  initialClassId?: string | null;
  todayDateStr: string;
  schemaReady?: boolean;
}

export function AssignmentsWorkspace({
  classes,
  students,
  initialAssignments,
  initialSubmissions,
  initialClassId = null,
  todayDateStr,
  schemaReady = true,
}: AssignmentsWorkspaceProps) {
  const router = useRouter();
  const toast = useWorkspaceToast();

  const [assignments, setAssignments] = React.useState<AssignmentRow[]>(initialAssignments);
  const [submissions, setSubmissions] =
    React.useState<AssignmentSubmissionRow[]>(initialSubmissions);

  const defaultClassId =
    (initialClassId && classes.some((c) => c.id === initialClassId) ? initialClassId : null) ||
    classes[0]?.id ||
    "";

  const [activeTab, setActiveTab] = React.useState<AssignmentsTab>("DAFTAR");
  const [isFormOpen, setIsFormOpen] = React.useState<boolean>(initialAssignments.length === 0);

  // Assignment form state
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [classId, setClassId] = React.useState<string>(defaultClassId);
  const [judul, setJudul] = React.useState<string>("");
  const [jenis, setJenis] = React.useState<AssignmentKind>("TUGAS");
  const [tanggalTenggat, setTanggalTenggat] = React.useState<string>(todayDateStr);
  const [jamTenggat, setJamTenggat] = React.useState<string>("23:59");
  const [tautanUrl, setTautanUrl] = React.useState<string>("");
  const [deskripsi, setDeskripsi] = React.useState<string>("");
  const [status, setStatus] = React.useState<AssignmentStatus>("AKTIF");
  const [linkToGradebook, setLinkToGradebook] = React.useState<boolean>(true);
  const [linkedAssessmentId, setLinkedAssessmentId] = React.useState<string | null>(null);
  const [bobot, setBobot] = React.useState<number>(1);
  const [kkm, setKkm] = React.useState<number>(75);

  // List filters
  const [filterClassId, setFilterClassId] = React.useState<string>(
    initialClassId && classes.some((c) => c.id === initialClassId) ? initialClassId : "ALL"
  );
  const [filterStatus, setFilterStatus] = React.useState<"ALL" | AssignmentStatus>("ALL");
  const [searchQuery, setSearchQuery] = React.useState<string>("");

  // Check & Grade tab state
  const [selectedAssignmentId, setSelectedAssignmentId] = React.useState<string>(
    initialAssignments[0]?.id || ""
  );
  const [studentSearch, setStudentSearch] = React.useState<string>("");
  const [draftStatuses, setDraftStatuses] = React.useState<Record<string, SubmissionStatus>>({});
  const [draftScores, setDraftScores] = React.useState<Record<string, string>>({});
  const [draftNotes, setDraftNotes] = React.useState<Record<string, string>>({});

  const [isSavingAssignment, setIsSavingAssignment] = React.useState<boolean>(false);
  const [isSavingChecks, setIsSavingChecks] = React.useState<boolean>(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const classMap = React.useMemo(() => new Map(classes.map((c) => [c.id, c])), [classes]);

  const activeAssignment = React.useMemo(
    () =>
      assignments.find((a) => a.id === selectedAssignmentId) ?? assignments[0] ?? null,
    [assignments, selectedAssignmentId]
  );

  const resetForm = () => {
    setEditingId(null);
    setJudul("");
    setJenis("TUGAS");
    setTanggalTenggat(todayDateStr);
    setJamTenggat("23:59");
    setTautanUrl("");
    setDeskripsi("");
    setStatus("AKTIF");
    setLinkToGradebook(true);
    setLinkedAssessmentId(null);
    setBobot(1);
    setKkm(75);
    setErrorMessage(null);
  };

  const startEditAssignment = (item: AssignmentRow) => {
    setErrorMessage(null);
    setEditingId(item.id);
    setClassId(item.class_id);
    setJudul(item.judul);
    setJenis(item.jenis);
    setTanggalTenggat(item.tanggal_tenggat);
    setJamTenggat(item.jam_tenggat);
    setTautanUrl(item.tautan_url || "");
    setDeskripsi(item.deskripsi || "");
    setStatus(item.status);
    setLinkToGradebook(Boolean(item.linked_assessment_id));
    setLinkedAssessmentId(item.linked_assessment_id ?? null);
    setIsFormOpen(true);
  };

  const handleSaveAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const check = validateAssignmentInput({
      classId,
      judul,
      jenis,
      tanggalTenggat,
      jamTenggat,
      tautanUrl,
      status,
    });

    if (!check.valid) {
      setErrorMessage(check.error);
      toast.error("Data tugas belum lengkap", check.error || undefined);
      return;
    }

    setIsSavingAssignment(true);
    try {
      const res = await saveAssignmentAction({
        assignmentId: editingId,
        classId,
        judul,
        jenis,
        deskripsi,
        tautanUrl,
        tanggalTenggat,
        jamTenggat,
        status,
        linkToGradebook,
        linkedAssessmentId,
        bobot,
        kkm,
      });

      if (!res.ok || !res.assignment) {
        setErrorMessage(res.error || "Gagal menyimpan tugas.");
        toast.error("Gagal menyimpan tugas", res.error || undefined);
        return;
      }

      const saved = res.assignment;
      setAssignments((prev) => {
        const exists = prev.some((a) => a.id === saved.id);
        return exists
          ? prev.map((a) => (a.id === saved.id ? saved : a))
          : [saved, ...prev];
      });
      setSelectedAssignmentId(saved.id);

      toast.success(
        editingId ? "Tugas diperbarui" : "Tugas berhasil dibuat",
        saved.linked_assessment_id
          ? `"${saved.judul}" tersimpan dan tertaut ke Buku Nilai.`
          : `"${saved.judul}" siap diperiksa per siswa.`
      );
      resetForm();
      setIsFormOpen(false);
      router.refresh();
    } finally {
      setIsSavingAssignment(false);
    }
  };

  const handleToggleStatus = async (item: AssignmentRow) => {
    const nextStatus: AssignmentStatus = item.status === "AKTIF" ? "SELESAI" : "AKTIF";
    const res = await toggleAssignmentStatusAction(item.id, nextStatus);
    if (!res.ok) {
      toast.error("Gagal mengubah status tugas", res.error || undefined);
      return;
    }

    setAssignments((prev) =>
      prev.map((a) => (a.id === item.id ? { ...a, status: nextStatus } : a))
    );
    toast.info(
      nextStatus === "SELESAI" ? "Tugas ditandai selesai" : "Tugas diaktifkan kembali",
      item.judul
    );
    router.refresh();
  };

  const handleDeleteAssignment = async (item: AssignmentRow) => {
    const res = await deleteAssignmentAction(item.id);
    if (!res.ok) {
      toast.error("Gagal menghapus tugas", res.error || undefined);
      return;
    }

    setAssignments((prev) => prev.filter((a) => a.id !== item.id));
    setSubmissions((prev) => prev.filter((s) => s.assignment_id !== item.id));
    if (selectedAssignmentId === item.id) {
      const remaining = assignments.filter((a) => a.id !== item.id);
      setSelectedAssignmentId(remaining[0]?.id || "");
    }
    if (editingId === item.id) resetForm();
    toast.info(`Tugas "${item.judul}" dihapus.`);
    router.refresh();
  };

  const handleCopyWhatsAppRecap = async (item: AssignmentRow) => {
    const cls = classMap.get(item.class_id);
    if (!cls) return;

    const classStudents = students.filter((s) => s.class_id === cls.id);
    const text = buildAssignmentWhatsAppRecap({
      className: cls.nama_kelas,
      subjectName: cls.mata_pelajaran,
      assignment: item,
      students: classStudents,
      submissions,
    });

    try {
      await navigator.clipboard.writeText(text);
      toast.success(
        "Rekap tugas WA disalin",
        `Tempel ke grup WhatsApp kelas ${cls.nama_kelas}.`
      );
    } catch {
      window.open(
        `https://wa.me/?text=${encodeURIComponent(text)}`,
        "_blank",
        "noopener,noreferrer"
      );
    }
  };

  const openCheckTabForAssignment = (assignmentId: string) => {
    setSelectedAssignmentId(assignmentId);
    setStudentSearch("");
    setActiveTab("PERIKSA");
  };

  const filteredAssignments = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return assignments.filter((item) => {
      if (filterClassId !== "ALL" && item.class_id !== filterClassId) return false;
      if (filterStatus !== "ALL" && item.status !== filterStatus) return false;
      if (q) {
        const hay = `${item.judul} ${item.deskripsi || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [assignments, filterClassId, filterStatus, searchQuery]);

  // Helpers for Tab 2 (Periksa & Nilai)
  const checkStudents = React.useMemo(() => {
    if (!activeAssignment) return [];
    return students.filter((s) => s.class_id === activeAssignment.class_id);
  }, [students, activeAssignment]);

  const filteredCheckStudents = React.useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return checkStudents;
    return checkStudents.filter(
      (st) =>
        (st.nama_lengkap || "").toLowerCase().includes(q) ||
        (st.nisn || "").toLowerCase().includes(q)
    );
  }, [checkStudents, studentSearch]);

  const getStudentStatus = React.useCallback(
    (assignmentId: string, studentId: string): SubmissionStatus => {
      const key = `${assignmentId}:${studentId}`;
      if (draftStatuses[key]) return draftStatuses[key];
      const match = submissions.find(
        (s) => s.assignment_id === assignmentId && s.student_id === studentId
      );
      return match?.status ?? "BELUM";
    },
    [draftStatuses, submissions]
  );

  const getStudentScoreText = React.useCallback(
    (assignmentId: string, studentId: string): string => {
      const key = `${assignmentId}:${studentId}`;
      if (draftScores[key] !== undefined) return draftScores[key];
      const match = submissions.find(
        (s) => s.assignment_id === assignmentId && s.student_id === studentId
      );
      return match && match.nilai !== null && match.nilai !== undefined
        ? String(match.nilai)
        : "";
    },
    [draftScores, submissions]
  );

  const getStudentNoteText = React.useCallback(
    (assignmentId: string, studentId: string): string => {
      const key = `${assignmentId}:${studentId}`;
      if (draftNotes[key] !== undefined) return draftNotes[key];
      const match = submissions.find(
        (s) => s.assignment_id === assignmentId && s.student_id === studentId
      );
      return match?.catatan || "";
    },
    [draftNotes, submissions]
  );

  const liveCheckProgress = React.useMemo(() => {
    if (!activeAssignment) return null;
    const simulatedSubs: AssignmentSubmissionRow[] = checkStudents.map((st) => {
      const parsed = parseScoreInput(getStudentScoreText(activeAssignment.id, st.id));
      return {
        id: st.id,
        assignment_id: activeAssignment.id,
        class_id: activeAssignment.class_id,
        student_id: st.id,
        status: getStudentStatus(activeAssignment.id, st.id),
        nilai: parsed.valid ? parsed.value : null,
      };
    });
    return computeAssignmentProgress(activeAssignment.id, checkStudents, simulatedSubs);
  }, [activeAssignment, checkStudents, getStudentScoreText, getStudentStatus]);

  const handleMarkAllSubmitted = () => {
    if (!activeAssignment) return;
    setDraftStatuses((prev) => {
      const next = { ...prev };
      for (const st of checkStudents) {
        next[`${activeAssignment.id}:${st.id}`] = "DIKUMPULKAN";
      }
      return next;
    });
    toast.info(
      "Semua siswa ditandai Kumpul",
      `${checkStudents.length} siswa pada "${activeAssignment.judul}" siap disimpan.`
    );
  };

  const handleSaveChecks = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!activeAssignment) return;
    setErrorMessage(null);

    const entries = checkStudents.map((st) => ({
      studentId: st.id,
      status: getStudentStatus(activeAssignment.id, st.id),
      rawScore: getStudentScoreText(activeAssignment.id, st.id),
      catatan: getStudentNoteText(activeAssignment.id, st.id),
    }));

    for (const item of entries) {
      const parsed = parseScoreInput(item.rawScore);
      if (!parsed.valid) {
        setErrorMessage(parsed.error);
        toast.error("Nilai belum valid", parsed.error || undefined);
        return;
      }
    }

    setIsSavingChecks(true);
    try {
      const res = await saveAssignmentSubmissionsBatchAction({
        assignmentId: activeAssignment.id,
        classId: activeAssignment.class_id,
        linkedAssessmentId: activeAssignment.linked_assessment_id,
        entries,
      });

      if (!res.ok) {
        setErrorMessage(res.error || "Gagal menyimpan pemeriksaan tugas.");
        toast.error("Gagal menyimpan pemeriksaan", res.error || undefined);
        return;
      }

      const savedRows = res.records || [];
      setSubmissions((prev) => {
        const filtered = prev.filter((s) => s.assignment_id !== activeAssignment.id);
        return [...filtered, ...savedRows];
      });

      toast.success(
        "Pemeriksaan tugas tersimpan",
        activeAssignment.linked_assessment_id
          ? `${savedRows.length} siswa diperbarui dan disinkronkan ke Buku Nilai.`
          : `${savedRows.length} siswa diperbarui untuk "${activeAssignment.judul}".`
      );
      router.refresh();
    } finally {
      setIsSavingChecks(false);
    }
  };

  const perClassSummary = React.useMemo(
    () => buildAssignmentsPerClassSummary(classes, assignments, students, submissions),
    [classes, assignments, students, submissions]
  );

  if (classes.length === 0) {
    return (
      <div className="max-w-4xl mx-auto py-8">
        <div className="rounded-[24px] bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-800 p-8 text-center space-y-4">
          <div className="size-14 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center mx-auto">
            <School className="size-7" />
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              Buat Kelas Terlebih Dahulu
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
              Anda belum memiliki kelas aktif. Buat kelas di menu Kelas Saya sebelum
              memberikan tugas dan memantau pengumpulan siswa.
            </p>
          </div>
          <Link
            href="/kelas-saya"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
          >
            Buka Kelas Saya
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-5 pb-28 md:pb-10">
      {/* Header + Primary Action + 3 Tabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Pembelajaran &amp; Tugas
          </h1>
          <p className="text-[13px] sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5">
            Bagikan tugas per kelas, pantau pengumpulan 1-ketuk, dan sinkronkan nilai otomatis ke Buku Nilai.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="cobalt"
            size="sm"
            onClick={() => {
              if (editingId) resetForm();
              setActiveTab("DAFTAR");
              setIsFormOpen((prev) => !prev);
            }}
          >
            <Plus className="size-4 mr-1.5" />
            {isFormOpen && !editingId ? "Tutup Form" : "Buat Tugas Baru"}
          </Button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Menu Pembelajaran dan Tugas"
        className="grid grid-cols-3 sm:inline-flex items-center gap-1 p-1 rounded-2xl bg-slate-100/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 w-full sm:w-fit"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "DAFTAR"}
          onClick={() => setActiveTab("DAFTAR")}
          className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl text-[13px] font-semibold whitespace-nowrap transition-all cursor-pointer ${
            activeTab === "DAFTAR"
              ? "bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-300 shadow-xs"
              : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
          }`}
        >
          <ClipboardCheck className="size-3.5 shrink-0" />
          <span className="sm:hidden">Tugas (<span className="num">{assignments.length}</span>)</span>
          <span className="hidden sm:inline">Daftar Tugas (<span className="num">{assignments.length}</span>)</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "PERIKSA"}
          onClick={() => setActiveTab("PERIKSA")}
          className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl text-[13px] font-semibold whitespace-nowrap transition-all cursor-pointer ${
            activeTab === "PERIKSA"
              ? "bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-300 shadow-xs"
              : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
          }`}
        >
          <FileCheck2 className="size-3.5 shrink-0" />
          <span className="sm:hidden">Periksa</span>
          <span className="hidden sm:inline">Periksa &amp; Nilai</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "REKAP"}
          onClick={() => setActiveTab("REKAP")}
          className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl text-[13px] font-semibold whitespace-nowrap transition-all cursor-pointer ${
            activeTab === "REKAP"
              ? "bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-300 shadow-xs"
              : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
          }`}
        >
          <BarChart3 className="size-3.5 shrink-0" />
          <span className="sm:hidden">Rekap</span>
          <span className="hidden sm:inline">Rekap Kelas</span>
        </button>
      </div>

      {!schemaReady && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/90 dark:bg-amber-950/40 dark:border-amber-800 px-4 py-3 text-[13px] text-amber-900 dark:text-amber-200"
        >
          <AlertCircle className="size-4 shrink-0 mt-0.5 text-amber-600" />
          <div>
            <p className="font-semibold">Tabel Penugasan Belum Aktif di Database</p>
            <p className="mt-0.5">
              Jalankan migrasi <code>supabase/migrations/0010_assignments_and_submissions.sql</code> di SQL Editor Supabase agar tugas siswa dapat disimpan permanen.
            </p>
          </div>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[13px] text-rose-800"
        >
          <AlertCircle className="size-4 shrink-0 text-rose-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* TAB 1: DAFTAR TUGAS + FORM BUAT/EDIT */}
      {activeTab === "DAFTAR" && (
        <div className="space-y-5">
          {isFormOpen && (
            <form
              onSubmit={handleSaveAssignment}
              className="rounded-[24px] bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 shadow-xs space-y-4"
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
                    {editingId ? "Edit Penugasan Kelas" : "Buat Penugasan Baru"}
                  </h2>
                  <p className="text-[13px] text-slate-600 dark:text-slate-400">
                    Gunakan jam tenggat format 24 jam WIB agar jadwal pengumpulan jelas.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setIsFormOpen(false);
                  }}
                  aria-label="Tutup form tugas"
                  className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="size-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label
                    htmlFor="assignment-class"
                    className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1"
                  >
                    Kelas Tujuan
                  </label>
                  <select
                    id="assignment-class"
                    value={classId}
                    onChange={(e) => setClassId(e.target.value)}
                    disabled={isSavingAssignment}
                    className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-semibold text-slate-900 dark:text-slate-100"
                  >
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.nama_kelas} • {cls.mata_pelajaran}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="assignment-kind"
                    className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1"
                  >
                    Jenis Tugas
                  </label>
                  <select
                    id="assignment-kind"
                    value={jenis}
                    onChange={(e) => setJenis(e.target.value as AssignmentKind)}
                    disabled={isSavingAssignment}
                    className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-semibold text-slate-900 dark:text-slate-100"
                  >
                    {ASSIGNMENT_KIND_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="assignment-due-date"
                    className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1"
                  >
                    Tanggal Tenggat
                  </label>
                  <Input
                    id="assignment-due-date"
                    type="date"
                    value={tanggalTenggat}
                    onChange={(e) => setTanggalTenggat(e.target.value)}
                    disabled={isSavingAssignment}
                    className="num"
                  />
                </div>

                <TimePicker24H
                  id="assignment-due-time"
                  label="Jam Tenggat"
                  value={jamTenggat}
                  onChange={setJamTenggat}
                  disabled={isSavingAssignment}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-6">
                  <label
                    htmlFor="assignment-title"
                    className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1"
                  >
                    Judul Tugas / Latihan
                  </label>
                  <Input
                    id="assignment-title"
                    value={judul}
                    onChange={(e) => setJudul(e.target.value)}
                    placeholder="cth: Latihan Bab 3 / Poster Infografis"
                    required
                    disabled={isSavingAssignment}
                  />
                </div>

                <div className="sm:col-span-4">
                  <label
                    htmlFor="assignment-url"
                    className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1"
                  >
                    Tautan LKPD / Instruksi (Opsional)
                  </label>
                  <Input
                    id="assignment-url"
                    type="url"
                    value={tautanUrl}
                    onChange={(e) => setTautanUrl(e.target.value)}
                    placeholder="https://drive.google.com/..."
                    disabled={isSavingAssignment}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="assignment-status"
                    className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1"
                  >
                    Status
                  </label>
                  <select
                    id="assignment-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as AssignmentStatus)}
                    disabled={isSavingAssignment}
                    className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-[13px] font-semibold text-slate-900 dark:text-slate-100"
                  >
                    <option value="AKTIF">Aktif</option>
                    <option value="DRAFT">Draft</option>
                    <option value="SELESAI">Selesai</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="assignment-desc"
                  className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1"
                >
                  Instruksi Singkat untuk Siswa / Kelas (Opsional)
                </label>
                <textarea
                  id="assignment-desc"
                  rows={2}
                  value={deskripsi}
                  onChange={(e) => setDeskripsi(e.target.value)}
                  disabled={isSavingAssignment}
                  placeholder="Tuliskan langkah pengerjaan atau format pengumpulan..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>

              {/* Sinkron ke Buku Nilai */}
              <div className="rounded-2xl bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-3">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={linkToGradebook}
                    onChange={(e) => setLinkToGradebook(e.target.checked)}
                    className="mt-0.5 size-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <div>
                    <span className="text-[13px] sm:text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Link2 className="size-3.5 text-blue-600" />
                      Hubungkan Otomatis ke Buku Nilai &amp; Leger
                    </span>
                    <p className="text-[13px] text-slate-600 dark:text-slate-400 mt-0.5">
                      Nilai yang Anda isi di halaman ini langsung tersimpan ke kolom penilaian kelas tanpa input dua kali.
                    </p>
                  </div>
                </label>

                {linkToGradebook && !linkedAssessmentId && (
                  <div className="grid grid-cols-2 gap-3 pl-6 max-w-sm">
                    <div>
                      <label
                        htmlFor="assignment-weight"
                        className="text-[13px] font-semibold text-slate-600 dark:text-slate-300 block mb-1"
                      >
                        Bobot Nilai
                      </label>
                      <Input
                        id="assignment-weight"
                        type="number"
                        min={1}
                        max={100}
                        inputSize="sm"
                        value={bobot}
                        onChange={(e) => setBobot(Number(e.target.value) || 1)}
                        className="num"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="assignment-kkm"
                        className="text-[13px] font-semibold text-slate-600 dark:text-slate-300 block mb-1"
                      >
                        KKM / Tuntas
                      </label>
                      <Input
                        id="assignment-kkm"
                        type="number"
                        min={1}
                        max={100}
                        inputSize="sm"
                        value={kkm}
                        onChange={(e) => setKkm(Number(e.target.value) || 75)}
                        className="num"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2">
                {editingId && (
                  <Button type="button" variant="outline" size="sm" onClick={resetForm}>
                    Batal Edit
                  </Button>
                )}
                <Button type="submit" variant="cobalt" isLoading={isSavingAssignment}>
                  {editingId ? "Simpan Perubahan Tugas" : "Simpan & Terbitkan Tugas"}
                </Button>
              </div>
            </form>
          )}

          {/* Filter & Search Bar */}
          <div className="rounded-[24px] bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="relative flex-1 max-w-sm">
                <Search className="size-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari judul tugas atau instruksi..."
                  inputSize="sm"
                  className="pl-8"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Filter kelas tugas"
                  value={filterClassId}
                  onChange={(e) => setFilterClassId(e.target.value)}
                  className="h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-[13px] font-semibold text-slate-800 dark:text-slate-200"
                >
                  <option value="ALL">Semua Kelas ({assignments.length})</option>
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.nama_kelas}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter status tugas"
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value as "ALL" | AssignmentStatus)}
                  className="h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-[13px] font-semibold text-slate-800 dark:text-slate-200"
                >
                  <option value="ALL">Semua Status</option>
                  <option value="AKTIF">Aktif</option>
                  <option value="DRAFT">Draft</option>
                  <option value="SELESAI">Selesai</option>
                </select>
              </div>
            </div>

            {filteredAssignments.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-8 text-center space-y-2">
                <BookOpen className="size-8 text-slate-500 mx-auto" />
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {assignments.length === 0
                    ? "Belum Ada Tugas Kelas"
                    : "Tidak Ada Tugas Cocok dengan Filter"}
                </p>
                <p className="text-[13px] text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                  {assignments.length === 0
                    ? "Buat tugas pertama agar progres pengumpulan dan nilai siswa tercatat rapi."
                    : "Ubah kata kunci pencarian atau filter kelas di atas."}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredAssignments.map((item) => {
                  const cls = classMap.get(item.class_id);
                  const kindOpt =
                    ASSIGNMENT_KIND_OPTIONS.find((k) => k.value === item.jenis) ??
                    ASSIGNMENT_KIND_OPTIONS[0];
                  const classStudents = students.filter((s) => s.class_id === item.class_id);
                  const progress = computeAssignmentProgress(
                    item.id,
                    classStudents,
                    submissions
                  );

                  return (
                    <div
                      key={item.id}
                      className="p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/70 space-y-3"
                    >
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`px-2 py-0.5 rounded-md border text-[13px] font-semibold tracking-[0.04em] ${kindOpt.badgeClass}`}
                            >
                              {kindOpt.label}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-md text-[13px] font-semibold tracking-[0.04em] ${
                                item.status === "AKTIF"
                                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                  : item.status === "SELESAI"
                                    ? "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                    : "bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                              }`}
                            >
                              {item.status === "AKTIF"
                                ? "Aktif"
                                : item.status === "SELESAI"
                                  ? "Selesai"
                                  : "Draft"}
                            </span>
                            {item.linked_assessment_id && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 text-[13px] font-semibold tracking-[0.04em]">
                                <Link2 className="size-3" />
                                Tertaut Buku Nilai
                              </span>
                            )}
                          </div>

                          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                            {item.judul}
                          </h3>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-slate-600 dark:text-slate-400">
                            <span className="font-semibold text-slate-700 dark:text-slate-200">
                              {cls ? `${cls.nama_kelas} (${cls.mata_pelajaran})` : "Kelas"}
                            </span>
                            <span className="num inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 font-semibold">
                              <Calendar className="size-3.5" />
                              {item.tanggal_tenggat}
                            </span>
                            <span className="num inline-flex items-center gap-1 text-slate-700 dark:text-slate-300 font-semibold">
                              <Clock className="size-3.5" />
                              {item.jam_tenggat} WIB
                            </span>
                            {item.tautan_url && (
                              <a
                                href={item.tautan_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-blue-600 hover:underline font-semibold"
                              >
                                <ExternalLink className="size-3" />
                                Buka Panduan
                              </a>
                            )}
                          </div>

                          {item.deskripsi && (
                            <p className="text-[13px] text-slate-600 dark:text-slate-300 line-clamp-2">
                              {item.deskripsi}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <Button
                            type="button"
                            variant="cobalt"
                            size="sm"
                            onClick={() => openCheckTabForAssignment(item.id)}
                          >
                            <FileCheck2 className="size-3.5 mr-1" />
                            Periksa &amp; Nilai
                          </Button>

                          <button
                            type="button"
                            onClick={() => handleCopyWhatsAppRecap(item)}
                            title="Salin Rekap WA"
                            className="inline-flex items-center gap-1 px-2.5 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[13px] font-semibold hover:bg-emerald-100 cursor-pointer"
                          >
                            <MessageSquareShare className="size-3.5" />
                            <span>WA</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleStatus(item)}
                            title={item.status === "AKTIF" ? "Tandai Selesai" : "Aktifkan"}
                            className="p-2 rounded-xl text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
                          >
                            <CheckCircle2 className="size-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => startEditAssignment(item)}
                            aria-label={`Edit tugas ${item.judul}`}
                            title="Edit Tugas"
                            className="p-2 rounded-xl text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
                          >
                            <Pencil className="size-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteAssignment(item)}
                            aria-label={`Hapus tugas ${item.judul}`}
                            title="Hapus Tugas"
                            className="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                          <span className="text-slate-600 dark:text-slate-300 font-medium">
                            {progress.totalStudents > 0 ? (
                              <>
                                Kumpul:{" "}
                                <span className="num font-semibold">
                                  {progress.submittedCount + progress.lateCount}/{progress.totalStudents}
                                </span>{" "}
                                siswa (<span className="num font-semibold">{progress.submissionRate}%</span>)
                              </>
                            ) : (
                              "Belum ada siswa di kelas ini"
                            )}
                          </span>
                          <div className="flex items-center gap-2">
                            {progress.averageScore !== null && (
                              <span className="text-blue-700 dark:text-blue-400 font-semibold">
                                Rata Nilai: <span className="num font-bold">{progress.averageScore}</span>
                              </span>
                            )}
                            {progress.missingCount > 0 && (
                              <span className="text-rose-600 font-semibold">
                                Belum: <span className="num font-bold">{progress.missingCount}</span>
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-blue-600 transition-all"
                            style={{ width: `${progress.submissionRate ?? 0}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: PERIKSA & NILAI (1-Tap Mobile-First) */}
      {activeTab === "PERIKSA" && (
        <form onSubmit={handleSaveChecks} className="space-y-4">
          {!activeAssignment ? (
            <div className="rounded-[24px] bg-white/85 dark:bg-slate-900/85 border border-dashed border-slate-200 dark:border-slate-700 p-8 text-center space-y-2">
              <ClipboardCheck className="size-9 text-slate-500 mx-auto" />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Belum Ada Tugas untuk Diperiksa
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("DAFTAR");
                  setIsFormOpen(true);
                }}
                className="text-[13px] font-semibold text-blue-600 hover:underline cursor-pointer"
              >
                + Buat Tugas Pertama →
              </button>
            </div>
          ) : (
            <div className="rounded-[24px] bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 shadow-xs space-y-4">
              {/* Assignment Selector + Quick Actions */}
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex-1 max-w-xl">
                  <label
                    htmlFor="check-assignment-select"
                    className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1"
                  >
                    Pilih Tugas yang Diperiksa
                  </label>
                  <select
                    id="check-assignment-select"
                    value={activeAssignment.id}
                    onChange={(e) => setSelectedAssignmentId(e.target.value)}
                    className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-semibold text-slate-900 dark:text-slate-100"
                  >
                    {assignments.map((a) => {
                      const cls = classMap.get(a.class_id);
                      return (
                        <option key={a.id} value={a.id}>
                          {a.judul} — {cls?.nama_kelas || "Kelas"} ({a.tanggal_tenggat})
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleMarkAllSubmitted}
                    disabled={checkStudents.length === 0 || isSavingChecks}
                  >
                    <CheckCircle2 className="size-3.5 mr-1 text-emerald-600" />
                    Tandai Semua Kumpul
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopyWhatsAppRecap(activeAssignment)}
                    disabled={checkStudents.length === 0}
                  >
                    <MessageSquareShare className="size-3.5 mr-1 text-emerald-600" />
                    Rekap WA
                  </Button>
                </div>
              </div>

              {activeAssignment.linked_assessment_id && (
                <div className="flex items-center justify-between gap-2 rounded-xl bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-800 px-3.5 py-2 text-[13px] text-blue-900 dark:text-blue-200">
                  <span className="flex items-center gap-1.5 font-medium">
                    <Link2 className="size-3.5 text-blue-600 shrink-0" />
                    Nilai di bawah ini otomatis disinkronkan ke Buku Nilai kelas.
                  </span>
                  <Link
                    href={`/penilaian?classId=${activeAssignment.class_id}`}
                    className="font-semibold text-blue-700 dark:text-blue-300 hover:underline shrink-0"
                  >
                    Buka Buku Nilai →
                  </Link>
                </div>
              )}

              {/* Live Tally + Student Search */}
              {liveCheckProgress && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-1.5 text-[13px] font-semibold">
                    <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700">
                      Kumpul: <span className="num">{liveCheckProgress.submittedCount}</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800">
                      Telat: <span className="num">{liveCheckProgress.lateCount}</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-sky-50 text-sky-700">
                      Revisi: <span className="num">{liveCheckProgress.revisionCount}</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700">
                      Belum: <span className="num">{liveCheckProgress.missingCount}</span>
                    </span>
                  </div>

                  <div className="relative w-full sm:w-56">
                    <Search className="size-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <Input
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                      placeholder="Cari nama / NISN..."
                      inputSize="sm"
                      className="pl-8"
                    />
                  </div>
                </div>
              )}

              {checkStudents.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-6 text-center space-y-2">
                  <Users className="size-8 text-slate-500 mx-auto" />
                  <p className="text-[13px] font-semibold text-slate-700 dark:text-slate-300">
                    Belum ada siswa di kelas ini.
                  </p>
                  <Link
                    href={`/kelas-saya/${activeAssignment.class_id}`}
                    className="text-[13px] font-semibold text-blue-600 hover:underline inline-block"
                  >
                    + Tambah Siswa Sekarang →
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
                  {filteredCheckStudents.map((student, idx) => {
                    const currentStatus = getStudentStatus(activeAssignment.id, student.id);
                    const scoreVal = getStudentScoreText(activeAssignment.id, student.id);
                    const noteVal = getStudentNoteText(activeAssignment.id, student.id);

                    return (
                      <div
                        key={student.id}
                        className="p-3 sm:px-4 bg-white dark:bg-slate-900/60 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="num size-6 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[13px] font-semibold flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="text-[13px] sm:text-sm font-semibold text-slate-900 dark:text-white truncate">
                              {student.nama_lengkap}
                            </p>
                            {student.nisn && (
                              <p className="text-[13px] text-slate-600 dark:text-slate-400 truncate">
                                NISN <span className="num">{student.nisn}</span>
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                          {/* 4 1-Tap Status Buttons */}
                          <div
                            role="group"
                            aria-label={`Status tugas ${student.nama_lengkap}`}
                            className="inline-grid grid-cols-4 gap-1 shrink-0"
                          >
                            {SUBMISSION_STATUS_OPTIONS.map((opt) => {
                              const active = currentStatus === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  disabled={isSavingChecks}
                                  aria-pressed={active}
                                  onClick={() =>
                                    setDraftStatuses((prev) => ({
                                      ...prev,
                                      [`${activeAssignment.id}:${student.id}`]: opt.value,
                                    }))
                                  }
                                  className={`h-8 px-2 rounded-lg text-[13px] font-semibold border transition-all cursor-pointer ${
                                    active
                                      ? opt.activeClass
                                      : "bg-slate-50/70 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300"
                                  }`}
                                >
                                  <span className="sm:hidden">{opt.shortLabel}</span>
                                  <span className="hidden sm:inline">{opt.label}</span>
                                </button>
                              );
                            })}
                          </div>

                          <Input
                            type="text"
                            inputMode="decimal"
                            aria-label={`Nilai ${student.nama_lengkap}`}
                            value={scoreVal}
                            onChange={(e) =>
                              setDraftScores((prev) => ({
                                ...prev,
                                [`${activeAssignment.id}:${student.id}`]: e.target.value,
                              }))
                            }
                            placeholder="Nilai"
                            inputSize="sm"
                            className="w-20 num text-center font-bold"
                            disabled={isSavingChecks}
                          />

                          <Input
                            type="text"
                            aria-label={`Catatan ${student.nama_lengkap}`}
                            value={noteVal}
                            onChange={(e) =>
                              setDraftNotes((prev) => ({
                                ...prev,
                                [`${activeAssignment.id}:${student.id}`]: e.target.value,
                              }))
                            }
                            placeholder="Catatan..."
                            inputSize="sm"
                            className="flex-1 min-w-[120px] sm:w-40"
                            disabled={isSavingChecks}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Desktop Save Bar */}
              {checkStudents.length > 0 && (
                <div className="hidden md:flex items-center justify-between pt-2">
                  <p className="text-[13px] text-slate-600 dark:text-slate-400">
                    {liveCheckProgress ? (
                      <>
                        Terkumpul:{" "}
                        <span className="num font-semibold">
                          {liveCheckProgress.submittedCount + liveCheckProgress.lateCount}/{liveCheckProgress.totalStudents}
                        </span>{" "}
                        • Dinilai: <span className="num font-semibold">{liveCheckProgress.gradedCount}</span>
                      </>
                    ) : (
                      ""
                    )}
                  </p>
                  <Button
                    type="submit"
                    variant="cobalt"
                    isLoading={isSavingChecks}
                    className="min-w-[230px]"
                  >
                    Simpan Pemeriksaan &amp; Nilai
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Mobile Sticky Bottom Save Bar */}
          {activeAssignment && checkStudents.length > 0 && (
            <div className="md:hidden fixed bottom-[68px] left-3 right-3 z-30 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200 dark:border-slate-700 shadow-[0_10px_30px_rgba(15,23,42,0.16)] p-2.5 flex items-center justify-between gap-2.5">
              <div className="min-w-0 pl-1">
                <p className="text-[13px] font-semibold text-slate-900 dark:text-white truncate">
                  {liveCheckProgress
                    ? (
                      <span className="num">
                        Kumpul:{liveCheckProgress.submittedCount + liveCheckProgress.lateCount} • Belum:{liveCheckProgress.missingCount} • Nilai:{liveCheckProgress.gradedCount}
                      </span>
                    )
                    : activeAssignment.judul}
                </p>
                <p className="text-[13px] text-slate-600 dark:text-slate-400 truncate">{activeAssignment.judul}</p>
              </div>
              <Button
                type="button"
                variant="cobalt"
                size="sm"
                isLoading={isSavingChecks}
                onClick={() => handleSaveChecks()}
                className="shrink-0"
              >
                Simpan
              </Button>
            </div>
          )}
        </form>
      )}

      {/* TAB 3: REKAP KELAS */}
      {activeTab === "REKAP" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {perClassSummary.map((item) => (
            <div
              key={item.classId}
              className="rounded-[24px] bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between gap-4"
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
                    <span className="num">{item.totalAssignments}</span> Tugas
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between">
                    <span className="num text-2xl font-bold text-slate-900 dark:text-white">
                      {item.averageSubmissionRate !== null
                        ? `${item.averageSubmissionRate}%`
                        : "-"}
                    </span>
                    <span className="text-[13px] text-slate-600 dark:text-slate-400">
                      {item.averageSubmissionRate !== null
                        ? "Rata-rata Kumpul"
                        : "Belum ada tugas aktif"}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all"
                      style={{ width: `${item.averageSubmissionRate ?? 0}%` }}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 text-[13px] font-semibold">
                  <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700">
                    Aktif: <span className="num">{item.activeAssignments}</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                    Selesai: <span className="num">{item.completedAssignments}</span>
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                <Link
                  href={`/kelas-saya/${item.classId}`}
                  className="text-[13px] font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600"
                >
                  Detail Kelas
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setClassId(item.classId);
                    setActiveTab("DAFTAR");
                    setIsFormOpen(true);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-semibold cursor-pointer"
                >
                  + Buat Tugas →
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
