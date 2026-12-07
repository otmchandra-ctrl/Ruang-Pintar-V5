import type { AssessmentCategory } from "./grades.ts";

export type AssignmentKind = "TUGAS" | "PR" | "PROYEK" | "PRAKTIK";
export type AssignmentStatus = "DRAFT" | "AKTIF" | "SELESAI";
export type SubmissionStatus = "BELUM" | "DIKUMPULKAN" | "TERLAMBAT" | "REVISI";

export interface AssignmentKindOption {
  value: AssignmentKind;
  label: string;
  badgeClass: string;
}

export const ASSIGNMENT_KIND_OPTIONS: AssignmentKindOption[] = [
  {
    value: "TUGAS",
    label: "Tugas Kelas",
    badgeClass:
      "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800",
  },
  {
    value: "PR",
    label: "Pekerjaan Rumah (PR)",
    badgeClass:
      "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800",
  },
  {
    value: "PROYEK",
    label: "Proyek / Portofolio",
    badgeClass:
      "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800",
  },
  {
    value: "PRAKTIK",
    label: "Praktik / Unjuk Kerja",
    badgeClass:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
  },
];

export interface SubmissionStatusOption {
  value: SubmissionStatus;
  label: string;
  shortLabel: string;
  activeClass: string;
}

export const SUBMISSION_STATUS_OPTIONS: SubmissionStatusOption[] = [
  {
    value: "DIKUMPULKAN",
    label: "Kumpul",
    shortLabel: "Kumpul",
    activeClass: "bg-emerald-600 text-white border-emerald-600 shadow-xs",
  },
  {
    value: "TERLAMBAT",
    label: "Terlambat",
    shortLabel: "Telat",
    activeClass: "bg-amber-500 text-white border-amber-500 shadow-xs",
  },
  {
    value: "REVISI",
    label: "Revisi",
    shortLabel: "Revisi",
    activeClass: "bg-sky-600 text-white border-sky-600 shadow-xs",
  },
  {
    value: "BELUM",
    label: "Belum",
    shortLabel: "Belum",
    activeClass: "bg-rose-600 text-white border-rose-600 shadow-xs",
  },
];

export interface AssignmentRow {
  id: string;
  class_id: string;
  linked_assessment_id?: string | null;
  judul: string;
  jenis: AssignmentKind;
  deskripsi?: string | null;
  tautan_url?: string | null;
  tanggal_tenggat: string;
  jam_tenggat: string;
  status: AssignmentStatus;
  created_at?: string;
}

export interface AssignmentSubmissionRow {
  id: string;
  assignment_id: string;
  class_id: string;
  student_id: string;
  status: SubmissionStatus;
  nilai: number | null;
  catatan?: string | null;
  dikumpulkan_at?: string | null;
  created_at?: string;
}

export interface AssignmentValidationInput {
  classId: string;
  judul: string;
  jenis: AssignmentKind;
  tanggalTenggat: string;
  jamTenggat: string;
  tautanUrl?: string | null;
  status: AssignmentStatus;
}

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const HHMM_REGEX = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
const VALID_KINDS = new Set<AssignmentKind>(["TUGAS", "PR", "PROYEK", "PRAKTIK"]);
const VALID_STATUSES = new Set<AssignmentStatus>(["DRAFT", "AKTIF", "SELESAI"]);

/**
 * Validates assignment metadata, 24-hour deadline time, and optional external http(s) URL.
 */
export function validateAssignmentInput(input: AssignmentValidationInput): {
  valid: boolean;
  error: string | null;
} {
  if (!input.classId.trim()) {
    return { valid: false, error: "Pilih kelas untuk tugas ini terlebih dahulu." };
  }

  if (input.judul.trim().length < 2) {
    return { valid: false, error: "Judul tugas minimal 2 karakter." };
  }

  if (!VALID_KINDS.has(input.jenis)) {
    return { valid: false, error: "Jenis tugas tidak valid." };
  }

  if (!DATE_REGEX.test(input.tanggalTenggat)) {
    return { valid: false, error: "Tanggal tenggat wajib diisi dengan format YYYY-MM-DD." };
  }

  if (!HHMM_REGEX.test(input.jamTenggat)) {
    return { valid: false, error: "Jam tenggat wajib menggunakan format 24 jam (HH:MM)." };
  }

  if (!VALID_STATUSES.has(input.status)) {
    return { valid: false, error: "Status tugas tidak valid." };
  }

  const trimmedUrl = input.tautanUrl?.trim() || "";
  if (trimmedUrl.length > 0) {
    try {
      const parsed = new URL(trimmedUrl);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        return {
          valid: false,
          error: "Tautan tugas wajib diawali dengan https:// atau http://.",
        };
      }
    } catch {
      return {
        valid: false,
        error: "Format tautan URL tidak valid (contoh: https://drive.google.com/...).",
      };
    }
  }

  return { valid: true, error: null };
}

/**
 * Maps assignment type to the corresponding gradebook assessment category.
 */
export function mapAssignmentKindToAssessmentCategory(
  jenis: AssignmentKind
): AssessmentCategory {
  if (jenis === "PROYEK" || jenis === "PRAKTIK") return "PROYEK";
  return "TUGAS";
}

export interface AssignmentProgressSummary {
  totalStudents: number;
  submittedCount: number;
  lateCount: number;
  revisionCount: number;
  missingCount: number;
  gradedCount: number;
  averageScore: number | null;
  submissionRate: number | null;
  pendingCheckCount: number;
}

/**
 * Computes submission progress, honest completion rate, and pending checks for one assignment.
 */
export function computeAssignmentProgress(
  assignmentId: string,
  classStudents: Array<{ id: string }>,
  submissions: Array<
    Pick<AssignmentSubmissionRow, "assignment_id" | "student_id" | "status" | "nilai">
  >
): AssignmentProgressSummary {
  const subByStudent = new Map<
    string,
    Pick<AssignmentSubmissionRow, "assignment_id" | "student_id" | "status" | "nilai">
  >();
  for (const sub of submissions) {
    if (sub.assignment_id === assignmentId) {
      subByStudent.set(sub.student_id, sub);
    }
  }

  let submittedCount = 0;
  let lateCount = 0;
  let revisionCount = 0;
  let missingCount = 0;
  let gradedCount = 0;
  let scoreSum = 0;
  let pendingCheckCount = 0;

  for (const st of classStudents) {
    const sub = subByStudent.get(st.id);
    const status: SubmissionStatus = sub?.status ?? "BELUM";

    if (status === "DIKUMPULKAN") submittedCount++;
    else if (status === "TERLAMBAT") lateCount++;
    else if (status === "REVISI") revisionCount++;
    else missingCount++;

    const hasScore = sub?.nilai !== null && sub?.nilai !== undefined;
    if (hasScore) {
      gradedCount++;
      scoreSum += Number(sub!.nilai);
    }

    if (status === "BELUM" || status === "REVISI" || !hasScore) {
      pendingCheckCount++;
    }
  }

  const totalStudents = classStudents.length;
  const completedCount = submittedCount + lateCount;

  return {
    totalStudents,
    submittedCount,
    lateCount,
    revisionCount,
    missingCount,
    gradedCount,
    averageScore: gradedCount > 0 ? Math.round((scoreSum / gradedCount) * 10) / 10 : null,
    submissionRate:
      totalStudents > 0 ? Math.round((completedCount / totalStudents) * 100) : null,
    pendingCheckCount,
  };
}

/**
 * Counts active assignments without a linked gradebook assessment that still need review/grading.
 * (Linked assignments are already tracked in gradebook pending counts to avoid double counting.)
 */
export function countPendingUnlinkedAssignments(
  assignments: Array<
    Pick<AssignmentRow, "id" | "class_id" | "linked_assessment_id" | "status">
  >,
  students: Array<{ id: string; class_id: string }>,
  submissions: Array<
    Pick<AssignmentSubmissionRow, "assignment_id" | "student_id" | "status" | "nilai">
  >
): number {
  let count = 0;
  for (const item of assignments) {
    if (item.status !== "AKTIF" || item.linked_assessment_id) continue;
    const classStudents = students.filter((s) => s.class_id === item.class_id);
    if (classStudents.length === 0) continue;

    const progress = computeAssignmentProgress(item.id, classStudents, submissions);
    if (progress.pendingCheckCount > 0) {
      count++;
    }
  }
  return count;
}

/**
 * Builds a clean Indonesian WhatsApp reminder/recap message for an assignment.
 */
export function buildAssignmentWhatsAppRecap(input: {
  className: string;
  subjectName: string;
  assignment: Pick<
    AssignmentRow,
    "id" | "judul" | "jenis" | "tanggal_tenggat" | "jam_tenggat" | "tautan_url"
  >;
  students: Array<{ id: string; nama_lengkap?: string }>;
  submissions: Array<
    Pick<AssignmentSubmissionRow, "assignment_id" | "student_id" | "status" | "nilai">
  >;
}): string {
  const progress = computeAssignmentProgress(
    input.assignment.id,
    input.students,
    input.submissions
  );

  const subByStudent = new Map<string, SubmissionStatus>();
  for (const sub of input.submissions) {
    if (sub.assignment_id === input.assignment.id) {
      subByStudent.set(sub.student_id, sub.status);
    }
  }

  const missingNames: string[] = [];
  const revisionNames: string[] = [];

  for (const st of input.students) {
    const status = subByStudent.get(st.id) ?? "BELUM";
    if (status === "BELUM") missingNames.push(st.nama_lengkap || "Siswa");
    else if (status === "REVISI") revisionNames.push(st.nama_lengkap || "Siswa");
  }

  const lines: string[] = [
    `*Info & Rekap Tugas Sekolah*`,
    `Kelas: *${input.className}* (${input.subjectName})`,
    `Tugas: *${input.assignment.judul}*`,
    `Tenggat: ${input.assignment.tanggal_tenggat} • ${input.assignment.jam_tenggat} WIB`,
    `Progres: Sudah kumpul ${progress.submittedCount + progress.lateCount} dari ${
      progress.totalStudents
    } siswa`,
  ];

  if (input.assignment.tautan_url?.trim()) {
    lines.push(`Panduan/Tautan: ${input.assignment.tautan_url.trim()}`);
  }

  if (missingNames.length > 0) {
    lines.push(`• Belum mengumpulkan (${missingNames.length}): ${missingNames.join(", ")}`);
  }

  if (revisionNames.length > 0) {
    lines.push(`• Perlu revisi (${revisionNames.length}): ${revisionNames.join(", ")}`);
  }

  if (missingNames.length === 0 && revisionNames.length === 0 && progress.totalStudents > 0) {
    lines.push(`Semua siswa sudah mengumpulkan tugas ini. Terima kasih!`);
  }

  return lines.join("\n");
}

export interface ClassAssignmentRecapItem {
  classId: string;
  namaKelas: string;
  mataPelajaran: string;
  totalAssignments: number;
  activeAssignments: number;
  completedAssignments: number;
  averageSubmissionRate: number | null;
}

/**
 * Summarizes assignment counts and average submission rate per class cleanly.
 */
export function buildAssignmentsPerClassSummary(
  classes: Array<{ id: string; nama_kelas: string; mata_pelajaran: string }>,
  assignments: Array<Pick<AssignmentRow, "id" | "class_id" | "status">>,
  students: Array<{ id: string; class_id: string }>,
  submissions: Array<
    Pick<AssignmentSubmissionRow, "assignment_id" | "student_id" | "status" | "nilai">
  >
): ClassAssignmentRecapItem[] {
  return classes.map((cls) => {
    const classAssignments = assignments.filter((a) => a.class_id === cls.id);
    const classStudents = students.filter((s) => s.class_id === cls.id);
    const activeAssignments = classAssignments.filter((a) => a.status === "AKTIF").length;
    const completedAssignments = classAssignments.filter((a) => a.status === "SELESAI").length;

    const rates: number[] = [];
    for (const item of classAssignments) {
      if (item.status === "DRAFT") continue;
      const progress = computeAssignmentProgress(item.id, classStudents, submissions);
      if (progress.submissionRate !== null) {
        rates.push(progress.submissionRate);
      }
    }

    const averageSubmissionRate =
      rates.length > 0
        ? Math.round(rates.reduce((sum, r) => sum + r, 0) / rates.length)
        : null;

    return {
      classId: cls.id,
      namaKelas: cls.nama_kelas,
      mataPelajaran: cls.mata_pelajaran,
      totalAssignments: classAssignments.length,
      activeAssignments,
      completedAssignments,
      averageSubmissionRate,
    };
  });
}
