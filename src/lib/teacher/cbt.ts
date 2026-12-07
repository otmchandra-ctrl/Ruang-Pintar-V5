import { escapeCsvCell } from "./csv.ts";

export type CbtQuestionType = "PG" | "BENAR_SALAH" | "ESAI";
export type CbtDifficulty = "MUDAH" | "SEDANG" | "SULIT";
export type CbtExamStatus = "DRAFT" | "AKTIF" | "SELESAI";
export type CbtAttemptStatus = "BERLANGSUNG" | "SELESAI" | "PERLU_KOREKSI";

export interface CbtOptionItem {
  key: string;
  text: string;
}

export const CBT_QUESTION_TYPE_OPTIONS: Array<{
  value: CbtQuestionType;
  label: string;
  shortLabel: string;
  badgeClass: string;
}> = [
  {
    value: "PG",
    label: "Pilihan Ganda",
    shortLabel: "PG",
    badgeClass:
      "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800",
  },
  {
    value: "BENAR_SALAH",
    label: "Benar / Salah",
    shortLabel: "B/S",
    badgeClass:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
  },
  {
    value: "ESAI",
    label: "Esai Singkat",
    shortLabel: "Esai",
    badgeClass:
      "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800",
  },
];

export const CBT_DIFFICULTY_OPTIONS: Array<{
  value: CbtDifficulty;
  label: string;
  badgeClass: string;
}> = [
  {
    value: "MUDAH",
    label: "Mudah",
    badgeClass:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
  },
  {
    value: "SEDANG",
    label: "Sedang",
    badgeClass:
      "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
  },
  {
    value: "SULIT",
    label: "Sulit",
    badgeClass:
      "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800",
  },
];

export interface CbtQuestionBankRow {
  id: string;
  class_id?: string | null;
  mata_pelajaran: string;
  topik?: string | null;
  tipe: CbtQuestionType;
  tingkat_kesulitan: CbtDifficulty;
  pertanyaan: string;
  opsi_json: CbtOptionItem[];
  kunci_jawaban?: string | null;
  poin: number;
  pembahasan?: string | null;
  created_at?: string;
}

export interface CbtExamRow {
  id: string;
  class_id: string;
  linked_assessment_id?: string | null;
  kode_ujian: string;
  token_akses: string;
  judul: string;
  deskripsi?: string | null;
  durasi_menit: number;
  tanggal_mulai: string;
  jam_mulai: string;
  tanggal_selesai: string;
  jam_selesai: string;
  acak_soal: boolean;
  acak_opsi: boolean;
  tampilkan_skor: boolean;
  kkm: number;
  status: CbtExamStatus;
  created_at?: string;
}

export interface CbtExamQuestionRow {
  id: string;
  exam_id: string;
  question_id?: string | null;
  urutan: number;
  tipe: CbtQuestionType;
  pertanyaan: string;
  opsi_json: CbtOptionItem[];
  kunci_jawaban?: string | null;
  poin: number;
}

export interface CbtAttemptRow {
  id: string;
  exam_id: string;
  class_id: string;
  student_id: string;
  status: CbtAttemptStatus;
  jawaban_json: Record<string, string>;
  skor_esai_json: Record<string, number>;
  skor_otomatis: number;
  skor_akhir: number | null;
  jumlah_benar: number;
  jumlah_soal: number;
  tab_switch_count: number;
  durasi_detik: number;
  mulai_at: string;
  selesai_at?: string | null;
  catatan_guru?: string | null;
}

export interface CbtQuestionValidationInput {
  mataPelajaran: string;
  tipe: CbtQuestionType;
  tingkatKesulitan: CbtDifficulty;
  pertanyaan: string;
  opsi: CbtOptionItem[];
  kunciJawaban?: string | null;
  poin: number;
}

export interface CbtExamValidationInput {
  classId: string;
  judul: string;
  durasiMenit: number;
  tanggalMulai: string;
  jamMulai: string;
  tanggalSelesai: string;
  jamSelesai: string;
  tokenAkses: string;
  kkm: number;
  status: CbtExamStatus;
  questionIds: string[];
}

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const HHMM_REGEX = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
const CODE_CHARSET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const VALID_TYPES = new Set<CbtQuestionType>(["PG", "BENAR_SALAH", "ESAI"]);
const VALID_DIFFICULTIES = new Set<CbtDifficulty>(["MUDAH", "SEDANG", "SULIT"]);
const VALID_EXAM_STATUSES = new Set<CbtExamStatus>(["DRAFT", "AKTIF", "SELESAI"]);

function randomCodeString(length: number): string {
  let out = "";
  for (let i = 0; i < length; i += 1) {
    const idx = Math.floor(Math.random() * CODE_CHARSET.length);
    out += CODE_CHARSET[idx];
  }
  return out;
}

/**
 * Generates an unambiguous uppercase CBT exam URL code such as `CBT-7X9K2M`.
 */
export function generateCbtExamCode(): string {
  return `CBT-${randomCodeString(6)}`;
}

/**
 * Generates a 6-character uppercase access token for students entering an exam room.
 */
export function generateCbtAccessToken(): string {
  return randomCodeString(6);
}

/**
 * Normalizes question options based on question type.
 */
export function normalizeCbtQuestionOptions(
  tipe: CbtQuestionType,
  opsi: CbtOptionItem[]
): CbtOptionItem[] {
  if (tipe === "BENAR_SALAH") {
    return [
      { key: "BENAR", text: "Benar" },
      { key: "SALAH", text: "Salah" },
    ];
  }
  if (tipe === "ESAI") {
    return [];
  }
  return opsi
    .map((item, idx) => ({
      key: (item.key || String.fromCharCode(65 + idx)).trim().toUpperCase(),
      text: item.text.trim(),
    }))
    .slice(0, 5);
}

/**
 * Validates question bank payload across PG, Benar/Salah, and Esai types.
 */
export function validateCbtQuestionInput(input: CbtQuestionValidationInput): {
  valid: boolean;
  error: string | null;
} {
  if (input.mataPelajaran.trim().length < 2) {
    return { valid: false, error: "Nama mata pelajaran minimal 2 karakter." };
  }
  if (!VALID_TYPES.has(input.tipe)) {
    return { valid: false, error: "Tipe soal tidak valid." };
  }
  if (!VALID_DIFFICULTIES.has(input.tingkatKesulitan)) {
    return { valid: false, error: "Tingkat kesulitan soal tidak valid." };
  }
  if (input.pertanyaan.trim().length < 3) {
    return { valid: false, error: "Teks pertanyaan minimal 3 karakter." };
  }
  if (!Number.isInteger(input.poin) || input.poin < 1 || input.poin > 100) {
    return { valid: false, error: "Bobot poin soal harus antara 1 sampai 100." };
  }

  if (input.tipe === "PG") {
    const normalized = normalizeCbtQuestionOptions("PG", input.opsi);
    if (normalized.length < 4 || normalized.length > 5) {
      return { valid: false, error: "Soal Pilihan Ganda wajib memiliki 4 atau 5 pilihan." };
    }
    if (normalized.some((item) => item.text.length === 0)) {
      return { valid: false, error: "Seluruh pilihan jawaban A–D/E wajib diisi." };
    }
    const key = (input.kunciJawaban ?? "").trim().toUpperCase();
    if (!normalized.some((item) => item.key === key)) {
      return { valid: false, error: "Pilih kunci jawaban PG yang sesuai dengan pilihan." };
    }
  }

  if (input.tipe === "BENAR_SALAH") {
    const key = (input.kunciJawaban ?? "").trim().toUpperCase();
    if (key !== "BENAR" && key !== "SALAH") {
      return { valid: false, error: "Kunci jawaban Benar/Salah wajib dipilih." };
    }
  }

  return { valid: true, error: null };
}

/**
 * Validates CBT exam package settings, 24H WIB schedule window, and selected questions.
 */
export function validateCbtExamInput(input: CbtExamValidationInput): {
  valid: boolean;
  error: string | null;
} {
  if (!input.classId.trim()) {
    return { valid: false, error: "Pilih kelas peserta ujian terlebih dahulu." };
  }
  if (input.judul.trim().length < 2) {
    return { valid: false, error: "Judul paket ujian minimal 2 karakter." };
  }
  if (!Number.isInteger(input.durasiMenit) || input.durasiMenit < 5 || input.durasiMenit > 300) {
    return { valid: false, error: "Durasi pengerjaan harus antara 5 sampai 300 menit." };
  }
  if (!DATE_REGEX.test(input.tanggalMulai) || !DATE_REGEX.test(input.tanggalSelesai)) {
    return { valid: false, error: "Tanggal mulai dan selesai wajib diisi (YYYY-MM-DD)." };
  }
  if (!HHMM_REGEX.test(input.jamMulai) || !HHMM_REGEX.test(input.jamSelesai)) {
    return { valid: false, error: "Jam mulai dan selesai wajib format 24 jam WIB (HH:MM)." };
  }

  const startKey = `${input.tanggalMulai} ${input.jamMulai}`;
  const endKey = `${input.tanggalSelesai} ${input.jamSelesai}`;
  if (endKey <= startKey) {
    return {
      valid: false,
      error: "Waktu selesai ujian harus lebih akhir dari waktu mulai.",
    };
  }

  const token = input.tokenAkses.trim().toUpperCase();
  if (!/^[A-Z0-9]{4,12}$/.test(token)) {
    return {
      valid: false,
      error: "Token akses wajib 4–12 karakter huruf/angka tanpa spasi.",
    };
  }

  if (!Number.isInteger(input.kkm) || input.kkm < 1 || input.kkm > 100) {
    return { valid: false, error: "KKM ujian harus bilangan bulat antara 1 sampai 100." };
  }
  if (!VALID_EXAM_STATUSES.has(input.status)) {
    return { valid: false, error: "Status ujian tidak valid." };
  }
  if (input.questionIds.length === 0) {
    return { valid: false, error: "Pilih minimal 1 soal dari Bank Soal untuk paket ini." };
  }

  return { valid: true, error: null };
}

function fnv1aSeed(seedText: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i += 1) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Deterministically shuffles an array using a string seed so student page refreshes preserve order.
 */
export function shuffleWithSeed<T>(items: T[], seedText: string): T[] {
  const copy = [...items];
  let state = fnv1aSeed(seedText) || 1;
  const nextRand = () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(nextRand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export interface ScoreableCbtQuestion {
  id: string;
  tipe: CbtQuestionType;
  kunci_jawaban?: string | null;
  poin: number;
}

export interface ComputedCbtScore {
  status: "SELESAI" | "PERLU_KOREKSI";
  hasEssay: boolean;
  allEssayGraded: boolean;
  correctCount: number;
  totalQuestions: number;
  totalPoin: number;
  earnedAutoPoin: number;
  earnedEssayPoin: number;
  skorOtomatis: number;
  skorAkhir: number | null;
}

/**
 * Computes automatic PG / Benar-Salah scores and optional manual essay grading on a 0–100 scale.
 */
export function computeCbtAttemptScore(
  questions: ScoreableCbtQuestion[],
  answers: Record<string, string>,
  essayScores?: Record<string, number>
): ComputedCbtScore {
  let totalPoin = 0;
  let earnedAutoPoin = 0;
  let earnedEssayPoin = 0;
  let correctCount = 0;
  let hasEssay = false;
  let allEssayGraded = true;

  for (const q of questions) {
    const qPoin = Math.max(1, Number(q.poin) || 10);
    totalPoin += qPoin;

    if (q.tipe === "ESAI") {
      hasEssay = true;
      const rawScore = essayScores?.[q.id];
      if (rawScore === undefined || rawScore === null || Number.isNaN(Number(rawScore))) {
        allEssayGraded = false;
      } else {
        const clamped = Math.min(qPoin, Math.max(0, Number(rawScore)));
        earnedEssayPoin += clamped;
      }
      continue;
    }

    const given = (answers[q.id] ?? "").trim().toUpperCase();
    const expected = (q.kunci_jawaban ?? "").trim().toUpperCase();
    if (given && expected && given === expected) {
      earnedAutoPoin += qPoin;
      correctCount += 1;
    }
  }

  const skorOtomatis =
    totalPoin > 0 ? Math.round((earnedAutoPoin / totalPoin) * 10000) / 100 : 0;

  if (hasEssay && !allEssayGraded) {
    return {
      status: "PERLU_KOREKSI",
      hasEssay,
      allEssayGraded: false,
      correctCount,
      totalQuestions: questions.length,
      totalPoin,
      earnedAutoPoin,
      earnedEssayPoin,
      skorOtomatis,
      skorAkhir: null,
    };
  }

  const totalEarned = earnedAutoPoin + earnedEssayPoin;
  const skorAkhir =
    totalPoin > 0 ? Math.round((totalEarned / totalPoin) * 10000) / 100 : 0;

  return {
    status: "SELESAI",
    hasEssay,
    allEssayGraded: true,
    correctCount,
    totalQuestions: questions.length,
    totalPoin,
    earnedAutoPoin,
    earnedEssayPoin,
    skorOtomatis,
    skorAkhir,
  };
}

/**
 * Formats remaining countdown seconds as MM:SS or HH:MM:SS.
 */
export function formatDurationMinutesSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

/**
 * Builds a clean Indonesian WhatsApp message with CBT link, token, and WIB schedule.
 */
export function buildCbtWhatsAppShare(params: {
  judul: string;
  namaKelas: string;
  mataPelajaran: string;
  durasiMenit: number;
  tanggalMulai: string;
  jamMulai: string;
  tanggalSelesai: string;
  jamSelesai: string;
  kodeUjian: string;
  tokenAkses: string;
  examUrl: string;
}): string {
  const sameDate = params.tanggalMulai === params.tanggalSelesai;
  const scheduleLine = sameDate
    ? `${params.tanggalMulai} (${params.jamMulai}–${params.jamSelesai} WIB)`
    : `${params.tanggalMulai} ${params.jamMulai} WIB s.d. ${params.tanggalSelesai} ${params.jamSelesai} WIB`;

  return [
    `*Info Ujian CBT — ${params.judul}*`,
    `Kelas: ${params.namaKelas} (${params.mataPelajaran})`,
    `Jadwal: ${scheduleLine}`,
    `Durasi: ${params.durasiMenit} menit`,
    "",
    `Tautan Ujian: ${params.examUrl}`,
    `Kode Ruang: ${params.kodeUjian}`,
    `Token: *${params.tokenAkses}*`,
    "",
    "Masuk menggunakan Nama Lengkap atau NISN yang terdaftar di kelas, lalu kerjakan dengan jujur.",
  ].join("\n");
}

/**
 * Exports CBT exam attempt results into a spreadsheet-safe UTF-8 CSV string.
 */
export function buildCbtResultsCsv(params: {
  examTitle: string;
  className: string;
  students: Array<{ id: string; nama_lengkap?: string; nisn?: string | null }>;
  attempts: CbtAttemptRow[];
}): string {
  const attemptMap = new Map(params.attempts.map((a) => [a.student_id, a]));
  const headers = [
    "No",
    "Kelas",
    "Paket Ujian",
    "Nama Siswa",
    "NISN",
    "Status",
    "Benar",
    "Total Soal",
    "Nilai Otomatis",
    "Nilai Akhir",
    "Pindah Tab",
    "Durasi (Menit)",
    "Waktu Selesai",
  ];

  const rows = params.students.map((student, idx) => {
    const attempt = attemptMap.get(student.id);
    const statusLabel = !attempt
      ? "Belum Mengerjakan"
      : attempt.status === "BERLANGSUNG"
        ? "Sedang Mengerjakan"
        : attempt.status === "PERLU_KOREKSI"
          ? "Perlu Koreksi Esai"
          : "Selesai";

    const durationMinutes = attempt ? Math.max(1, Math.round(attempt.durasi_detik / 60)) : "";

    return [
      idx + 1,
      params.className,
      params.examTitle,
      student.nama_lengkap ?? "-",
      student.nisn ?? "-",
      statusLabel,
      attempt ? attempt.jumlah_benar : "",
      attempt ? attempt.jumlah_soal : "",
      attempt ? attempt.skor_otomatis : "",
      attempt && attempt.skor_akhir !== null ? attempt.skor_akhir : "",
      attempt ? attempt.tab_switch_count : "",
      durationMinutes,
      attempt?.selesai_at ?? "",
    ]
      .map(escapeCsvCell)
      .join(",");
  });

  return "\uFEFF" + [headers.map(escapeCsvCell).join(","), ...rows].join("\n");
}
