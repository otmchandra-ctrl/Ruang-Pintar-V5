export type AssessmentCategory = "FORMATIF" | "SUMATIF" | "TUGAS" | "PROYEK";
export type AssessmentStatus = "DRAFT" | "AKTIF" | "SELESAI";

export interface AssessmentCategoryOption {
  value: AssessmentCategory;
  label: string;
  badgeClass: string;
}

export const ASSESSMENT_CATEGORY_OPTIONS: AssessmentCategoryOption[] = [
  {
    value: "FORMATIF",
    label: "Formatif",
    badgeClass:
      "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800",
  },
  {
    value: "SUMATIF",
    label: "Sumatif / Ulangan",
    badgeClass:
      "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800",
  },
  {
    value: "TUGAS",
    label: "Tugas Harian",
    badgeClass:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
  },
  {
    value: "PROYEK",
    label: "Proyek P5 / Praktik",
    badgeClass:
      "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800",
  },
];

export interface AssessmentRow {
  id: string;
  class_id: string;
  judul: string;
  kategori: AssessmentCategory;
  tanggal: string;
  bobot: number;
  kkm: number;
  status: AssessmentStatus;
  catatan?: string | null;
  created_at?: string;
}

export interface GradeEntryRow {
  id: string;
  assessment_id: string;
  class_id: string;
  student_id: string;
  nilai: number | null;
  catatan?: string | null;
  created_at?: string;
}

export interface AssessmentValidationInput {
  classId: string;
  judul: string;
  kategori: AssessmentCategory;
  tanggal: string;
  bobot: number;
  kkm: number;
  status: AssessmentStatus;
}

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const VALID_CATEGORIES = new Set<AssessmentCategory>(["FORMATIF", "SUMATIF", "TUGAS", "PROYEK"]);
const VALID_STATUSES = new Set<AssessmentStatus>(["DRAFT", "AKTIF", "SELESAI"]);

/**
 * Validates assessment metadata before saving to Supabase.
 */
export function validateAssessmentInput(input: AssessmentValidationInput): {
  valid: boolean;
  error: string | null;
} {
  if (!input.classId.trim()) {
    return { valid: false, error: "Pilih kelas terlebih dahulu." };
  }

  if (input.judul.trim().length < 2) {
    return { valid: false, error: "Judul penilaian minimal 2 karakter." };
  }

  if (!VALID_CATEGORIES.has(input.kategori)) {
    return { valid: false, error: "Kategori penilaian tidak valid." };
  }

  if (!DATE_REGEX.test(input.tanggal)) {
    return { valid: false, error: "Tanggal penilaian wajib diisi dengan format YYYY-MM-DD." };
  }

  if (!Number.isInteger(input.bobot) || input.bobot < 1 || input.bobot > 100) {
    return { valid: false, error: "Bobot penilaian harus bilangan bulat antara 1 sampai 100." };
  }

  if (!Number.isInteger(input.kkm) || input.kkm < 1 || input.kkm > 100) {
    return { valid: false, error: "KKM / kriteria ketuntasan harus antara 1 sampai 100." };
  }

  if (!VALID_STATUSES.has(input.status)) {
    return { valid: false, error: "Status penilaian tidak valid." };
  }

  return { valid: true, error: null };
}

/**
 * Parses and validates an individual student score input (0..100 or empty/null).
 */
export function parseScoreInput(raw: string | number | null | undefined): {
  valid: boolean;
  value: number | null;
  error: string | null;
} {
  if (raw === null || raw === undefined) {
    return { valid: true, value: null, error: null };
  }

  const trimmed = String(raw).trim().replace(",", ".");
  if (trimmed === "") {
    return { valid: true, value: null, error: null };
  }

  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) {
    return {
      valid: false,
      value: null,
      error: "Nilai harus angka antara 0 sampai 100.",
    };
  }

  return { valid: true, value: Math.round(parsed * 100) / 100, error: null };
}

/**
 * Returns Indonesian Kurikulum Merdeka qualitative predikat for a numerical score.
 */
export function getPredikatFromScore(score: number | null, kkm = 75): string {
  if (score === null) return "-";
  if (score >= 90) return "Sangat Baik";
  if (score >= kkm) return "Baik";
  if (score >= 60) return "Cukup";
  return "Perlu Bimbingan";
}

export interface StudentFinalGradeSummary {
  finalScore: number | null;
  gradedCount: number;
  totalAssessments: number;
  predikat: string;
  tuntas: boolean | null;
}

/**
 * Computes weighted average across graded assessments for a single student.
 * Returns null (never fake 0 or 100) when the student has no recorded scores yet.
 */
export function computeStudentFinalGrade(
  studentId: string,
  classAssessments: AssessmentRow[],
  gradeEntries: GradeEntryRow[]
): StudentFinalGradeSummary {
  const entryMap = new Map<string, number>();
  for (const entry of gradeEntries) {
    if (entry.student_id === studentId && entry.nilai !== null && entry.nilai !== undefined) {
      entryMap.set(entry.assessment_id, Number(entry.nilai));
    }
  }

  let weightedSum = 0;
  let totalWeight = 0;
  let kkmWeight = 0;
  let gradedCount = 0;

  for (const ass of classAssessments) {
    const score = entryMap.get(ass.id);
    if (score === undefined) continue;
    const weight = Math.max(1, ass.bobot || 1);
    weightedSum += score * weight;
    totalWeight += weight;
    kkmWeight += (ass.kkm || 75) * weight;
    gradedCount++;
  }

  if (gradedCount === 0 || totalWeight === 0) {
    return {
      finalScore: null,
      gradedCount: 0,
      totalAssessments: classAssessments.length,
      predikat: "-",
      tuntas: null,
    };
  }

  const finalScore = Math.round((weightedSum / totalWeight) * 10) / 10;
  const effectiveKkm = kkmWeight / totalWeight;

  return {
    finalScore,
    gradedCount,
    totalAssessments: classAssessments.length,
    predikat: getPredikatFromScore(finalScore, effectiveKkm),
    tuntas: finalScore >= effectiveKkm,
  };
}

export interface DashboardClassPerformance {
  id: string;
  name: string;
  score: number;
  subject?: string;
}

/**
 * Aggregates per-class average grades for Dashboard PerformanceBarChart & pending grading KPI.
 */
export function computeClassPerformanceSummary(
  classes: Array<{ id: string; nama_kelas: string; mata_pelajaran: string }>,
  assessments: AssessmentRow[],
  gradeEntries: GradeEntryRow[],
  students: Array<{ id: string; class_id: string }> = []
): {
  chartItems: DashboardClassPerformance[];
  overallAverageScore: number | null;
  perClassAverage: Map<string, number | null>;
  pendingGradingCount: number;
} {
  const perClassAverage = new Map<string, number | null>();
  const chartItems: DashboardClassPerformance[] = [];
  let globalScoreSum = 0;
  let globalCount = 0;

  for (const cls of classes) {
    const classEntries = gradeEntries.filter(
      (e) => e.class_id === cls.id && e.nilai !== null && e.nilai !== undefined
    );
    if (classEntries.length === 0) {
      perClassAverage.set(cls.id, null);
      continue;
    }

    const sum = classEntries.reduce((acc, e) => acc + Number(e.nilai), 0);
    const avg = Math.round((sum / classEntries.length) * 10) / 10;
    perClassAverage.set(cls.id, avg);
    chartItems.push({
      id: cls.id,
      name: cls.nama_kelas,
      score: avg,
      subject: cls.mata_pelajaran,
    });

    globalScoreSum += sum;
    globalCount += classEntries.length;
  }

  let pendingGradingCount = 0;
  for (const ass of assessments) {
    if (ass.status !== "AKTIF") continue;
    const enrolledStudents = students.filter((s) => s.class_id === ass.class_id);
    if (enrolledStudents.length === 0) continue;

    const gradedStudentIds = new Set(
      gradeEntries
        .filter((e) => e.assessment_id === ass.id && e.nilai !== null && e.nilai !== undefined)
        .map((e) => e.student_id)
    );
    const missing = enrolledStudents.some((s) => !gradedStudentIds.has(s.id));
    if (missing) pendingGradingCount++;
  }

  return {
    chartItems: chartItems.sort((a, b) => b.score - a.score),
    overallAverageScore:
      globalCount > 0 ? Math.round((globalScoreSum / globalCount) * 10) / 10 : null,
    perClassAverage,
    pendingGradingCount,
  };
}

function escapeCsvCell(raw: string | number | null | undefined): string {
  const str = raw === null || raw === undefined ? "" : String(raw);
  // Prevent CSV formula injection (=, +, -, @, tab, CR)
  const formulaSafe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(formulaSafe)) {
    return `"${formulaSafe.replace(/"/g, '""')}"`;
  }
  return formulaSafe;
}

/**
 * Generates an Excel-friendly UTF-8 BOM CSV ledger for a class's assessments and final grades.
 */
export function buildLegerCsv(
  classItem: { nama_kelas: string; mata_pelajaran: string },
  students: Array<{ id: string; nama_lengkap?: string; nisn?: string | null }>,
  classAssessments: AssessmentRow[],
  gradeEntries: GradeEntryRow[]
): string {
  const header = [
    "No",
    "Nama Siswa",
    "NISN",
    ...classAssessments.map((a) => `${a.judul} (${a.kategori})`),
    "Nilai Akhir",
    "Predikat",
    "Status KKM",
  ];

  const rows = [header.map(escapeCsvCell).join(",")];

  students.forEach((student, index) => {
    const summary = computeStudentFinalGrade(student.id, classAssessments, gradeEntries);
    const scoreCells = classAssessments.map((ass) => {
      const match = gradeEntries.find(
        (g) => g.assessment_id === ass.id && g.student_id === student.id
      );
      return match && match.nilai !== null && match.nilai !== undefined
        ? Number(match.nilai)
        : "-";
    });

    const tuntasLabel =
      summary.tuntas === null ? "-" : summary.tuntas ? "Tuntas" : "Belum Tuntas";

    rows.push(
      [
        index + 1,
        student.nama_lengkap || `Siswa ${index + 1}`,
        student.nisn || "-",
        ...scoreCells,
        summary.finalScore ?? "-",
        summary.predikat,
        tuntasLabel,
      ]
        .map(escapeCsvCell)
        .join(",")
    );
  });

  // Include class metadata footer row for clarity when exported
  rows.push("");
  rows.push(
    ["Kelas", classItem.nama_kelas, "Mata Pelajaran", classItem.mata_pelajaran]
      .map(escapeCsvCell)
      .join(",")
  );

  return `\uFEFF${rows.join("\n")}`;
}
