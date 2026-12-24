"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileCheck2,
  KeyRound,
  Lock,
  Send,
  ShieldAlert,
  UserCheck,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  formatDurationMinutesSeconds,
  shuffleWithSeed,
  type CbtOptionItem,
  type CbtQuestionType,
} from "@/lib/teacher/cbt";

export interface PublicCbtExamPortalInfo {
  found: boolean;
  id?: string;
  kode_ujian?: string;
  judul?: string;
  deskripsi?: string | null;
  nama_kelas?: string;
  mata_pelajaran?: string;
  tingkat?: string | null;
  durasi_menit?: number;
  tanggal_mulai?: string;
  jam_mulai?: string;
  tanggal_selesai?: string;
  jam_selesai?: string;
  acak_soal?: boolean;
  acak_opsi?: boolean;
  tampilkan_skor?: boolean;
  kkm?: number;
  status?: "DRAFT" | "AKTIF" | "SELESAI";
  jumlah_soal?: number;
}

interface PortalQuestionItem {
  id: string;
  urutan: number;
  tipe: CbtQuestionType;
  pertanyaan: string;
  opsi_json: CbtOptionItem[];
  poin: number;
}

interface ActiveSessionPayload {
  attempt_id: string;
  student_id: string;
  student_name: string;
  student_nisn: string | null;
  remaining_seconds: number;
  saved_answers: Record<string, string>;
  tab_switch_count: number;
  exam: {
    id: string;
    kode_ujian: string;
    judul: string;
    deskripsi: string | null;
    nama_kelas: string;
    mata_pelajaran: string;
    durasi_menit: number;
    acak_soal: boolean;
    acak_opsi: boolean;
    tampilkan_skor: boolean;
    kkm: number;
  };
  questions: PortalQuestionItem[];
}

interface SubmittedResultPayload {
  status: "SELESAI" | "PERLU_KOREKSI";
  tampilkan_skor: boolean;
  skor_akhir: number | null;
  skor_otomatis: number | null;
  jumlah_benar: number | null;
  jumlah_soal: number;
  has_essay: boolean;
  kkm: number;
}

export interface StudentExamPortalProps {
  kodeUjian: string;
  initialInfo: PublicCbtExamPortalInfo | null;
  envConfigured: boolean;
}

export function StudentExamPortal({
  kodeUjian,
  initialInfo,
  envConfigured,
}: StudentExamPortalProps) {
  const [stage, setStage] = React.useState<"GATE" | "RUNNING" | "SUBMITTED">("GATE");
  const [studentQuery, setStudentQuery] = React.useState<string>("");
  const [tokenInput, setTokenInput] = React.useState<string>("");
  const [gateError, setGateError] = React.useState<string | null>(null);
  const [isStarting, setIsStarting] = React.useState<boolean>(false);

  const [session, setSession] = React.useState<ActiveSessionPayload | null>(null);
  const [orderedQuestions, setOrderedQuestions] = React.useState<PortalQuestionItem[]>([]);
  const [answers, setAnswers] = React.useState<Record<string, string>>({});
  const [currentIndex, setCurrentIndex] = React.useState<number>(0);
  const [remainingSeconds, setRemainingSeconds] = React.useState<number>(0);
  const [tabSwitchCount, setTabSwitchCount] = React.useState<number>(0);
  const [showTabWarning, setShowTabWarning] = React.useState<boolean>(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = React.useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = React.useState<boolean>(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = React.useState<SubmittedResultPayload | null>(null);

  const activeTokenRef = React.useRef<string>("");
  const startWallTimeRef = React.useRef<number>(0);
  const autoSubmitTriggeredRef = React.useRef<boolean>(false);

  const submitExam = React.useCallback(
    async (currentAnswers: Record<string, string>, currentTabs: number) => {
      if (!session || isSubmitting) return;
      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        setSubmitError("Layanan ujian sedang tidak tersedia.");
        return;
      }

      setIsSubmitting(true);
      setSubmitError(null);
      const elapsedSeconds = startWallTimeRef.current
        ? Math.max(1, Math.round((Date.now() - startWallTimeRef.current) / 1000))
        : 1;

      const { data, error } = await supabase.rpc("submit_cbt_exam_attempt", {
        p_attempt_id: session.attempt_id,
        p_kode_ujian: session.exam.kode_ujian,
        p_token: activeTokenRef.current,
        p_answers: currentAnswers,
        p_tab_switch_count: currentTabs,
        p_durasi_detik: elapsedSeconds,
      });

      setIsSubmitting(false);

      if (error || !data || data.ok === false) {
        setSubmitError(
          data?.error || error?.message || "Gagal mengirim jawaban. Periksa koneksi Anda lalu coba lagi."
        );
        return;
      }

      try {
        sessionStorage.removeItem(`rp-cbt-draft-${session.attempt_id}`);
      } catch {
        // ignore storage errors
      }

      setConfirmSubmitOpen(false);
      setSubmittedResult(data as SubmittedResultPayload);
      setStage("SUBMITTED");
    },
    [session, isSubmitting]
  );

  // Persist draft answers locally in sessionStorage during active session
  React.useEffect(() => {
    if (stage !== "RUNNING" || !session) return;
    try {
      sessionStorage.setItem(
        `rp-cbt-draft-${session.attempt_id}`,
        JSON.stringify({ answers, tabSwitchCount })
      );
    } catch {
      // ignore quota errors
    }
  }, [stage, session, answers, tabSwitchCount]);

  // Countdown timer
  React.useEffect(() => {
    if (stage !== "RUNNING" || !session) return;
    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [stage, session]);

  // Auto-submit when timer hits zero
  React.useEffect(() => {
    if (
      stage === "RUNNING" &&
      session &&
      remainingSeconds === 0 &&
      !autoSubmitTriggeredRef.current
    ) {
      autoSubmitTriggeredRef.current = true;
      void submitExam(answers, tabSwitchCount);
    }
  }, [stage, session, remainingSeconds, answers, tabSwitchCount, submitExam]);

  // Lightweight fair tab-switch tracker
  React.useEffect(() => {
    if (stage !== "RUNNING") return;
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        setTabSwitchCount((prev) => prev + 1);
        setShowTabWarning(true);
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [stage]);

  const handleStartExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setGateError(null);

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setGateError("Koneksi ke server ujian belum tersedia.");
      return;
    }

    const cleanToken = tokenInput.trim().toUpperCase();
    if (cleanToken.length < 4) {
      setGateError("Masukkan Token Ujian dari guru.");
      return;
    }
    if (studentQuery.trim().length < 2) {
      setGateError("Masukkan Nama Lengkap atau NISN Anda.");
      return;
    }

    setIsStarting(true);
    const { data, error } = await supabase.rpc("start_cbt_exam_session", {
      p_kode_ujian: kodeUjian,
      p_token: cleanToken,
      p_student_query: studentQuery.trim(),
    });
    setIsStarting(false);

    if (error || !data || data.ok === false) {
      setGateError(data?.error || error?.message || "Gagal memulai sesi ujian.");
      return;
    }

    const payload = data as ActiveSessionPayload;
    activeTokenRef.current = cleanToken;
    startWallTimeRef.current = Date.now();
    autoSubmitTriggeredRef.current = false;

    const preparedQuestions = (payload.exam.acak_soal
      ? shuffleWithSeed(payload.questions, payload.attempt_id)
      : payload.questions
    ).map((q) => ({
      ...q,
      opsi_json:
        q.tipe === "PG" && payload.exam.acak_opsi && Array.isArray(q.opsi_json)
          ? shuffleWithSeed(q.opsi_json, `${payload.attempt_id}:${q.id}`)
          : Array.isArray(q.opsi_json)
            ? q.opsi_json
            : [],
    }));

    let restoredAnswers: Record<string, string> = payload.saved_answers || {};
    let restoredTabs = payload.tab_switch_count || 0;
    try {
      const rawDraft = sessionStorage.getItem(`rp-cbt-draft-${payload.attempt_id}`);
      if (rawDraft) {
        const parsed = JSON.parse(rawDraft) as {
          answers?: Record<string, string>;
          tabSwitchCount?: number;
        };
        if (parsed.answers) restoredAnswers = { ...restoredAnswers, ...parsed.answers };
        if (typeof parsed.tabSwitchCount === "number") {
          restoredTabs = Math.max(restoredTabs, parsed.tabSwitchCount);
        }
      }
    } catch {
      // ignore storage errors
    }

    setSession(payload);
    setOrderedQuestions(preparedQuestions);
    setAnswers(restoredAnswers);
    setTabSwitchCount(restoredTabs);
    setRemainingSeconds(Math.max(0, payload.remaining_seconds));
    setCurrentIndex(0);
    setStage("RUNNING");
  };

  if (!envConfigured) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-center space-y-3">
          <AlertTriangle className="size-10 text-amber-500 mx-auto" />
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Portal Ujian Belum Dikonfigurasi
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Layanan database ujian belum tersambung di lingkungan ini. Hubungi guru atau pengelola sekolah Anda.
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-xl bg-blue-600 text-white text-sm font-semibold px-4 min-h-[44px]"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    );
  }

  if (!initialInfo || !initialInfo.found) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-center space-y-3">
          <FileCheck2 className="size-10 text-slate-500 mx-auto" />
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Ruang Ujian Tidak Ditemukan
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Kode ruang <span className="num font-bold">{kodeUjian}</span> tidak terdaftar atau sudah dihapus. Pastikan tautan dari guru Anda sudah benar.
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold px-4 min-h-[44px]"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    );
  }

  // ===================== STAGE 1: GATE =====================
  if (stage === "GATE") {
    const isClosed = initialInfo.status !== "AKTIF";
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/40 to-sky-50 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900 flex items-center justify-center p-4">
        <div className="max-w-lg w-full rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-lg p-5 sm:p-8 space-y-6">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-[0.04em] text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/70 px-3 py-1 rounded-full">
              <FileCheck2 className="size-3.5" /> Ruang Pintar CBT
            </span>
            <span className="num text-[13px] font-bold text-slate-600 dark:text-slate-400">
              {initialInfo.kode_ujian}
            </span>
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white leading-snug">
              {initialInfo.judul}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {initialInfo.nama_kelas} • {initialInfo.mata_pelajaran}
            </p>
            {initialInfo.deskripsi && (
              <p className="text-[13px] sm:text-sm rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/70 dark:border-slate-800 p-3 text-slate-600 dark:text-slate-300">
                {initialInfo.deskripsi}
              </p>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-950 p-3 border border-slate-200/70 dark:border-slate-800">
              <span className="text-[13px] text-slate-600 dark:text-slate-400 block">Jumlah Soal</span>
              <span className="num text-base font-bold text-slate-900 dark:text-white">
                {initialInfo.jumlah_soal ?? 0}
              </span>
            </div>
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-950 p-3 border border-slate-200/70 dark:border-slate-800">
              <span className="text-[13px] text-slate-600 dark:text-slate-400 block">Durasi</span>
              <span className="text-base font-bold text-slate-900 dark:text-white">
                <span className="num">{initialInfo.durasi_menit}</span> mnt
              </span>
            </div>
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-950 p-3 border border-slate-200/70 dark:border-slate-800">
              <span className="text-[13px] text-slate-600 dark:text-slate-400 block">Batas Waktu</span>
              <span className="num text-[13px] font-bold text-slate-900 dark:text-white">
                {initialInfo.jam_selesai} WIB
              </span>
            </div>
          </div>

          {isClosed ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 dark:bg-amber-950/40 dark:border-amber-800 p-4 flex items-start gap-3">
              <Lock className="size-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-sm text-amber-900 dark:text-amber-200">
                <p className="font-semibold">
                  {initialInfo.status === "DRAFT"
                    ? "Ujian Belum Dibuka"
                    : "Ujian Sudah Ditutup"}
                </p>
                <p className="text-[13px] mt-0.5">
                  Hubungi guru pengampu apabila ujian seharusnya sedang berlangsung.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleStartExam} className="space-y-4">
              <div>
                <label
                  htmlFor="cbt-student-query"
                  className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1.5"
                >
                  Nama Lengkap atau NISN Anda *
                </label>
                <div className="relative">
                  <UserCheck className="size-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <Input
                    id="cbt-student-query"
                    value={studentQuery}
                    onChange={(e) => setStudentQuery(e.target.value)}
                    placeholder="Contoh: Budi Santoso atau 0081234567"
                    className="pl-10 h-11 rounded-xl"
                    required
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="cbt-token-input"
                  className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1.5"
                >
                  Token Ujian dari Guru *
                </label>
                <div className="relative">
                  <KeyRound className="size-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <Input
                    id="cbt-token-input"
                    value={tokenInput}
                    onChange={(e) => setTokenInput(e.target.value.toUpperCase())}
                    placeholder="Contoh: A9K2M4"
                    className="pl-10 h-11 rounded-xl num uppercase font-bold tracking-widest"
                    required
                  />
                </div>
              </div>

              {gateError && (
                <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-[13px] text-rose-700 dark:text-rose-200 font-medium">
                  {gateError}
                </div>
              )}

              <Button
                type="submit"
                disabled={isStarting}
                className="w-full min-h-[48px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-sm"
              >
                {isStarting ? "Memeriksa Data & Menyiapkan Soal..." : "Mulai Kerjakan Ujian"}
              </Button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // ===================== STAGE 2: RUNNING EXAM =====================
  if (stage === "RUNNING" && session) {
    const activeQuestion = orderedQuestions[currentIndex];
    const answeredCount = orderedQuestions.filter(
      (q) => (answers[q.id] ?? "").trim().length > 0
    ).length;
    const isLastQuestion = currentIndex === orderedQuestions.length - 1;
    const isCriticalTime = remainingSeconds <= 60;
    const isLowTime = remainingSeconds <= 300 && !isCriticalTime;

    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-28">
        {/* Sticky Top Exam Header */}
        <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-blue-600 dark:text-blue-400 truncate">
                {session.student_name} • {session.exam.nama_kelas}
              </p>
              <h1 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                {session.exam.judul}
              </h1>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {tabSwitchCount > 0 && (
                <span className="hidden sm:inline-flex items-center gap-1 text-[13px] font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                  <ShieldAlert className="size-3.5" /> <span className="num">{tabSwitchCount}</span>× pindah tab
                </span>
              )}
              <div
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl num text-sm font-bold border ${
                  isCriticalTime
                    ? "bg-rose-600 text-white border-rose-600 animate-pulse"
                    : isLowTime
                      ? "bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300"
                      : "bg-slate-100 text-slate-900 border-slate-200 dark:bg-slate-800 dark:text-white dark:border-slate-700"
                }`}
              >
                <Clock className="size-4" />
                <span>{formatDurationMinutesSeconds(remainingSeconds)}</span>
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-3xl mx-auto px-4 py-5 space-y-5">
          {showTabWarning && (
            <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 p-3.5 flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 text-[13px] text-amber-900 dark:text-amber-200">
                <ShieldAlert className="size-4 text-amber-600 shrink-0 mt-0.5" />
                <p>
                  Aktivitas keluar dari halaman ujian tercatat (<span className="num">{tabSwitchCount}</span>×). Tetap fokus pada layar ujian hingga selesai.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTabWarning(false)}
                className="text-[13px] font-semibold text-amber-700 dark:text-amber-300 shrink-0"
              >
                Tutup
              </button>
            </div>
          )}

          {/* Question Number Strip */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 space-y-2">
            <div className="flex items-center justify-between text-[13px] text-slate-600 dark:text-slate-400">
              <span>
                Terjawab:{" "}
                <strong className="num text-slate-900 dark:text-white">
                  {answeredCount}/{orderedQuestions.length}
                </strong>
              </span>
              <span>
                Soal <span className="num font-semibold">{currentIndex + 1}</span> dari <span className="num font-semibold">{orderedQuestions.length}</span>
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {orderedQuestions.map((q, idx) => {
                const isActive = idx === currentIndex;
                const isAnswered = (answers[q.id] ?? "").trim().length > 0;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={`size-9 rounded-xl num text-[13px] font-bold border transition-colors ${
                      isActive
                        ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                        : isAnswered
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
                          : "bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Question Card */}
          {activeQuestion && (
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between gap-2 text-[13px]">
                <span className="font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                  Soal <span className="num font-bold">#{currentIndex + 1}</span>
                </span>
                <span className="text-slate-600 dark:text-slate-400">
                  <span className="num font-semibold">{activeQuestion.poin}</span> poin
                </span>
              </div>

              <p className="text-base sm:text-lg text-slate-900 dark:text-white whitespace-pre-line leading-relaxed font-medium">
                {activeQuestion.pertanyaan}
              </p>

              {/* PG Options */}
              {activeQuestion.tipe === "PG" && (
                <div className="space-y-2.5">
                  {activeQuestion.opsi_json.map((opt, idx) => {
                    const displayLetter = String.fromCharCode(65 + idx);
                    const selected =
                      (answers[activeQuestion.id] ?? "").toUpperCase() === opt.key.toUpperCase();
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [activeQuestion.id]: opt.key }))
                        }
                        className={`w-full text-left min-h-[52px] p-3.5 rounded-2xl border transition-all flex items-center gap-3 ${
                          selected
                            ? "bg-blue-50 border-blue-600 text-blue-950 dark:bg-blue-950/60 dark:border-blue-500 dark:text-white shadow-xs"
                            : "bg-slate-50/70 border-slate-200 text-slate-800 dark:bg-slate-950/60 dark:border-slate-800 dark:text-slate-200 hover:border-blue-300"
                        }`}
                      >
                        <span
                          className={`size-8 shrink-0 rounded-xl text-sm font-bold flex items-center justify-center ${
                            selected
                              ? "bg-blue-600 text-white"
                              : "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                          }`}
                        >
                          {displayLetter}
                        </span>
                        <span className="text-sm sm:text-base">{opt.text}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Benar / Salah */}
              {activeQuestion.tipe === "BENAR_SALAH" && (
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { key: "BENAR", label: "Benar" },
                    { key: "SALAH", label: "Salah" },
                  ].map((opt) => {
                    const selected = (answers[activeQuestion.id] ?? "") === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [activeQuestion.id]: opt.key }))
                        }
                        className={`min-h-[56px] rounded-2xl border font-semibold text-base transition-all ${
                          selected
                            ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                            : "bg-slate-50 border-slate-200 text-slate-800 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-200"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Esai Singkat */}
              {activeQuestion.tipe === "ESAI" && (
                <div>
                  <label className="text-[13px] font-semibold text-slate-600 dark:text-slate-400 block mb-1.5">
                    Jawaban Esai Anda
                  </label>
                  <textarea
                    rows={5}
                    value={answers[activeQuestion.id] ?? ""}
                    onChange={(e) =>
                      setAnswers((prev) => ({ ...prev, [activeQuestion.id]: e.target.value }))
                    }
                    placeholder="Ketik jawaban esai Anda di sini..."
                    className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-3 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </div>
              )}
            </div>
          )}

          {submitError && (
            <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 p-3.5 text-[13px] text-rose-700 dark:text-rose-200 font-medium">
              {submitError}
            </div>
          )}
        </main>

        {/* Sticky Bottom Navigation Bar */}
        <footer className="fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800">
          <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-2.5">
            <Button
              type="button"
              variant="outline"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
              className="min-h-[44px] rounded-xl px-3 sm:px-4"
            >
              <ChevronLeft className="size-4 mr-1" /> Sebelumnya
            </Button>

            {isLastQuestion ? (
              <Button
                type="button"
                onClick={() => setConfirmSubmitOpen(true)}
                className="min-h-[44px] rounded-xl px-5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
              >
                <Send className="size-4 mr-1.5" /> Kumpulkan Jawaban
              </Button>
            ) : (
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setConfirmSubmitOpen(true)}
                  className="min-h-[44px] rounded-xl px-3 text-[13px] hidden sm:inline-flex"
                >
                  Selesai
                </Button>
                <Button
                  type="button"
                  onClick={() =>
                    setCurrentIndex((prev) => Math.min(orderedQuestions.length - 1, prev + 1))
                  }
                  className="min-h-[44px] rounded-xl px-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                >
                  Berikutnya <ChevronRight className="size-4 ml-1" />
                </Button>
              </div>
            )}
          </div>
        </footer>

        {/* Modal Konfirmasi Pengumpulan */}
        {confirmSubmitOpen && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="max-w-md w-full rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-xl">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Kumpulkan Jawaban Ujian?
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Anda telah menjawab{" "}
                <strong className="num text-slate-900 dark:text-white">
                  {answeredCount} dari {orderedQuestions.length}
                </strong>{" "}
                soal. Setelah dikumpulkan, jawaban tidak dapat diubah lagi.
              </p>
              {answeredCount < orderedQuestions.length && (
                <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-3 text-[13px] text-amber-800 dark:text-amber-200">
                  Masih ada <span className="num font-semibold">{orderedQuestions.length - answeredCount}</span> soal yang belum diisi.
                </div>
              )}
              <div className="flex justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setConfirmSubmitOpen(false)}
                  className="min-h-[44px] rounded-xl"
                >
                  Periksa Lagi
                </Button>
                <Button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => submitExam(answers, tabSwitchCount)}
                  className="min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                >
                  {isSubmitting ? "Mengirim..." : "Ya, Kumpulkan Sekarang"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ===================== STAGE 3: SUBMITTED =====================
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50/30 to-sky-50 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 text-center space-y-5 shadow-lg">
        <div className="size-16 rounded-2xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="size-9" />
        </div>

        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Jawaban Ujian Diterima!
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Terima kasih, <strong>{session?.student_name}</strong>. Pekerjaan Anda untuk{" "}
            <strong>{session?.exam.judul}</strong> telah tercatat.
          </p>
        </div>

        {submittedResult?.has_essay ? (
          <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-4 text-[13px] sm:text-sm text-amber-900 dark:text-amber-200">
            Ujian ini memiliki soal <strong>Esai</strong>. Nilai akhir akan diumumkan setelah guru memeriksa jawaban esai Anda.
          </div>
        ) : submittedResult?.tampilkan_skor && submittedResult.skor_akhir !== null ? (
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-5 space-y-2">
            <span className="text-[13px] font-semibold uppercase tracking-[0.04em] text-slate-600 dark:text-slate-400 flex items-center justify-center gap-1">
              <Award className="size-4 text-blue-600" /> Skor Akhir Anda
            </span>
            <p className="num text-4xl font-bold text-slate-900 dark:text-white">
              {submittedResult.skor_akhir}
            </p>
            <p className="text-[13px] text-slate-600 dark:text-slate-400">
              Benar{" "}
              <strong className="num text-slate-800 dark:text-slate-200">
                {submittedResult.jumlah_benar}/{submittedResult.jumlah_soal}
              </strong>{" "}
              soal • KKM <span className="num font-semibold">{submittedResult.kkm}</span>
            </p>
          </div>
        ) : (
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 text-[13px] text-slate-600 dark:text-slate-300">
            Hasil nilai Anda telah tersimpan aman dan dapat dilihat oleh guru.
          </div>
        )}

        <Link
          href="/"
          className="inline-flex items-center justify-center w-full rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold min-h-[44px] hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          Selesai & Kembali ke Beranda
        </Link>
      </div>
    </div>
  );
}
