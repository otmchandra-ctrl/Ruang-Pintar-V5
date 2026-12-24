"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Award,
  CheckCircle2,
  ClipboardList,
  Download,
  Pencil,
  Plus,
  Save,
  School,
  Table2,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useWorkspaceToast } from "@/components/ui/workspace-toast";
import {
  deleteAssessmentAction,
  saveAssessmentAction,
  saveGradeBatchAction,
} from "@/app/actions/workspace";
import type { ClassSummaryRow, StudentSummaryRow } from "@/lib/teacher/classes";
import { getTodayJakartaDateString } from "@/lib/teacher/attendance";
import {
  ASSESSMENT_CATEGORY_OPTIONS,
  buildLegerCsv,
  computeStudentFinalGrade,
  parseScoreInput,
  validateAssessmentInput,
  type AssessmentCategory,
  type AssessmentRow,
  type AssessmentStatus,
  type GradeEntryRow,
} from "@/lib/teacher/grades";

export interface GradesWorkspaceProps {
  classes: ClassSummaryRow[];
  students: StudentSummaryRow[];
  initialAssessments: AssessmentRow[];
  initialEntries: GradeEntryRow[];
  initialClassId?: string | null;
  todayDateStr?: string;
}

type GradesTab = "INPUT" | "LEGER";

export function GradesWorkspace({
  classes,
  students,
  initialAssessments,
  initialEntries,
  initialClassId = null,
  todayDateStr,
}: GradesWorkspaceProps) {
  const router = useRouter();
  const toast = useWorkspaceToast();
  const resolvedToday = todayDateStr || getTodayJakartaDateString();

  const [assessments, setAssessments] = React.useState<AssessmentRow[]>(initialAssessments);
  const [entries, setEntries] = React.useState<GradeEntryRow[]>(initialEntries);

  const defaultClassId =
    (initialClassId && classes.some((c) => c.id === initialClassId) ? initialClassId : null) ||
    classes[0]?.id ||
    "";

  const [selectedClassId, setSelectedClassId] = React.useState<string>(defaultClassId);
  const [activeTab, setActiveTab] = React.useState<GradesTab>("INPUT");

  // Assessment form states
  const [editingAssessmentId, setEditingAssessmentId] = React.useState<string | null>(null);
  const [judul, setJudul] = React.useState<string>("");
  const [kategori, setKategori] = React.useState<AssessmentCategory>("FORMATIF");
  const [tanggal, setTanggal] = React.useState<string>(resolvedToday);
  const [bobot, setBobot] = React.useState<number>(1);
  const [kkm, setKkm] = React.useState<number>(75);
  const [status, setStatus] = React.useState<AssessmentStatus>("AKTIF");

  // Active assessment & draft score map
  const classAssessments = React.useMemo(
    () => assessments.filter((a) => a.class_id === selectedClassId),
    [assessments, selectedClassId]
  );

  const [activeAssessmentId, setActiveAssessmentId] = React.useState<string>(
    classAssessments[0]?.id ?? ""
  );

  const [draftEdits, setDraftEdits] = React.useState<Record<string, string>>({});
  const [isSavingAssessment, setIsSavingAssessment] = React.useState<boolean>(false);
  const [isSavingGrades, setIsSavingGrades] = React.useState<boolean>(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);

  const activeClass = React.useMemo(
    () => classes.find((c) => c.id === selectedClassId) ?? null,
    [classes, selectedClassId]
  );

  const studentsInClass = React.useMemo(
    () => students.filter((s) => s.class_id === selectedClassId),
    [students, selectedClassId]
  );

  const resolvedActiveAssessment = React.useMemo(
    () =>
      classAssessments.find((a) => a.id === activeAssessmentId) ??
      classAssessments[0] ??
      null,
    [classAssessments, activeAssessmentId]
  );

  const getStudentScoreInput = React.useCallback(
    (assessmentId: string, studentId: string): string => {
      const key = `${assessmentId}:${studentId}`;
      if (draftEdits[key] !== undefined) return draftEdits[key];
      const found = entries.find(
        (e) => e.assessment_id === assessmentId && e.student_id === studentId
      );
      return found && found.nilai !== null && found.nilai !== undefined
        ? String(found.nilai)
        : "";
    },
    [draftEdits, entries]
  );

  const handleClassChange = (nextId: string) => {
    setSelectedClassId(nextId);
    setEditingAssessmentId(null);
    const firstForClass = assessments.find((a) => a.class_id === nextId);
    setActiveAssessmentId(firstForClass?.id ?? "");
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const resetAssessmentForm = () => {
    setEditingAssessmentId(null);
    setJudul("");
    setKategori("FORMATIF");
    setTanggal(resolvedToday);
    setBobot(1);
    setKkm(75);
    setStatus("AKTIF");
    setErrorMessage(null);
  };

  const handleStartEditAssessment = (item: AssessmentRow) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setEditingAssessmentId(item.id);
    setJudul(item.judul);
    setKategori(item.kategori);
    setTanggal(item.tanggal);
    setBobot(item.bobot);
    setKkm(item.kkm);
    setStatus(item.status);
  };

  const handleSaveAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const check = validateAssessmentInput({
      classId: selectedClassId,
      judul,
      kategori,
      tanggal,
      bobot,
      kkm,
      status,
    });

    if (!check.valid) {
      setErrorMessage(check.error);
      return;
    }

    setIsSavingAssessment(true);
    try {
      const res = await saveAssessmentAction({
        assessmentId: editingAssessmentId,
        classId: selectedClassId,
        judul,
        kategori,
        tanggal,
        bobot,
        kkm,
        status,
      });

      if (!res.ok || !res.assessment) {
        setErrorMessage(res.error || "Gagal menyimpan kolom penilaian.");
        return;
      }

      const saved = res.assessment;
      setAssessments((prev) => {
        const exists = prev.some((a) => a.id === saved.id);
        return exists
          ? prev.map((a) => (a.id === saved.id ? saved : a))
          : [saved, ...prev];
      });
      setActiveAssessmentId(saved.id);
      const msg = editingAssessmentId
        ? `Penilaian "${saved.judul}" diperbarui.`
        : `Penilaian "${saved.judul}" dibuat. Silakan isi nilai siswa di sebelah kanan.`;
      setSuccessMessage(msg);
      toast.success(editingAssessmentId ? "Penilaian diperbarui" : "Kolom penilaian ditambahkan", msg);
      resetAssessmentForm();
      router.refresh();
    } finally {
      setIsSavingAssessment(false);
    }
  };

  const handleDeleteAssessment = async (assessmentId: string) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    const res = await deleteAssessmentAction(assessmentId);
    if (!res.ok) {
      setErrorMessage(res.error || "Gagal menghapus penilaian.");
      return;
    }

    const remaining = assessments.filter((a) => a.id !== assessmentId);
    setAssessments(remaining);
    setEntries((prev) => prev.filter((e) => e.assessment_id !== assessmentId));
    toast.info("Penilaian dihapus.");
    if (editingAssessmentId === assessmentId) resetAssessmentForm();
    if (activeAssessmentId === assessmentId) {
      const next = remaining.find((a) => a.class_id === selectedClassId);
      setActiveAssessmentId(next?.id ?? "");
    }
    router.refresh();
  };

  const handleSaveScoresBatch = async () => {
    if (!resolvedActiveAssessment) return;
    setErrorMessage(null);
    setSuccessMessage(null);

    const payloadEntries = studentsInClass.map((st) => ({
      studentId: st.id,
      rawScore: getStudentScoreInput(resolvedActiveAssessment.id, st.id),
    }));

    for (const row of payloadEntries) {
      const check = parseScoreInput(row.rawScore);
      if (!check.valid) {
        setErrorMessage(check.error);
        return;
      }
    }

    setIsSavingGrades(true);
    try {
      const res = await saveGradeBatchAction({
        assessmentId: resolvedActiveAssessment.id,
        classId: selectedClassId,
        entries: payloadEntries,
      });

      if (!res.ok) {
        setErrorMessage(res.error || "Gagal menyimpan daftar nilai.");
        return;
      }

      const savedRecords = res.records || [];
      setEntries((prev) => [
        ...prev.filter((e) => e.assessment_id !== resolvedActiveAssessment.id),
        ...savedRecords,
      ]);
      setDraftEdits((prev) => {
        const prefix = `${resolvedActiveAssessment.id}:`;
        const next: Record<string, string> = {};
        for (const [k, v] of Object.entries(prev)) {
          if (!k.startsWith(prefix)) next[k] = v;
        }
        return next;
      });

      const msg = `Nilai untuk "${resolvedActiveAssessment.judul}" berhasil disimpan (${studentsInClass.length} siswa).`;
      setSuccessMessage(msg);
      toast.success("Daftar nilai tersimpan", msg);
      router.refresh();
    } finally {
      setIsSavingGrades(false);
    }
  };

  const handleDownloadCsv = () => {
    if (!activeClass) return;
    const csvContent = buildLegerCsv(
      activeClass,
      studentsInClass,
      classAssessments,
      entries.filter((e) => e.class_id === activeClass.id)
    );
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const safeName = activeClass.nama_kelas.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    a.href = url;
    a.download = `leger-nilai-${safeName}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Leger diunduh (.CSV)", `File nilai ${activeClass.nama_kelas} siap dibuka di Excel.`);
  };

  const classEntries = React.useMemo(
    () => entries.filter((e) => e.class_id === selectedClassId),
    [entries, selectedClassId]
  );

  const classAverage = React.useMemo(() => {
    const validScores = classEntries
      .map((e) => e.nilai)
      .filter((n): n is number => n !== null && n !== undefined);
    if (validScores.length === 0) return null;
    return Math.round((validScores.reduce((a, b) => a + b, 0) / validScores.length) * 10) / 10;
  }, [classEntries]);

  if (classes.length === 0) {
    return (
      <div className="max-w-4xl mx-auto py-8">
        <div className="rounded-3xl border border-dashed border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 p-10 text-center space-y-3">
          <School className="size-10 text-blue-600 mx-auto" />
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Buat Kelas Terlebih Dahulu
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            Tambahkan minimal satu kelas di menu Kelas Saya sebelum membuat penilaian dan leger rapor.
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
    <div className="max-w-7xl mx-auto py-4 space-y-6">
      {/* Header & Class Selector */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Buku Nilai &amp; Leger Kurikulum Merdeka
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Kelola penilaian formatif &amp; sumatif, hitung nilai akhir tertimbang, dan ekspor leger CSV untuk Excel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedClassId}
            onChange={(e) => handleClassChange(e.target.value)}
            aria-label="Pilih kelas untuk buku nilai"
            className="h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 leading-snug text-[13px] sm:text-sm font-semibold text-slate-900 dark:text-white"
          >
            {classes.map((cls) => (
              <option key={cls.id} value={cls.id}>
                {cls.nama_kelas} — {cls.mata_pelajaran}
              </option>
            ))}
          </select>

          <div className="inline-flex p-1 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setActiveTab("INPUT")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-semibold cursor-pointer ${
                activeTab === "INPUT"
                  ? "bg-blue-600 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              <ClipboardList className="size-3.5" />
              <span>Input Nilai</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("LEGER")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-semibold cursor-pointer ${
                activeTab === "LEGER"
                  ? "bg-blue-600 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              <Table2 className="size-3.5" />
              <span>Leger Kelas</span>
            </button>
          </div>
        </div>
      </div>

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

      {/* TAB 1: Input Penilaian */}
      {activeTab === "INPUT" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Kolom Kiri: Buat / Daftar Penilaian */}
          <div className="lg:col-span-5 space-y-4">
            <form
              onSubmit={handleSaveAssessment}
              className="rounded-[24px] bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="size-8 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                    {editingAssessmentId ? (
                      <Pencil className="size-4" />
                    ) : (
                      <Plus className="size-4" />
                    )}
                  </div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    {editingAssessmentId ? "Edit Penilaian" : "Buat Penilaian Baru"}
                  </h2>
                </div>
                {editingAssessmentId && (
                  <button
                    type="button"
                    onClick={resetAssessmentForm}
                    className="inline-flex items-center gap-1 text-[13px] font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                  >
                    <X className="size-3.5" />
                    <span>Batal</span>
                  </button>
                )}
              </div>

              <div>
                <label
                  htmlFor="ass-title"
                  className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1"
                >
                  Nama Penilaian / Tugas
                </label>
                <Input
                  id="ass-title"
                  value={judul}
                  disabled={isSavingAssessment}
                  onChange={(e) => setJudul(e.target.value)}
                  placeholder="cth: UH 1 Aljabar atau Tugas Praktik"
                  required
                  inputSize="default"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="ass-cat"
                    className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1"
                  >
                    Kategori
                  </label>
                  <select
                    id="ass-cat"
                    value={kategori}
                    disabled={isSavingAssessment}
                    onChange={(e) => setKategori(e.target.value as AssessmentCategory)}
                    className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 leading-snug text-[13px] font-semibold text-slate-900 dark:text-slate-100"
                  >
                    {ASSESSMENT_CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="ass-date"
                    className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1"
                  >
                    Tanggal
                  </label>
                  <Input
                    id="ass-date"
                    type="date"
                    value={tanggal}
                    disabled={isSavingAssessment}
                    onChange={(e) => setTanggal(e.target.value)}
                    className="num text-[13px]"
                    inputSize="sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label
                    htmlFor="ass-weight"
                    className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1"
                  >
                    Bobot
                  </label>
                  <Input
                    id="ass-weight"
                    type="number"
                    min={1}
                    max={100}
                    value={bobot}
                    disabled={isSavingAssessment}
                    onChange={(e) => setBobot(Number.parseInt(e.target.value, 10) || 1)}
                    className="num text-center font-bold"
                    inputSize="sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ass-kkm"
                    className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1"
                  >
                    KKM
                  </label>
                  <Input
                    id="ass-kkm"
                    type="number"
                    min={1}
                    max={100}
                    value={kkm}
                    disabled={isSavingAssessment}
                    onChange={(e) => setKkm(Number.parseInt(e.target.value, 10) || 75)}
                    className="num text-center font-bold"
                    inputSize="sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ass-status"
                    className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1"
                  >
                    Status
                  </label>
                  <select
                    id="ass-status"
                    value={status}
                    disabled={isSavingAssessment}
                    onChange={(e) => setStatus(e.target.value as AssessmentStatus)}
                    className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-2 leading-snug text-[13px] font-semibold text-slate-900 dark:text-slate-100"
                  >
                    <option value="AKTIF">Aktif</option>
                    <option value="SELESAI">Selesai</option>
                    <option value="DRAFT">Draft</option>
                  </select>
                </div>
              </div>

              <Button
                type="submit"
                variant="cobalt"
                isLoading={isSavingAssessment}
                className="w-full"
              >
                {editingAssessmentId ? "Simpan Perubahan" : "Tambah Kolom Penilaian"}
              </Button>
            </form>

            {/* Daftar Penilaian Kelas Ini */}
            <div className="rounded-[24px] bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Daftar Penilaian (<span className="num">{classAssessments.length}</span>)
              </h3>
              {classAssessments.length === 0 ? (
                <p className="text-[13px] text-slate-600 dark:text-slate-400 py-3">
                  Belum ada penilaian untuk kelas ini. Buat satu di atas untuk mulai mengisi nilai.
                </p>
              ) : (
                <div className="space-y-2 max-h-[280px] overflow-y-auto pr-0.5">
                  {classAssessments.map((item) => {
                    const isSelected = resolvedActiveAssessment?.id === item.id;
                    const catMeta =
                      ASSESSMENT_CATEGORY_OPTIONS.find((c) => c.value === item.kategori) ??
                      ASSESSMENT_CATEGORY_OPTIONS[0];
                    return (
                      <div
                        key={item.id}
                        className={`p-3 rounded-xl border transition-all flex items-center justify-between gap-2 ${
                          isSelected
                            ? "bg-blue-50/90 dark:bg-blue-950/40 border-blue-500"
                            : "bg-white dark:bg-slate-950/50 border-slate-200/80 dark:border-slate-800 hover:border-blue-300"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setActiveAssessmentId(item.id)}
                          className="text-left min-w-0 flex-1 cursor-pointer"
                        >
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className={`px-2 py-0.5 rounded-md border text-[13px] font-semibold tracking-[0.04em] ${catMeta.badgeClass}`}
                            >
                              {catMeta.label}
                            </span>
                            <span className="text-[13px] text-slate-600 dark:text-slate-400">
                              Bobot <span className="num">{item.bobot}</span> • KKM <span className="num">{item.kkm}</span>
                            </span>
                          </div>
                          <p className="text-[13px] font-semibold text-slate-900 dark:text-white truncate mt-1">
                            {item.judul}
                          </p>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleStartEditAssessment(item)}
                            title="Edit Penilaian"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 cursor-pointer"
                          >
                            <Pencil className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteAssessment(item.id)}
                            title="Hapus Penilaian"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Kolom Kanan: Tabel Input Nilai Siswa */}
          <div className="lg:col-span-7 rounded-[24px] bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4">
            {!resolvedActiveAssessment ? (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-10 text-center space-y-2">
                <Award className="size-10 text-blue-600 mx-auto" />
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Pilih atau Buat Penilaian
                </h2>
                <p className="text-[13px] text-slate-600 dark:text-slate-400 max-w-sm mx-auto">
                  Buat kolom penilaian baru di sebelah kiri (misalnya UH 1 atau Tugas 1), lalu input nilai siswa di sini.
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                        {resolvedActiveAssessment.judul}
                      </h2>
                      <span className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-[13px] font-semibold tracking-[0.04em]">
                        KKM <span className="num">{resolvedActiveAssessment.kkm}</span>
                      </span>
                    </div>
                    <p className="text-[13px] text-slate-600 dark:text-slate-400 mt-0.5">
                      {activeClass?.nama_kelas} • <span className="num">{resolvedActiveAssessment.tanggal}</span> • Bobot{" "}
                      <span className="num">{resolvedActiveAssessment.bobot}</span>
                    </p>
                  </div>

                  {studentsInClass.length > 0 && (
                    <Button
                      type="button"
                      variant="cobalt"
                      size="sm"
                      isLoading={isSavingGrades}
                      onClick={handleSaveScoresBatch}
                      className="gap-1.5 shrink-0"
                    >
                      <Save className="size-3.5" />
                      <span>Simpan Semua Nilai</span>
                    </Button>
                  )}
                </div>

                {studentsInClass.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-8 text-center space-y-2">
                    <Users className="size-9 text-slate-500 mx-auto" />
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                      Belum Ada Siswa di Kelas Ini
                    </p>
                    <p className="text-[13px] text-slate-600 dark:text-slate-400 max-w-sm mx-auto">
                      Tambahkan siswa terlebih dahulu di{" "}
                      <Link
                        href={`/kelas-saya/${selectedClassId}?tab=SISWA`}
                        className="text-blue-600 font-semibold hover:underline"
                      >
                        Detail Kelas
                      </Link>{" "}
                      agar daftar pengisian nilai muncul otomatis.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
                    {studentsInClass.map((student, idx) => {
                      const raw = getStudentScoreInput(resolvedActiveAssessment.id, student.id);
                      const parsed = parseScoreInput(raw);
                      const isTuntas =
                        parsed.valid &&
                        parsed.value !== null &&
                        parsed.value >= resolvedActiveAssessment.kkm;
                      const isRemedial =
                        parsed.valid &&
                        parsed.value !== null &&
                        parsed.value < resolvedActiveAssessment.kkm;

                      return (
                        <div
                          key={student.id}
                          className="p-3 bg-white dark:bg-slate-900/50 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-[13px] sm:text-sm font-semibold text-slate-900 dark:text-white truncate">
                              <span className="num">{idx + 1}.</span> {student.nama_lengkap}
                            </p>
                            <p className="text-[13px] text-slate-600 dark:text-slate-400">
                              NISN: <span className="num">{student.nisn || "-"}</span>
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {isTuntas && (
                              <span className="hidden sm:inline-block px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[13px] font-semibold tracking-[0.04em]">
                                Tuntas
                              </span>
                            )}
                            {isRemedial && (
                              <span className="hidden sm:inline-block px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[13px] font-semibold tracking-[0.04em]">
                                Perlu Bimbingan
                              </span>
                            )}
                            <Input
                              type="number"
                              min={0}
                              max={100}
                              step="0.5"
                              value={raw}
                              disabled={isSavingGrades}
                              onChange={(e) => {
                                const key = `${resolvedActiveAssessment.id}:${student.id}`;
                                setDraftEdits((prev) => ({
                                  ...prev,
                                  [key]: e.target.value,
                                }));
                              }}
                              placeholder="0–100"
                              aria-label={`Nilai ${student.nama_lengkap}`}
                              inputSize="sm"
                              className="w-24 text-center num font-bold"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Leger Nilai Kelas & Ekspor CSV */}
      {activeTab === "LEGER" && (
        <div className="rounded-[24px] bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Leger Nilai • {activeClass?.nama_kelas} ({activeClass?.mata_pelajaran})
              </h2>
              <p className="text-[13px] text-slate-600 dark:text-slate-400 mt-0.5">
                <span className="num">{studentsInClass.length}</span> Siswa • <span className="num">{classAssessments.length}</span> Penilaian • Rata-rata Kelas:{" "}
                <strong className="num">{classAverage !== null ? classAverage.toFixed(1) : "-"}</strong>
              </p>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={studentsInClass.length === 0}
              onClick={handleDownloadCsv}
              className="gap-1.5 shrink-0"
            >
              <Download className="size-3.5" />
              <span>Ekspor Leger (.CSV)</span>
            </Button>
          </div>

          {studentsInClass.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-8 text-center space-y-2">
              <Users className="size-9 text-slate-500 mx-auto" />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Belum Ada Siswa Terdaftar di Kelas Ini
              </p>
              <Link
                href={`/kelas-saya/${selectedClassId}?tab=SISWA`}
                className="text-[13px] font-semibold text-blue-600 hover:underline inline-block"
              >
                Tambah Siswa di Detail Kelas →
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-semibold uppercase tracking-[0.04em]">
                  <tr>
                    <th className="py-3 px-3">No</th>
                    <th className="py-3 px-3 min-w-[160px]">Nama Siswa</th>
                    {classAssessments.map((ass) => (
                      <th key={ass.id} className="py-3 px-3 text-center whitespace-nowrap">
                        <span className="block">{ass.judul}</span>
                        <span className="text-[13px] text-slate-600 dark:text-slate-400 font-normal normal-case tracking-normal">
                          Bobot <span className="num">{ass.bobot}</span>
                        </span>
                      </th>
                    ))}
                    <th className="py-3 px-3 text-center">Nilai Akhir</th>
                    <th className="py-3 px-3 text-center">Predikat</th>
                    <th className="py-3 px-3 text-center">Ketuntasan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {studentsInClass.map((st, idx) => {
                    const summary = computeStudentFinalGrade(
                      st.id,
                      classAssessments,
                      classEntries
                    );
                    return (
                      <tr key={st.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                        <td className="py-2.5 px-3 num text-slate-600 dark:text-slate-400">{idx + 1}</td>
                        <td className="py-2.5 px-3">
                          <span className="font-semibold text-slate-900 dark:text-white block">
                            {st.nama_lengkap}
                          </span>
                          <span className="text-[13px] num text-slate-600 dark:text-slate-400">
                            {st.nisn || "-"}
                          </span>
                        </td>
                        {classAssessments.map((ass) => {
                          const entry = classEntries.find(
                            (e) => e.assessment_id === ass.id && e.student_id === st.id
                          );
                          return (
                            <td
                              key={ass.id}
                              className="py-2.5 px-3 text-center num font-semibold text-slate-700 dark:text-slate-200"
                            >
                              {entry && entry.nilai !== null && entry.nilai !== undefined
                                ? entry.nilai
                                : "-"}
                            </td>
                          );
                        })}
                        <td className="py-2.5 px-3 text-center num font-bold text-blue-700 dark:text-blue-400">
                          {summary.finalScore !== null ? summary.finalScore.toFixed(1) : "-"}
                        </td>
                        <td className="py-2.5 px-3 text-center font-semibold text-slate-700 dark:text-slate-200">
                          {summary.predikat}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          {summary.tuntas === null ? (
                            <span className="text-slate-600 dark:text-slate-400">-</span>
                          ) : summary.tuntas ? (
                            <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold tracking-[0.04em] text-[13px]">
                              Tuntas
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 font-semibold tracking-[0.04em] text-[13px]">
                              Belum Tuntas
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
