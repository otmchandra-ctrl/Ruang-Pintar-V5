"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BookOpenCheck,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  Eye,
  FileCheck2,
  KeyRound,
  Link2,
  MessageSquareShare,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Shuffle,
  Sparkles,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { TimePicker24H } from "@/components/ui/time-picker-24h";
import { useWorkspaceToast } from "@/components/ui/workspace-toast";
import {
  deleteCbtExamAction,
  deleteCbtQuestionAction,
  gradeCbtEssayAndSyncAction,
  resetCbtAttemptAction,
  saveCbtExamAction,
  saveCbtQuestionAction,
  syncCbtResultsToGradebookAction,
  toggleCbtExamStatusAction,
} from "@/app/actions/workspace";
import type { ClassSummaryRow, StudentSummaryRow } from "@/lib/teacher/classes";
import {
  CBT_DIFFICULTY_OPTIONS,
  CBT_QUESTION_TYPE_OPTIONS,
  buildCbtResultsCsv,
  buildCbtWhatsAppShare,
  generateCbtAccessToken,
  generateCbtExamCode,
  type CbtAttemptRow,
  type CbtDifficulty,
  type CbtExamQuestionRow,
  type CbtExamRow,
  type CbtExamStatus,
  type CbtOptionItem,
  type CbtQuestionBankRow,
  type CbtQuestionType,
} from "@/lib/teacher/cbt";

type CbtTab = "BANK_SOAL" | "PAKET_UJIAN" | "HASIL";

export interface CbtWorkspaceProps {
  classes: ClassSummaryRow[];
  students: StudentSummaryRow[];
  initialQuestionBank: CbtQuestionBankRow[];
  initialExams: CbtExamRow[];
  initialExamQuestions: CbtExamQuestionRow[];
  initialAttempts: CbtAttemptRow[];
  todayDateStr: string;
  schemaReady?: boolean;
}

const DEFAULT_PG_OPTIONS: CbtOptionItem[] = [
  { key: "A", text: "" },
  { key: "B", text: "" },
  { key: "C", text: "" },
  { key: "D", text: "" },
];

export function CbtWorkspace({
  classes,
  students,
  initialQuestionBank,
  initialExams,
  initialExamQuestions,
  initialAttempts,
  todayDateStr,
  schemaReady = true,
}: CbtWorkspaceProps) {
  const router = useRouter();
  const toast = useWorkspaceToast();

  const [questionBank, setQuestionBank] =
    React.useState<CbtQuestionBankRow[]>(initialQuestionBank);
  const [exams, setExams] = React.useState<CbtExamRow[]>(initialExams);
  const [examQuestions, setExamQuestions] =
    React.useState<CbtExamQuestionRow[]>(initialExamQuestions);
  const [attempts, setAttempts] = React.useState<CbtAttemptRow[]>(initialAttempts);

  const [activeTab, setActiveTab] = React.useState<CbtTab>(
    initialQuestionBank.length === 0 ? "BANK_SOAL" : initialExams.length === 0 ? "PAKET_UJIAN" : "PAKET_UJIAN"
  );

  // --- Tab 1: Bank Soal State ---
  const [isQuestionFormOpen, setIsQuestionFormOpen] = React.useState<boolean>(
    initialQuestionBank.length === 0
  );
  const [editingQuestionId, setEditingQuestionId] = React.useState<string | null>(null);
  const [qClassId, setQClassId] = React.useState<string>(classes[0]?.id ?? "");
  const [qMapel, setQMapel] = React.useState<string>(classes[0]?.mata_pelajaran ?? "");
  const [qTopik, setQTopik] = React.useState<string>("");
  const [qType, setQType] = React.useState<CbtQuestionType>("PG");
  const [qDifficulty, setQDifficulty] = React.useState<CbtDifficulty>("SEDANG");
  const [qPrompt, setQPrompt] = React.useState<string>("");
  const [qOptions, setQOptions] = React.useState<CbtOptionItem[]>(DEFAULT_PG_OPTIONS);
  const [qAnswerKey, setQAnswerKey] = React.useState<string>("A");
  const [qPoin, setQPoin] = React.useState<number>(10);
  const [qPembahasan, setQPembahasan] = React.useState<string>("");
  const [isSavingQuestion, setIsSavingQuestion] = React.useState<boolean>(false);
  const [confirmDeleteQId, setConfirmDeleteQId] = React.useState<string | null>(null);

  const [qSearch, setQSearch] = React.useState<string>("");
  const [qFilterMapel, setQFilterMapel] = React.useState<string>("ALL");
  const [qFilterType, setQFilterType] = React.useState<"ALL" | CbtQuestionType>("ALL");
  const [qFilterDifficulty, setQFilterDifficulty] = React.useState<"ALL" | CbtDifficulty>("ALL");

  // --- Tab 2: Paket Ujian State ---
  const [isExamFormOpen, setIsExamFormOpen] = React.useState<boolean>(false);
  const [editingExamId, setEditingExamId] = React.useState<string | null>(null);
  const [eClassId, setEClassId] = React.useState<string>(classes[0]?.id ?? "");
  const [eJudul, setEJudul] = React.useState<string>("");
  const [eDeskripsi, setEDeskripsi] = React.useState<string>("");
  const [eDurasi, setEDurasi] = React.useState<number>(60);
  const [eTanggalMulai, setETanggalMulai] = React.useState<string>(todayDateStr);
  const [eJamMulai, setEJamMulai] = React.useState<string>("07:30");
  const [eTanggalSelesai, setETanggalSelesai] = React.useState<string>(todayDateStr);
  const [eJamSelesai, setEJamSelesai] = React.useState<string>("23:59");
  const [eKodeUjian, setEKodeUjian] = React.useState<string>(() => generateCbtExamCode());
  const [eToken, setEToken] = React.useState<string>(() => generateCbtAccessToken());
  const [eAcakSoal, setEAcakSoal] = React.useState<boolean>(true);
  const [eAcakOpsi, setEAcakOpsi] = React.useState<boolean>(true);
  const [eTampilkanSkor, setETampilkanSkor] = React.useState<boolean>(true);
  const [eKkm, setEKkm] = React.useState<number>(75);
  const [eStatus, setEStatus] = React.useState<CbtExamStatus>("AKTIF");
  const [eSelectedQuestionIds, setESelectedQuestionIds] = React.useState<string[]>([]);
  const [eLinkGradebook, setELinkGradebook] = React.useState<boolean>(true);
  const [eLinkedAssessmentId, setELinkedAssessmentId] = React.useState<string | null>(null);
  const [eBobot, setEBobot] = React.useState<number>(2);
  const [eQuestionFilter, setEQuestionFilter] = React.useState<string>("");
  const [isSavingExam, setIsSavingExam] = React.useState<boolean>(false);
  const [confirmDeleteExamId, setConfirmDeleteExamId] = React.useState<string | null>(null);
  const [previewExamId, setPreviewExamId] = React.useState<string | null>(null);

  // --- Tab 3: Hasil & Koreksi State ---
  const [selectedResultExamId, setSelectedResultExamId] = React.useState<string>(
    initialExams[0]?.id ?? ""
  );
  const [resultFilterStatus, setResultFilterStatus] = React.useState<
    "ALL" | "SELESAI" | "PERLU_KOREKSI" | "BELUM"
  >("ALL");
  const [resultSearch, setResultSearch] = React.useState<string>("");
  const [inspectAttemptId, setInspectAttemptId] = React.useState<string | null>(null);
  const [draftEssayScores, setDraftEssayScores] = React.useState<Record<string, string>>({});
  const [draftTeacherNote, setDraftTeacherNote] = React.useState<string>("");
  const [isSavingCorrection, setIsSavingCorrection] = React.useState<boolean>(false);
  const [isSyncingGrades, setIsSyncingGrades] = React.useState<boolean>(false);
  const [confirmResetAttemptId, setConfirmResetAttemptId] = React.useState<string | null>(null);

  const classMap = React.useMemo(() => new Map(classes.map((c) => [c.id, c])), [classes]);

  const subjectChoices = React.useMemo(() => {
    const set = new Set<string>();
    for (const cls of classes) {
      if (cls.mata_pelajaran.trim()) set.add(cls.mata_pelajaran.trim());
    }
    for (const q of questionBank) {
      if (q.mata_pelajaran.trim()) set.add(q.mata_pelajaran.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "id"));
  }, [classes, questionBank]);

  const filteredQuestions = React.useMemo(() => {
    const query = qSearch.trim().toLowerCase();
    return questionBank.filter((q) => {
      if (qFilterMapel !== "ALL" && q.mata_pelajaran !== qFilterMapel) return false;
      if (qFilterType !== "ALL" && q.tipe !== qFilterType) return false;
      if (qFilterDifficulty !== "ALL" && q.tingkat_kesulitan !== qFilterDifficulty) return false;
      if (query) {
        const hay = `${q.pertanyaan} ${q.topik ?? ""} ${q.mata_pelajaran}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [questionBank, qFilterMapel, qFilterType, qFilterDifficulty, qSearch]);

  const examQuestionsByExam = React.useMemo(() => {
    const map = new Map<string, CbtExamQuestionRow[]>();
    for (const eq of examQuestions) {
      const list = map.get(eq.exam_id) ?? [];
      list.push(eq);
      map.set(eq.exam_id, list);
    }
    return map;
  }, [examQuestions]);

  const attemptsByExam = React.useMemo(() => {
    const map = new Map<string, CbtAttemptRow[]>();
    for (const a of attempts) {
      const list = map.get(a.exam_id) ?? [];
      list.push(a);
      map.set(a.exam_id, list);
    }
    return map;
  }, [attempts]);

  const activeResultExam = React.useMemo(
    () => exams.find((e) => e.id === selectedResultExamId) ?? exams[0] ?? null,
    [exams, selectedResultExamId]
  );

  // --- Handlers: Bank Soal ---
  const resetQuestionForm = () => {
    setEditingQuestionId(null);
    setQClassId(classes[0]?.id ?? "");
    setQMapel(classes[0]?.mata_pelajaran ?? "");
    setQTopik("");
    setQType("PG");
    setQDifficulty("SEDANG");
    setQPrompt("");
    setQOptions(DEFAULT_PG_OPTIONS.map((o) => ({ ...o })));
    setQAnswerKey("A");
    setQPoin(10);
    setQPembahasan("");
  };

  const handleOpenEditQuestion = (q: CbtQuestionBankRow) => {
    setEditingQuestionId(q.id);
    setQClassId(q.class_id ?? "");
    setQMapel(q.mata_pelajaran);
    setQTopik(q.topik ?? "");
    setQType(q.tipe);
    setQDifficulty(q.tingkat_kesulitan);
    setQPrompt(q.pertanyaan);
    setQOptions(
      q.tipe === "PG" && q.opsi_json.length >= 4
        ? q.opsi_json.map((o) => ({ ...o }))
        : DEFAULT_PG_OPTIONS.map((o) => ({ ...o }))
    );
    setQAnswerKey(q.kunci_jawaban ?? (q.tipe === "BENAR_SALAH" ? "BENAR" : "A"));
    setQPoin(q.poin);
    setQPembahasan(q.pembahasan ?? "");
    setIsQuestionFormOpen(true);
  };

  const handleTogglePgOptionCount = () => {
    if (qOptions.length >= 5) {
      const next = qOptions.slice(0, 4);
      setQOptions(next);
      if (qAnswerKey === "E") setQAnswerKey("A");
    } else {
      setQOptions([...qOptions, { key: "E", text: "" }]);
    }
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingQuestion(true);
    const res = await saveCbtQuestionAction({
      questionId: editingQuestionId,
      classId: qClassId || null,
      mataPelajaran: qMapel,
      topik: qTopik,
      tipe: qType,
      tingkatKesulitan: qDifficulty,
      pertanyaan: qPrompt,
      opsi: qOptions,
      kunciJawaban: qAnswerKey,
      poin: Number(qPoin) || 10,
      pembahasan: qPembahasan,
    });
    setIsSavingQuestion(false);

    if (!res.ok || !res.question) {
      toast.error("Gagal menyimpan soal", res.error ?? undefined);
      return;
    }

    setQuestionBank((prev) => {
      const exists = prev.some((item) => item.id === res.question!.id);
      return exists
        ? prev.map((item) => (item.id === res.question!.id ? res.question! : item))
        : [res.question!, ...prev];
    });
    toast.success(editingQuestionId ? "Butir soal diperbarui" : "Soal ditambahkan ke Bank Soal");
    resetQuestionForm();
    setIsQuestionFormOpen(false);
    router.refresh();
  };

  const handleDeleteQuestion = async (id: string) => {
    const res = await deleteCbtQuestionAction(id);
    if (!res.ok) {
      toast.error("Gagal menghapus soal", res.error ?? undefined);
      return;
    }
    setQuestionBank((prev) => prev.filter((item) => item.id !== id));
    setConfirmDeleteQId(null);
    toast.success("Butir soal dihapus");
    router.refresh();
  };

  // --- Handlers: Paket Ujian ---
  const resetExamForm = () => {
    setEditingExamId(null);
    setEClassId(classes[0]?.id ?? "");
    setEJudul("");
    setEDeskripsi("");
    setEDurasi(60);
    setETanggalMulai(todayDateStr);
    setEJamMulai("07:30");
    setETanggalSelesai(todayDateStr);
    setEJamSelesai("23:59");
    setEKodeUjian(generateCbtExamCode());
    setEToken(generateCbtAccessToken());
    setEAcakSoal(true);
    setEAcakOpsi(true);
    setETampilkanSkor(true);
    setEKkm(75);
    setEStatus("AKTIF");
    setESelectedQuestionIds([]);
    setELinkGradebook(true);
    setELinkedAssessmentId(null);
    setEBobot(2);
    setEQuestionFilter("");
  };

  const handleOpenEditExam = (exam: CbtExamRow) => {
    const currentQuestions = examQuestionsByExam.get(exam.id) ?? [];
    const matchedIds = currentQuestions
      .map((eq) => eq.question_id)
      .filter((id): id is string => Boolean(id && questionBank.some((qb) => qb.id === id)));

    setEditingExamId(exam.id);
    setEClassId(exam.class_id);
    setEJudul(exam.judul);
    setEDeskripsi(exam.deskripsi ?? "");
    setEDurasi(exam.durasi_menit);
    setETanggalMulai(exam.tanggal_mulai);
    setEJamMulai(exam.jam_mulai);
    setETanggalSelesai(exam.tanggal_selesai);
    setEJamSelesai(exam.jam_selesai);
    setEKodeUjian(exam.kode_ujian);
    setEToken(exam.token_akses);
    setEAcakSoal(exam.acak_soal);
    setEAcakOpsi(exam.acak_opsi);
    setETampilkanSkor(exam.tampilkan_skor);
    setEKkm(exam.kkm);
    setEStatus(exam.status);
    setESelectedQuestionIds(matchedIds);
    setELinkGradebook(Boolean(exam.linked_assessment_id));
    setELinkedAssessmentId(exam.linked_assessment_id ?? null);
    setIsExamFormOpen(true);
  };

  const pickerFilteredQuestions = React.useMemo(() => {
    const q = eQuestionFilter.trim().toLowerCase();
    return questionBank.filter((item) => {
      if (!q) return true;
      return `${item.pertanyaan} ${item.mata_pelajaran} ${item.topik ?? ""}`
        .toLowerCase()
        .includes(q);
    });
  }, [questionBank, eQuestionFilter]);

  const handleToggleQuestionInExam = (questionId: string) => {
    setESelectedQuestionIds((prev) =>
      prev.includes(questionId) ? prev.filter((id) => id !== questionId) : [...prev, questionId]
    );
  };

  const handleSaveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingExam(true);
    const res = await saveCbtExamAction({
      examId: editingExamId,
      classId: eClassId,
      judul: eJudul,
      deskripsi: eDeskripsi,
      durasiMenit: Number(eDurasi) || 60,
      tanggalMulai: eTanggalMulai,
      jamMulai: eJamMulai,
      tanggalSelesai: eTanggalSelesai,
      jamSelesai: eJamSelesai,
      kodeUjian: eKodeUjian,
      tokenAkses: eToken,
      acakSoal: eAcakSoal,
      acakOpsi: eAcakOpsi,
      tampilkanSkor: eTampilkanSkor,
      kkm: Number(eKkm) || 75,
      status: eStatus,
      questionIds: eSelectedQuestionIds,
      linkToGradebook: eLinkGradebook,
      linkedAssessmentId: eLinkedAssessmentId,
      bobot: Number(eBobot) || 1,
    });
    setIsSavingExam(false);

    if (!res.ok || !res.exam) {
      toast.error("Gagal menyimpan paket ujian", res.error ?? undefined);
      return;
    }

    setExams((prev) => {
      const exists = prev.some((item) => item.id === res.exam!.id);
      return exists
        ? prev.map((item) => (item.id === res.exam!.id ? res.exam! : item))
        : [res.exam!, ...prev];
    });
    if (res.examQuestions) {
      setExamQuestions((prev) => [
        ...prev.filter((eq) => eq.exam_id !== res.exam!.id),
        ...res.examQuestions!,
      ]);
    }
    setSelectedResultExamId(res.exam.id);
    toast.success(
      editingExamId ? "Paket ujian diperbarui" : "Paket ujian CBT siap dibagikan",
      `Kode: ${res.exam.kode_ujian} • Token: ${res.exam.token_akses}`
    );
    resetExamForm();
    setIsExamFormOpen(false);
    router.refresh();
  };

  const handleToggleExamStatus = async (exam: CbtExamRow, nextStatus: CbtExamStatus) => {
    const res = await toggleCbtExamStatusAction(exam.id, nextStatus);
    if (!res.ok) {
      toast.error("Gagal mengubah status ujian", res.error ?? undefined);
      return;
    }
    setExams((prev) => prev.map((item) => (item.id === exam.id ? { ...item, status: nextStatus } : item)));
    toast.success(
      nextStatus === "AKTIF"
        ? "Ujian diaktifkan"
        : nextStatus === "SELESAI"
          ? "Ujian ditutup"
          : "Ujian kembali ke Draf"
    );
    router.refresh();
  };

  const handleDeleteExam = async (examId: string) => {
    const res = await deleteCbtExamAction(examId);
    if (!res.ok) {
      toast.error("Gagal menghapus paket ujian", res.error ?? undefined);
      return;
    }
    setExams((prev) => prev.filter((item) => item.id !== examId));
    setExamQuestions((prev) => prev.filter((eq) => eq.exam_id !== examId));
    setAttempts((prev) => prev.filter((a) => a.exam_id !== examId));
    setConfirmDeleteExamId(null);
    toast.success("Paket ujian dihapus");
    router.refresh();
  };

  const buildExamUrl = (kodeUjian: string) => {
    if (typeof window !== "undefined") {
      return `${window.location.origin}/ujian/${kodeUjian}`;
    }
    return `/ujian/${kodeUjian}`;
  };

  const handleCopyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} disalin`, text);
    } catch {
      toast.error(`Gagal menyalin ${label}`);
    }
  };

  const handleShareWhatsApp = (exam: CbtExamRow) => {
    const cls = classMap.get(exam.class_id);
    const msg = buildCbtWhatsAppShare({
      judul: exam.judul,
      namaKelas: cls?.nama_kelas ?? "Kelas",
      mataPelajaran: cls?.mata_pelajaran ?? "Mata Pelajaran",
      durasiMenit: exam.durasi_menit,
      tanggalMulai: exam.tanggal_mulai,
      jamMulai: exam.jam_mulai,
      tanggalSelesai: exam.tanggal_selesai,
      jamSelesai: exam.jam_selesai,
      kodeUjian: exam.kode_ujian,
      tokenAkses: exam.token_akses,
      examUrl: buildExamUrl(exam.kode_ujian),
    });
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
  };

  // --- Handlers: Hasil & Koreksi ---
  const activeExamStudents = React.useMemo(() => {
    if (!activeResultExam) return [];
    return students.filter((s) => s.class_id === activeResultExam.class_id);
  }, [activeResultExam, students]);

  const activeExamAttempts = React.useMemo(() => {
    if (!activeResultExam) return [];
    return attemptsByExam.get(activeResultExam.id) ?? [];
  }, [activeResultExam, attemptsByExam]);

  const activeExamQuestionsList = React.useMemo(() => {
    if (!activeResultExam) return [];
    return examQuestionsByExam.get(activeResultExam.id) ?? [];
  }, [activeResultExam, examQuestionsByExam]);

  const activeAttemptMap = React.useMemo(
    () => new Map(activeExamAttempts.map((a) => [a.student_id, a])),
    [activeExamAttempts]
  );

  const resultSummary = React.useMemo(() => {
    const selesai = activeExamAttempts.filter((a) => a.status === "SELESAI");
    const perluKoreksi = activeExamAttempts.filter((a) => a.status === "PERLU_KOREKSI").length;
    const avg =
      selesai.length > 0
        ? Math.round(
            (selesai.reduce((acc, item) => acc + (item.skor_akhir ?? 0), 0) / selesai.length) * 10
          ) / 10
        : null;
    const tuntas = activeResultExam
      ? selesai.filter((a) => (a.skor_akhir ?? 0) >= activeResultExam.kkm).length
      : 0;
    return { selesaiCount: selesai.length, perluKoreksi, avg, tuntas };
  }, [activeExamAttempts, activeResultExam]);

  const filteredResultStudents = React.useMemo(() => {
    const query = resultSearch.trim().toLowerCase();
    return activeExamStudents.filter((st) => {
      const att = activeAttemptMap.get(st.id);
      if (resultFilterStatus === "SELESAI" && att?.status !== "SELESAI") return false;
      if (resultFilterStatus === "PERLU_KOREKSI" && att?.status !== "PERLU_KOREKSI") return false;
      if (resultFilterStatus === "BELUM" && att) return false;
      if (query) {
        const hay = `${st.nama_lengkap} ${st.nisn ?? ""}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [activeExamStudents, activeAttemptMap, resultFilterStatus, resultSearch]);

  const inspectingAttempt = React.useMemo(
    () => activeExamAttempts.find((a) => a.id === inspectAttemptId) ?? null,
    [activeExamAttempts, inspectAttemptId]
  );

  const handleOpenInspect = (attempt: CbtAttemptRow) => {
    setInspectAttemptId(attempt.id);
    const initialScores: Record<string, string> = {};
    for (const eq of activeExamQuestionsList) {
      if (eq.tipe === "ESAI") {
        const existing = attempt.skor_esai_json?.[eq.id];
        initialScores[eq.id] = existing !== undefined ? String(existing) : "";
      }
    }
    setDraftEssayScores(initialScores);
    setDraftTeacherNote(attempt.catatan_guru ?? "");
  };

  const handleSaveEssayCorrection = async () => {
    if (!inspectingAttempt || !activeResultExam) return;
    const numericScores: Record<string, number> = {};
    for (const [qId, val] of Object.entries(draftEssayScores)) {
      if (val.trim() !== "") {
        const parsed = Number(val);
        if (Number.isNaN(parsed) || parsed < 0) {
          toast.error("Skor esai tidak valid");
          return;
        }
        numericScores[qId] = parsed;
      }
    }

    setIsSavingCorrection(true);
    const res = await gradeCbtEssayAndSyncAction({
      attemptId: inspectingAttempt.id,
      examId: activeResultExam.id,
      essayScores: numericScores,
      catatanGuru: draftTeacherNote,
    });
    setIsSavingCorrection(false);

    if (!res.ok || !res.attempt) {
      toast.error("Gagal menyimpan koreksi", res.error ?? undefined);
      return;
    }

    setAttempts((prev) => prev.map((a) => (a.id === res.attempt!.id ? res.attempt! : a)));
    toast.success("Koreksi esai tersimpan", "Nilai akhir telah diperbarui.");
    setInspectAttemptId(null);
    router.refresh();
  };

  const handleResetAttempt = async (attemptId: string) => {
    const res = await resetCbtAttemptAction(attemptId);
    if (!res.ok) {
      toast.error("Gagal mereset ujian siswa", res.error ?? undefined);
      return;
    }
    setAttempts((prev) => prev.filter((a) => a.id !== attemptId));
    setConfirmResetAttemptId(null);
    toast.success("Sesi siswa direset", "Siswa dapat mengerjakan ulang ujian.");
    router.refresh();
  };

  const handleSyncAllToGradebook = async () => {
    if (!activeResultExam) return;
    setIsSyncingGrades(true);
    const res = await syncCbtResultsToGradebookAction(activeResultExam.id);
    setIsSyncingGrades(false);
    if (!res.ok) {
      toast.error("Gagal sinkronisasi ke Buku Nilai", res.error ?? undefined);
      return;
    }
    toast.success(
      "Nilai disinkronkan ke Buku Nilai",
      `${res.syncedCount ?? 0} nilai siswa berhasil diperbarui.`
    );
    router.refresh();
  };

  const handleExportResultsCsv = () => {
    if (!activeResultExam) return;
    const cls = classMap.get(activeResultExam.class_id);
    const csv = buildCbtResultsCsv({
      examTitle: activeResultExam.judul,
      className: cls?.nama_kelas ?? "Kelas",
      students: activeExamStudents,
      attempts: activeExamAttempts,
    });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hasil-cbt-${activeResultExam.kode_ujian.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("CSV Hasil Ujian diunduh");
  };

  const previewExam = exams.find((e) => e.id === previewExamId) ?? null;
  const previewQuestions = previewExam ? examQuestionsByExam.get(previewExam.id) ?? [] : [];

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            CBT Ujian Online & Bank Soal
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Susun bank soal, bagikan tautan + token ujian ke siswa tanpa perlu akun, dan sinkronkan nilai otomatis ke Buku Nilai.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {activeTab === "BANK_SOAL" && (
            <Button
              type="button"
              onClick={() => {
                if (isQuestionFormOpen && editingQuestionId) {
                  resetQuestionForm();
                }
                setIsQuestionFormOpen((prev) => !prev);
              }}
              className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white min-h-[44px]"
            >
              {isQuestionFormOpen ? <X className="size-4 mr-1.5" /> : <Plus className="size-4 mr-1.5" />}
              {isQuestionFormOpen ? "Tutup Form" : "Tambah Soal"}
            </Button>
          )}
          {activeTab === "PAKET_UJIAN" && (
            <Button
              type="button"
              onClick={() => {
                if (isExamFormOpen && editingExamId) {
                  resetExamForm();
                }
                setIsExamFormOpen((prev) => !prev);
              }}
              className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white min-h-[44px]"
            >
              {isExamFormOpen ? <X className="size-4 mr-1.5" /> : <Plus className="size-4 mr-1.5" />}
              {isExamFormOpen ? "Tutup Form" : "Buat Paket Ujian"}
            </Button>
          )}
        </div>
      </div>

      {/* Migration Schema Warning */}
      {!schemaReady && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 dark:bg-amber-950/40 dark:border-amber-800 p-4 flex items-start gap-3">
          <AlertTriangle className="size-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-[13px] sm:text-sm text-amber-900 dark:text-amber-200 space-y-1">
            <p className="font-semibold">Tabel CBT belum aktif di database Supabase.</p>
            <p>
              Jalankan file migrasi{" "}
              <code className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900">
                supabase/migrations/0011_cbt_bank_and_exams.sql
              </code>{" "}
              di SQL Editor Supabase agar Bank Soal, Paket Ujian, dan Portal Siswa dapat menyimpan data.
            </p>
          </div>
        </div>
      )}

      {/* 3 Mobile-First Tabs */}
      <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-slate-100/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800">
        {(
          [
            { id: "BANK_SOAL", label: "Bank Soal", count: questionBank.length },
            { id: "PAKET_UJIAN", label: "Paket Ujian", count: exams.length },
            { id: "HASIL", label: "Hasil & Koreksi", count: attempts.length },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[44px] px-2 sm:px-4 py-2 rounded-xl text-[13px] sm:text-sm font-semibold transition-all flex items-center justify-center gap-1.5 ${
                active
                  ? "bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-300 shadow-xs border border-slate-200/70 dark:border-slate-700"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <span className="truncate">{tab.label}</span>
              <span
                className={`num text-[13px] px-1.5 py-0.5 rounded-md ${
                  active
                    ? "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                    : "bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* ===================== TAB 1: BANK SOAL ===================== */}
      {activeTab === "BANK_SOAL" && (
        <div className="space-y-5">
          {isQuestionFormOpen && (
            <form
              onSubmit={handleSaveQuestion}
              className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 shadow-xs space-y-4"
            >
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                  {editingQuestionId ? "Edit Butir Soal" : "Tambah Soal ke Bank Soal"}
                </h2>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    resetQuestionForm();
                    setIsQuestionFormOpen(false);
                  }}
                >
                  Batal
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Mata Pelajaran *
                  </label>
                  <Input
                    list="cbt-subject-list"
                    value={qMapel}
                    onChange={(e) => setQMapel(e.target.value)}
                    placeholder="Contoh: Matematika"
                    className="h-10 rounded-xl"
                    required
                  />
                  <datalist id="cbt-subject-list">
                    {subjectChoices.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Topik / Bab (Opsional)
                  </label>
                  <Input
                    value={qTopik}
                    onChange={(e) => setQTopik(e.target.value)}
                    placeholder="Contoh: Persamaan Linear"
                    className="h-10 rounded-xl"
                  />
                </div>

                <div>
                  <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Tipe Soal
                  </label>
                  <select
                    value={qType}
                    onChange={(e) => {
                      const next = e.target.value as CbtQuestionType;
                      setQType(next);
                      if (next === "BENAR_SALAH") setQAnswerKey("BENAR");
                      else if (next === "PG") setQAnswerKey("A");
                      else setQAnswerKey("");
                    }}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    {CBT_QUESTION_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Kesulitan
                    </label>
                    <select
                      value={qDifficulty}
                      onChange={(e) => setQDifficulty(e.target.value as CbtDifficulty)}
                      className="w-full h-10 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                    >
                      {CBT_DIFFICULTY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Poin
                    </label>
                    <Input
                      type="number"
                      min={1}
                      max={100}
                      value={qPoin}
                      onChange={(e) => setQPoin(Number(e.target.value))}
                      className="h-10 rounded-xl num"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Pertanyaan *
                </label>
                <textarea
                  rows={3}
                  value={qPrompt}
                  onChange={(e) => setQPrompt(e.target.value)}
                  placeholder="Tulis pertanyaan ujian di sini..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  required
                />
              </div>

              {qType === "PG" && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-semibold text-slate-700 dark:text-slate-300">
                      Pilihan Jawaban (ketuk huruf untuk menandai Kunci Jawaban)
                    </span>
                    <button
                      type="button"
                      onClick={handleTogglePgOptionCount}
                      className="text-[13px] font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      {qOptions.length >= 5 ? "Gunakan 4 Opsi (A–D)" : "+ Tambah Opsi E"}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {qOptions.map((opt, idx) => {
                      const isKey = qAnswerKey.toUpperCase() === opt.key;
                      return (
                        <div key={opt.key} className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setQAnswerKey(opt.key)}
                            aria-label={`Jadikan ${opt.key} kunci jawaban`}
                            className={`size-10 shrink-0 rounded-xl font-bold text-sm border transition-colors ${
                              isKey
                                ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                                : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-400"
                            }`}
                          >
                            {opt.key}
                          </button>
                          <Input
                            value={opt.text}
                            onChange={(e) => {
                              const next = [...qOptions];
                              next[idx] = { ...opt, text: e.target.value };
                              setQOptions(next);
                            }}
                            placeholder={`Isi pilihan ${opt.key}...`}
                            className="h-10 rounded-xl"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {qType === "BENAR_SALAH" && (
                <div className="space-y-1.5">
                  <span className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block">
                    Kunci Jawaban
                  </span>
                  <div className="grid grid-cols-2 gap-2.5 max-w-sm">
                    {(["BENAR", "SALAH"] as const).map((val) => {
                      const active = qAnswerKey === val;
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setQAnswerKey(val)}
                          className={`min-h-[44px] rounded-xl font-semibold text-sm border transition-colors ${
                            active
                              ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                              : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                          }`}
                        >
                          {val === "BENAR" ? "Benar" : "Salah"}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {qType === "ESAI" && (
                <div>
                  <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Kata Kunci / Pedoman Penilaian Esai (Opsional, tidak dilihat siswa)
                  </label>
                  <Input
                    value={qAnswerKey}
                    onChange={(e) => setQAnswerKey(e.target.value)}
                    placeholder="Contoh: Menyebutkan minimal 3 tahapan siklus air"
                    className="h-10 rounded-xl"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Pembahasan Singkat (Opsional)
                  </label>
                  <Input
                    value={qPembahasan}
                    onChange={(e) => setQPembahasan(e.target.value)}
                    placeholder="Catatan pembahasan untuk guru..."
                    className="h-10 rounded-xl"
                  />
                </div>
                <div>
                  <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Terkait Kelas (Opsional)
                  </label>
                  <select
                    value={qClassId}
                    onChange={(e) => setQClassId(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    <option value="">Lintas Kelas</option>
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.nama_kelas} — {cls.mata_pelajaran}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="submit"
                  disabled={isSavingQuestion}
                  className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white min-h-[44px] px-5"
                >
                  {isSavingQuestion
                    ? "Menyimpan..."
                    : editingQuestionId
                      ? "Simpan Perubahan Soal"
                      : "Simpan ke Bank Soal"}
                </Button>
              </div>
            </form>
          )}

          {/* Filter Bank Soal */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="relative">
              <Search className="size-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={qSearch}
                onChange={(e) => setQSearch(e.target.value)}
                placeholder="Cari soal atau topik..."
                className="pl-9 h-10 rounded-xl"
              />
            </div>
            <select
              value={qFilterMapel}
              onChange={(e) => setQFilterMapel(e.target.value)}
              className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              <option value="ALL">Semua Mata Pelajaran</option>
              {subjectChoices.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              value={qFilterType}
              onChange={(e) => setQFilterType(e.target.value as "ALL" | CbtQuestionType)}
              className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              <option value="ALL">Semua Tipe Soal</option>
              {CBT_QUESTION_TYPE_OPTIONS.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
            <select
              value={qFilterDifficulty}
              onChange={(e) => setQFilterDifficulty(e.target.value as "ALL" | CbtDifficulty)}
              className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              <option value="ALL">Semua Kesulitan</option>
              {CBT_DIFFICULTY_OPTIONS.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>

          {/* Question List */}
          {filteredQuestions.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-2">
              <BookOpenCheck className="size-10 text-blue-500 mx-auto" />
              <h3 className="font-semibold text-slate-900 dark:text-white">
                {questionBank.length === 0
                  ? "Bank Soal Masih Kosong"
                  : "Tidak ada soal yang cocok dengan filter"}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                Tambahkan butir soal Pilihan Ganda, Benar/Salah, atau Esai Singkat untuk dirakit menjadi paket ujian CBT.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {filteredQuestions.map((q, index) => {
                const typeBadge = CBT_QUESTION_TYPE_OPTIONS.find((t) => t.value === q.tipe);
                const diffBadge = CBT_DIFFICULTY_OPTIONS.find(
                  (d) => d.value === q.tingkat_kesulitan
                );
                return (
                  <div
                    key={q.id}
                    className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="num text-[13px] font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          #{index + 1}
                        </span>
                        {typeBadge && (
                          <span
                            className={`text-[13px] font-semibold tracking-[0.04em] px-2 py-0.5 rounded-full border ${typeBadge.badgeClass}`}
                          >
                            {typeBadge.label}
                          </span>
                        )}
                        {diffBadge && (
                          <span
                            className={`text-[13px] font-semibold tracking-[0.04em] px-2 py-0.5 rounded-full border ${diffBadge.badgeClass}`}
                          >
                            {diffBadge.label}
                          </span>
                        )}
                        <span className="text-[13px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                          <span className="num">{q.poin}</span> poin
                        </span>
                        <span className="text-[13px] font-medium text-slate-600 dark:text-slate-400">
                          • {q.mata_pelajaran}
                          {q.topik ? ` — ${q.topik}` : ""}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenEditQuestion(q)}
                          className="rounded-lg h-8 px-2.5 text-[13px]"
                        >
                          <Pencil className="size-3.5 mr-1" /> Edit
                        </Button>
                        {confirmDeleteQId === q.id ? (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handleDeleteQuestion(q.id)}
                            className="rounded-lg h-8 px-2.5 text-[13px] bg-rose-600 hover:bg-rose-700 text-white"
                          >
                            Konfirmasi Hapus
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setConfirmDeleteQId(q.id)}
                            className="rounded-lg h-8 px-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>

                    <p className="text-sm text-slate-900 dark:text-slate-100 whitespace-pre-line leading-relaxed">
                      {q.pertanyaan}
                    </p>

                    {q.tipe === "PG" && q.opsi_json.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {q.opsi_json.map((opt) => {
                          const isKey = (q.kunci_jawaban ?? "").toUpperCase() === opt.key;
                          return (
                            <div
                              key={opt.key}
                              className={`text-[13px] px-3 py-2 rounded-xl border flex items-center gap-2 ${
                                isKey
                                  ? "bg-emerald-50/80 border-emerald-200 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200 font-semibold"
                                  : "bg-slate-50/70 border-slate-200/70 text-slate-600 dark:bg-slate-950/50 dark:border-slate-800 dark:text-slate-300"
                              }`}
                            >
                              <span className="font-bold">{opt.key}.</span>
                              <span>{opt.text}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {q.tipe === "BENAR_SALAH" && (
                      <p className="text-[13px] font-semibold text-emerald-700 dark:text-emerald-300">
                        Kunci Jawaban: {q.kunci_jawaban === "BENAR" ? "Benar" : "Salah"}
                      </p>
                    )}

                    {q.tipe === "ESAI" && q.kunci_jawaban && (
                      <p className="text-[13px] text-slate-600 dark:text-slate-400">
                        Pedoman jawaban: <span className="font-medium">{q.kunci_jawaban}</span>
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ===================== TAB 2: PAKET UJIAN ===================== */}
      {activeTab === "PAKET_UJIAN" && (
        <div className="space-y-5">
          {classes.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-3">
              <Users className="size-10 text-blue-500 mx-auto" />
              <h3 className="font-semibold text-slate-900 dark:text-white">
                Buat Kelas Terlebih Dahulu
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                Paket ujian CBT terhubung ke kelas dan daftar siswa. Buat kelas Anda di menu Kelas Saya.
              </p>
              <Link
                href="/kelas-saya"
                className="inline-flex items-center justify-center rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 min-h-[44px]"
              >
                Buka Kelas Saya
              </Link>
            </div>
          ) : (
            <>
              {isExamFormOpen && (
                <form
                  onSubmit={handleSaveExam}
                  className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 shadow-xs space-y-5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                      {editingExamId ? "Edit Paket Ujian CBT" : "Rakit Paket Ujian CBT Baru"}
                    </h2>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        resetExamForm();
                        setIsExamFormOpen(false);
                      }}
                    >
                      Batal
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                        Kelas Peserta *
                      </label>
                      <select
                        value={eClassId}
                        onChange={(e) => setEClassId(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                        required
                      >
                        {classes.map((cls) => (
                          <option key={cls.id} value={cls.id}>
                            {cls.nama_kelas} — {cls.mata_pelajaran}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                        Judul Paket Ujian *
                      </label>
                      <Input
                        value={eJudul}
                        onChange={(e) => setEJudul(e.target.value)}
                        placeholder="Contoh: Ulangan Harian Bab 2 — Algoritma"
                        className="h-10 rounded-xl"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Petunjuk Pengerjaan (Opsional)
                    </label>
                    <Input
                      value={eDeskripsi}
                      onChange={(e) => setEDeskripsi(e.target.value)}
                      placeholder="Contoh: Kerjakan secara mandiri. Dilarang membuka catatan atau berpindah tab."
                      className="h-10 rounded-xl"
                    />
                  </div>

                  {/* Schedule 24H WIB & Duration */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    <div>
                      <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                        Tanggal Buka
                      </label>
                      <Input
                        type="date"
                        value={eTanggalMulai}
                        onChange={(e) => setETanggalMulai(e.target.value)}
                        className="h-10 rounded-xl num text-[13px] sm:text-sm"
                        required
                      />
                    </div>
                    <TimePicker24H
                      id="cbt-jam-mulai"
                      label="Jam Buka (24H WIB)"
                      value={eJamMulai}
                      onChange={setEJamMulai}
                    />
                    <div>
                      <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                        Tanggal Tutup
                      </label>
                      <Input
                        type="date"
                        value={eTanggalSelesai}
                        onChange={(e) => setETanggalSelesai(e.target.value)}
                        className="h-10 rounded-xl num text-[13px] sm:text-sm"
                        required
                      />
                    </div>
                    <TimePicker24H
                      id="cbt-jam-selesai"
                      label="Jam Tutup (24H WIB)"
                      value={eJamSelesai}
                      onChange={setEJamSelesai}
                    />
                    <div>
                      <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                        Durasi (Menit)
                      </label>
                      <Input
                        type="number"
                        min={5}
                        max={300}
                        value={eDurasi}
                        onChange={(e) => setEDurasi(Number(e.target.value))}
                        className="h-10 rounded-xl num"
                      />
                    </div>
                  </div>

                  {/* Token, KKM, Status */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                        Kode Ruang Link
                      </label>
                      <Input
                        value={eKodeUjian}
                        onChange={(e) => setEKodeUjian(e.target.value.toUpperCase())}
                        className="h-10 rounded-xl num uppercase"
                      />
                    </div>
                    <div>
                      <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                        Token Akses Siswa
                      </label>
                      <div className="flex gap-1.5">
                        <Input
                          value={eToken}
                          onChange={(e) => setEToken(e.target.value.toUpperCase())}
                          className="h-10 rounded-xl num uppercase font-bold tracking-wider"
                          required
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setEToken(generateCbtAccessToken())}
                          title="Acak token baru"
                          className="h-10 rounded-xl px-2.5 shrink-0"
                        >
                          <RefreshCw className="size-4" />
                        </Button>
                      </div>
                    </div>
                    <div>
                      <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                        KKM (1–100)
                      </label>
                      <Input
                        type="number"
                        min={1}
                        max={100}
                        value={eKkm}
                        onChange={(e) => setEKkm(Number(e.target.value))}
                        className="h-10 rounded-xl num"
                      />
                    </div>
                    <div>
                      <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                        Status Publikasi
                      </label>
                      <select
                        value={eStatus}
                        onChange={(e) => setEStatus(e.target.value as CbtExamStatus)}
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                      >
                        <option value="AKTIF">Aktif (Siap Dikerjakan)</option>
                        <option value="DRAFT">Draf (Disimpan Dulu)</option>
                        <option value="SELESAI">Selesai / Ditutup</option>
                      </select>
                    </div>
                  </div>

                  {/* Switches */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {[
                      {
                        label: "Acak Urutan Soal",
                        checked: eAcakSoal,
                        toggle: () => setEAcakSoal((v) => !v),
                      },
                      {
                        label: "Acak Opsi PG",
                        checked: eAcakOpsi,
                        toggle: () => setEAcakOpsi((v) => !v),
                      },
                      {
                        label: "Tampilkan Skor Langsung",
                        checked: eTampilkanSkor,
                        toggle: () => setETampilkanSkor((v) => !v),
                      },
                      {
                        label: "Sinkron ke Buku Nilai",
                        checked: eLinkGradebook,
                        toggle: () => setELinkGradebook((v) => !v),
                      },
                    ].map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={opt.toggle}
                        className={`min-h-[44px] px-3 py-2 rounded-xl border text-[13px] font-semibold flex items-center justify-between gap-2 transition-colors ${
                          opt.checked
                            ? "bg-blue-50/80 border-blue-200 text-blue-800 dark:bg-blue-950/50 dark:border-blue-800 dark:text-blue-200"
                            : "bg-slate-50 border-slate-200 text-slate-600 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-400"
                        }`}
                      >
                        <span>{opt.label}</span>
                        <span
                          className={`size-5 rounded-md flex items-center justify-center text-[13px] font-bold ${
                            opt.checked
                              ? "bg-blue-600 text-white"
                              : "bg-slate-200 dark:bg-slate-800 text-slate-500"
                          }`}
                        >
                          {opt.checked ? "✓" : ""}
                        </span>
                      </button>
                    ))}
                  </div>

                  {eLinkGradebook && (
                    <div className="flex items-center gap-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-900 p-3">
                      <Link2 className="size-4 text-blue-600 shrink-0" />
                      <span className="text-[13px] text-slate-700 dark:text-slate-300 flex-1">
                        Nilai ujian akan otomatis masuk ke kolom <strong>Sumatif</strong> di{" "}
                        <Link href="/penilaian" className="underline font-semibold">
                          Buku Nilai
                        </Link>
                        .
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[13px] font-semibold text-slate-600 dark:text-slate-300">
                          Bobot:
                        </span>
                        <Input
                          type="number"
                          min={1}
                          max={100}
                          value={eBobot}
                          onChange={(e) => setEBobot(Number(e.target.value))}
                          className="w-16 h-8 rounded-lg num text-[13px]"
                        />
                      </div>
                    </div>
                  )}

                  {/* Question Picker from Bank Soal */}
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-3 bg-slate-50/60 dark:bg-slate-950/40">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                          Pilih Soal dari Bank Soal (<span className="num">{eSelectedQuestionIds.length}</span> dipilih)
                        </h3>
                        <p className="text-[13px] text-slate-600 dark:text-slate-400">
                          Centang butir soal yang ingin dimasukkan ke paket ujian ini.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Input
                          value={eQuestionFilter}
                          onChange={(e) => setEQuestionFilter(e.target.value)}
                          placeholder="Cari di bank soal..."
                          className="h-9 w-44 rounded-xl text-[13px]"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setESelectedQuestionIds(pickerFilteredQuestions.map((q) => q.id))
                          }
                          className="h-9 rounded-xl text-[13px]"
                        >
                          Pilih Semua
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setESelectedQuestionIds([])}
                          className="h-9 rounded-xl text-[13px]"
                        >
                          Kosongkan
                        </Button>
                      </div>
                    </div>

                    {questionBank.length === 0 ? (
                      <div className="text-[13px] text-amber-700 dark:text-amber-300 py-3">
                        Bank Soal masih kosong.{" "}
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab("BANK_SOAL");
                            setIsQuestionFormOpen(true);
                          }}
                          className="underline font-semibold"
                        >
                          Tambah soal dulu di Tab Bank Soal
                        </button>
                        .
                      </div>
                    ) : (
                      <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                        {pickerFilteredQuestions.map((q) => {
                          const selected = eSelectedQuestionIds.includes(q.id);
                          return (
                            <button
                              key={q.id}
                              type="button"
                              onClick={() => handleToggleQuestionInExam(q.id)}
                              className={`w-full text-left p-3 rounded-xl border transition-colors flex items-start gap-3 ${
                                selected
                                  ? "bg-blue-50/90 border-blue-300 dark:bg-blue-950/50 dark:border-blue-700"
                                  : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-blue-200"
                              }`}
                            >
                              <span
                                className={`mt-0.5 size-5 shrink-0 rounded-md flex items-center justify-center text-[13px] font-bold border ${
                                  selected
                                    ? "bg-blue-600 text-white border-blue-600"
                                    : "border-slate-300 dark:border-slate-600"
                                }`}
                              >
                                {selected ? "✓" : ""}
                              </span>
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex flex-wrap items-center gap-1.5 text-[13px] font-semibold">
                                  <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                                    {q.tipe === "BENAR_SALAH" ? "B/S" : q.tipe}
                                  </span>
                                  <span className="text-blue-700 dark:text-blue-300">
                                    <span className="num">{q.poin}</span> poin
                                  </span>
                                  <span className="text-slate-600 dark:text-slate-400">• {q.mata_pelajaran}</span>
                                </div>
                                <p className="text-[13px] text-slate-800 dark:text-slate-200 line-clamp-2">
                                  {q.pertanyaan}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button
                      type="submit"
                      disabled={isSavingExam}
                      className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white min-h-[44px] px-5"
                    >
                      {isSavingExam
                        ? "Menyimpan..."
                        : editingExamId
                          ? "Simpan Perubahan Paket"
                          : "Simpan & Terbitkan Paket Ujian"}
                    </Button>
                  </div>
                </form>
              )}

              {/* Daftar Paket Ujian */}
              {exams.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-3">
                  <FileCheck2 className="size-10 text-blue-500 mx-auto" />
                  <h3 className="font-semibold text-slate-900 dark:text-white">
                    Belum Ada Paket Ujian CBT
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                    Buat paket ujian dari Bank Soal Anda, dapatkan tautan ruang ujian + token otomatis, lalu bagikan ke siswa.
                  </p>
                  <Button
                    type="button"
                    onClick={() => setIsExamFormOpen(true)}
                    className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white min-h-[44px]"
                  >
                    <Plus className="size-4 mr-1.5" /> Buat Paket Ujian Pertama
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {exams.map((exam) => {
                    const cls = classMap.get(exam.class_id);
                    const qList = examQuestionsByExam.get(exam.id) ?? [];
                    const exAttempts = attemptsByExam.get(exam.id) ?? [];
                    const classStudentsCount = students.filter(
                      (s) => s.class_id === exam.class_id
                    ).length;
                    const finishedCount = exAttempts.filter(
                      (a) => a.status === "SELESAI" || a.status === "PERLU_KOREKSI"
                    ).length;

                    const statusBadgeClass =
                      exam.status === "AKTIF"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
                        : exam.status === "SELESAI"
                          ? "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
                          : "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800";

                    return (
                      <div
                        key={exam.id}
                        className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`text-[13px] font-semibold tracking-[0.04em] px-2.5 py-0.5 rounded-full border ${statusBadgeClass}`}
                                >
                                  {exam.status === "AKTIF"
                                    ? "Aktif"
                                    : exam.status === "SELESAI"
                                      ? "Ditutup"
                                      : "Draf"}
                                </span>
                                <span className="text-[13px] font-semibold text-blue-700 dark:text-blue-300">
                                  {cls?.nama_kelas ?? "Kelas"}
                                </span>
                                {exam.linked_assessment_id && (
                                  <span className="text-[13px] px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 font-medium">
                                    Tertaut Buku Nilai
                                  </span>
                                )}
                              </div>
                              <h3 className="text-lg font-semibold text-slate-900 dark:text-white leading-snug">
                                {exam.judul}
                              </h3>
                              <p className="text-[13px] text-slate-600 dark:text-slate-400">
                                {cls?.mata_pelajaran} • <span className="num">{qList.length}</span> soal • <span className="num">{exam.durasi_menit}</span> menit • KKM{" "}
                                <span className="num font-bold">{exam.kkm}</span>
                              </p>
                            </div>
                          </div>

                          {/* Kode & Token Box */}
                          <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 p-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <span className="text-[13px] text-slate-600 dark:text-slate-400 block">Link Ruang Ujian</span>
                                <span className="text-[13px] font-bold text-slate-900 dark:text-white">
                                  /ujian/<span className="num">{exam.kode_ujian}</span>
                                </span>
                              </div>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  handleCopyText(buildExamUrl(exam.kode_ujian), "Tautan ujian")
                                }
                                className="h-8 rounded-lg px-2.5 text-[13px] shrink-0"
                              >
                                <Copy className="size-3.5 mr-1" /> Salin
                              </Button>
                            </div>

                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <span className="text-[13px] text-slate-600 dark:text-slate-400 block">Token Akses</span>
                                <span className="num text-sm font-bold tracking-widest text-blue-700 dark:text-blue-300 flex items-center gap-1">
                                  <KeyRound className="size-3.5" />
                                  {exam.token_akses}
                                </span>
                              </div>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => handleCopyText(exam.token_akses, "Token ujian")}
                                className="h-8 rounded-lg px-2.5 text-[13px] shrink-0"
                              >
                                <Copy className="size-3.5 mr-1" /> Token
                              </Button>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-slate-600 dark:text-slate-400">
                            <span className="num">
                              {exam.tanggal_mulai} {exam.jam_mulai} – {exam.tanggal_selesai}{" "}
                              {exam.jam_selesai} WIB
                            </span>
                            <span className="font-semibold text-slate-700 dark:text-slate-200">
                              <span className="num">{finishedCount}/{classStudentsCount}</span> siswa selesai
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 text-[13px] text-slate-600 dark:text-slate-400">
                            {exam.acak_soal && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800">
                                <Shuffle className="size-3" /> Acak Soal
                              </span>
                            )}
                            {exam.acak_opsi && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800">
                                <Sparkles className="size-3" /> Acak Opsi
                              </span>
                            )}
                            <span>{exam.tampilkan_skor ? "Skor Tampil Langsung" : "Skor Disembunyikan"}</span>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handleShareWhatsApp(exam)}
                            className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white min-h-[38px] text-[13px]"
                          >
                            <MessageSquareShare className="size-3.5 mr-1.5" /> Bagikan WA
                          </Button>

                          <Link
                            href={`/ujian/${exam.kode_ujian}`}
                            target="_blank"
                            className="inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 px-3 min-h-[38px] text-[13px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                          >
                            <Play className="size-3.5 mr-1" /> Buka Portal
                          </Link>

                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setPreviewExamId(exam.id)}
                            className="rounded-xl min-h-[38px] text-[13px]"
                          >
                            <Eye className="size-3.5 mr-1" /> Pratinjau
                          </Button>

                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedResultExamId(exam.id);
                              setActiveTab("HASIL");
                            }}
                            className="rounded-xl min-h-[38px] text-[13px]"
                          >
                            <ClipboardCheck className="size-3.5 mr-1" /> Hasil
                          </Button>

                          {exam.status !== "AKTIF" ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleToggleExamStatus(exam, "AKTIF")}
                              className="rounded-xl min-h-[38px] text-[13px] text-emerald-700 border-emerald-200"
                            >
                              Aktifkan
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleToggleExamStatus(exam, "SELESAI")}
                              className="rounded-xl min-h-[38px] text-[13px]"
                            >
                              Tutup
                            </Button>
                          )}

                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenEditExam(exam)}
                            className="rounded-xl min-h-[38px] text-[13px]"
                          >
                            <Pencil className="size-3.5 mr-1" /> Edit
                          </Button>

                          {confirmDeleteExamId === exam.id ? (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => handleDeleteExam(exam.id)}
                              className="rounded-xl min-h-[38px] text-[13px] bg-rose-600 hover:bg-rose-700 text-white"
                            >
                              Yakin Hapus?
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setConfirmDeleteExamId(exam.id)}
                              className="rounded-xl min-h-[38px] text-rose-600"
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ===================== TAB 3: HASIL & KOREKSI ===================== */}
      {activeTab === "HASIL" && (
        <div className="space-y-5">
          {exams.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-2">
              <ClipboardCheck className="size-10 text-blue-500 mx-auto" />
              <h3 className="font-semibold text-slate-900 dark:text-white">
                Belum Ada Hasil Ujian
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Buat dan aktifkan paket ujian di Tab Paket Ujian agar hasil pengerjaan siswa muncul di sini.
              </p>
            </div>
          ) : (
            <>
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <label className="text-[13px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                    Pilih Paket Ujian
                  </label>
                  <select
                    value={activeResultExam?.id ?? ""}
                    onChange={(e) => {
                      setSelectedResultExamId(e.target.value);
                      setInspectAttemptId(null);
                    }}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-semibold"
                  >
                    {exams.map((exam) => {
                      const cls = classMap.get(exam.class_id);
                      return (
                        <option key={exam.id} value={exam.id}>
                          {exam.judul} ({cls?.nama_kelas ?? "Kelas"}) — {exam.kode_ujian}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {activeResultExam?.linked_assessment_id && (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={isSyncingGrades}
                      onClick={handleSyncAllToGradebook}
                      className="rounded-xl min-h-[44px] text-[13px] font-semibold"
                    >
                      <Link2 className="size-4 mr-1.5" />
                      {isSyncingGrades ? "Menyinkronkan..." : "Sinkron ke Buku Nilai"}
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleExportResultsCsv}
                    className="rounded-xl min-h-[44px] text-[13px] font-semibold"
                  >
                    <Download className="size-4 mr-1.5" /> Ekspor CSV
                  </Button>
                </div>
              </div>

              {/* 4 KPI Summary */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4">
                  <span className="text-[13px] text-slate-600 dark:text-slate-400 block">Selesai Dinilai</span>
                  <span className="num text-2xl font-bold text-slate-900 dark:text-white mt-1 block">
                    {resultSummary.selesaiCount}/{activeExamStudents.length}
                  </span>
                </div>
                <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4">
                  <span className="text-[13px] text-slate-600 dark:text-slate-400 block">Perlu Koreksi Esai</span>
                  <span className="num text-2xl font-bold text-amber-600 mt-1 block">
                    {resultSummary.perluKoreksi}
                  </span>
                </div>
                <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4">
                  <span className="text-[13px] text-slate-600 dark:text-slate-400 block">Rata-Rata Nilai</span>
                  <span className="num text-2xl font-bold text-blue-600 mt-1 block">
                    {resultSummary.avg !== null ? resultSummary.avg : "—"}
                  </span>
                </div>
                <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4">
                  <span className="text-[13px] text-slate-600 dark:text-slate-400 block">
                    Tuntas (≥ <span className="num">{activeResultExam?.kkm ?? 75}</span>)
                  </span>
                  <span className="num text-2xl font-bold text-emerald-600 mt-1 block">
                    {resultSummary.tuntas}
                  </span>
                </div>
              </div>

              {/* Filter Hasil */}
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="size-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    value={resultSearch}
                    onChange={(e) => setResultSearch(e.target.value)}
                    placeholder="Cari nama siswa atau NISN..."
                    className="pl-9 h-10 rounded-xl"
                  />
                </div>
                <select
                  value={resultFilterStatus}
                  onChange={(e) =>
                    setResultFilterStatus(
                      e.target.value as "ALL" | "SELESAI" | "PERLU_KOREKSI" | "BELUM"
                    )
                  }
                  className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  <option value="ALL">Semua Siswa</option>
                  <option value="SELESAI">Selesai</option>
                  <option value="PERLU_KOREKSI">Perlu Koreksi Esai</option>
                  <option value="BELUM">Belum Mengerjakan</option>
                </select>
              </div>

              {/* Daftar Hasil Per Siswa (Mobile-First Cards) */}
              <div className="space-y-2.5">
                {filteredResultStudents.map((st) => {
                  const att = activeAttemptMap.get(st.id);
                  const kkm = activeResultExam?.kkm ?? 75;
                  const finalScore = att?.skor_akhir ?? null;
                  const isPassing = finalScore !== null && finalScore >= kkm;

                  return (
                    <div
                      key={st.id}
                      className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-sm text-slate-900 dark:text-white">
                            {st.nama_lengkap}
                          </span>
                          {st.nisn && (
                            <span className="text-[13px] text-slate-600 dark:text-slate-400">
                              NISN <span className="num">{st.nisn}</span>
                            </span>
                          )}
                          {!att ? (
                            <span className="text-[13px] font-semibold tracking-[0.04em] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                              Belum Mengerjakan
                            </span>
                          ) : att.status === "BERLANGSUNG" ? (
                            <span className="text-[13px] font-semibold tracking-[0.04em] px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                              Sedang Mengerjakan
                            </span>
                          ) : att.status === "PERLU_KOREKSI" ? (
                            <span className="text-[13px] font-semibold tracking-[0.04em] px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                              Perlu Koreksi Esai
                            </span>
                          ) : (
                            <span
                              className={`text-[13px] font-semibold tracking-[0.04em] px-2 py-0.5 rounded-full ${
                                isPassing
                                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                  : "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                              }`}
                            >
                              {isPassing ? "Tuntas" : "Di Bawah KKM"}
                            </span>
                          )}
                        </div>

                        {att && (
                          <div className="flex flex-wrap items-center gap-3 text-[13px] text-slate-600 dark:text-slate-400">
                            <span>
                              Benar:{" "}
                              <strong className="num text-slate-800 dark:text-slate-200">
                                {att.jumlah_benar}/{att.jumlah_soal}
                              </strong>
                            </span>
                            <span>
                              Pindah Tab:{" "}
                              <strong
                                className={`num ${
                                  att.tab_switch_count >= 3
                                    ? "text-rose-600"
                                    : att.tab_switch_count > 0
                                      ? "text-amber-600"
                                      : "text-emerald-600"
                                }`}
                              >
                                {att.tab_switch_count}×
                              </strong>
                            </span>
                            <span>
                              Durasi: <span className="num font-semibold">{Math.max(1, Math.round(att.durasi_detik / 60))}</span> mnt
                            </span>
                          </div>
                        )}
                      </div>

                      {att && (
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <div className="text-left sm:text-right mr-1">
                            <span className="text-[13px] text-slate-600 dark:text-slate-400 block">
                              {att.status === "PERLU_KOREKSI" ? "Skor PG" : "Nilai Akhir"}
                            </span>
                            <span className="num text-lg font-bold text-slate-900 dark:text-white">
                              {att.skor_akhir !== null ? att.skor_akhir : att.skor_otomatis}
                            </span>
                          </div>

                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleOpenInspect(att)}
                            className="rounded-xl min-h-[38px] text-[13px]"
                          >
                            <CheckCircle2 className="size-3.5 mr-1" />
                            {att.status === "PERLU_KOREKSI" ? "Koreksi Esai" : "Detail"}
                          </Button>

                          {confirmResetAttemptId === att.id ? (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => handleResetAttempt(att.id)}
                              className="rounded-xl min-h-[38px] text-[13px] bg-rose-600 hover:bg-rose-700 text-white"
                            >
                              Konfirmasi Reset
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setConfirmResetAttemptId(att.id)}
                              title="Izinkan siswa mengerjakan ulang"
                              className="rounded-xl min-h-[38px] text-[13px] text-rose-600"
                            >
                              <RotateCcw className="size-3.5 mr-1" /> Reset
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* Modal Pratinjau Paket Ujian */}
      {previewExam && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-xl">
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  Pratinjau Soal — {previewExam.judul}
                </h3>
                <p className="text-[13px] text-slate-600 dark:text-slate-400">
                  <span className="num">{previewQuestions.length}</span> butir soal • Durasi <span className="num">{previewExam.durasi_menit}</span> menit
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setPreviewExamId(null)}
              >
                <X className="size-4" />
              </Button>
            </div>
            <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
              {previewQuestions.map((q, idx) => (
                <div
                  key={q.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2"
                >
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-semibold text-blue-600">
                      Soal <span className="num">{idx + 1}</span> ({q.tipe === "BENAR_SALAH" ? "Benar/Salah" : q.tipe})
                    </span>
                    <span className="text-slate-600 dark:text-slate-400">
                      <span className="num">{q.poin}</span> poin
                    </span>
                  </div>
                  <p className="text-sm text-slate-900 dark:text-white whitespace-pre-line">
                    {q.pertanyaan}
                  </p>
                  {q.opsi_json.length > 0 && (
                    <ul className="space-y-1 text-[13px] text-slate-700 dark:text-slate-300 pl-1">
                      {q.opsi_json.map((opt) => (
                        <li key={opt.key}>
                          <span className="font-bold mr-1.5">{opt.key}.</span>
                          {opt.text}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal Detail & Koreksi Esai */}
      {inspectingAttempt && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-2xl w-full max-h-[88vh] flex flex-col shadow-xl">
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  Detail Jawaban & Koreksi Esai
                </h3>
                <p className="text-[13px] text-slate-600 dark:text-slate-400">
                  {students.find((s) => s.id === inspectingAttempt.student_id)?.nama_lengkap ??
                    "Siswa"}{" "}
                  • Skor Otomatis PG/B-S: <span className="num font-semibold">{inspectingAttempt.skor_otomatis}</span>
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setInspectAttemptId(null)}
              >
                <X className="size-4" />
              </Button>
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
              {activeExamQuestionsList.map((eq, idx) => {
                const studentAns = inspectingAttempt.jawaban_json?.[eq.id] ?? "";
                const isObjCorrect =
                  eq.tipe !== "ESAI" &&
                  studentAns.trim().toUpperCase() === (eq.kunci_jawaban ?? "").trim().toUpperCase();

                return (
                  <div
                    key={eq.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-[13px]">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        <span className="num">#{idx + 1}</span> • {eq.tipe} (<span className="num">{eq.poin}</span> poin)
                      </span>
                      {eq.tipe !== "ESAI" && (
                        <span
                          className={`font-semibold px-2 py-0.5 rounded-full ${
                            isObjCorrect
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                          }`}
                        >
                          {isObjCorrect ? "Benar" : `Salah (Kunci: ${eq.kunci_jawaban})`}
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-slate-900 dark:text-white">{eq.pertanyaan}</p>

                    <div className="text-[13px] rounded-xl bg-slate-50 dark:bg-slate-950 p-2.5 border border-slate-200/70 dark:border-slate-800">
                      <span className="text-slate-600 dark:text-slate-400 block mb-0.5">Jawaban Siswa:</span>
                      <p className="text-slate-900 dark:text-slate-100 whitespace-pre-line font-medium">
                        {studentAns || "(Tidak dijawab)"}
                      </p>
                    </div>

                    {eq.tipe === "ESAI" && (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                        {eq.kunci_jawaban && (
                          <span className="text-[13px] text-slate-600 dark:text-slate-400">
                            Pedoman: {eq.kunci_jawaban}
                          </span>
                        )}
                        <div className="flex items-center gap-2">
                          <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300">
                            Skor (<span className="num">0–{eq.poin}</span>):
                          </label>
                          <Input
                            type="number"
                            min={0}
                            max={eq.poin}
                            value={draftEssayScores[eq.id] ?? ""}
                            onChange={(e) =>
                              setDraftEssayScores((prev) => ({
                                ...prev,
                                [eq.id]: e.target.value,
                              }))
                            }
                            className="w-24 h-9 rounded-xl num text-sm"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              <div>
                <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Catatan Guru (Opsional)
                </label>
                <Input
                  value={draftTeacherNote}
                  onChange={(e) => setDraftTeacherNote(e.target.value)}
                  placeholder="Catatan umpan balik untuk hasil ujian..."
                  className="h-10 rounded-xl"
                />
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setInspectAttemptId(null)}
                className="rounded-xl"
              >
                Tutup
              </Button>
              {activeExamQuestionsList.some((q) => q.tipe === "ESAI") && (
                <Button
                  type="button"
                  disabled={isSavingCorrection}
                  onClick={handleSaveEssayCorrection}
                  className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {isSavingCorrection ? "Menyimpan..." : "Simpan Koreksi & Hitung Nilai"}
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
