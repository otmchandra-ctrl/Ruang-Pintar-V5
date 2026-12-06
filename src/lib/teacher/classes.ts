export interface ClassValidationInput {
  namaKelas: string;
  mataPelajaran: string;
  tingkat?: string | null;
  tahunAjaran?: string | null;
  jpPerMinggu?: number | null;
  menitPerJp?: number | null;
}

export interface StudentValidationInput {
  namaLengkap: string;
  nisn?: string | null;
  jenisKelamin?: string | null;
}

export interface ClassSummaryRow {
  id: string;
  nama_kelas: string;
  mata_pelajaran: string;
  tingkat?: string | null;
  tahun_ajaran?: string | null;
  jp_per_minggu?: number | null;
  menit_per_jp?: number | null;
  join_code?: string | null;
  created_at?: string;
}

export interface StudentSummaryRow {
  id: string;
  class_id: string;
  nama_lengkap?: string;
  nisn?: string | null;
  jenis_kelamin?: "L" | "P" | null;
  created_at?: string;
}

export interface TeacherDashboardMetrics {
  totalRombel: number;
  activeAssignmentsCount: number;
  uniqueMapelsCount: number;
  totalSiswaBinaan: number;
  totalJamMinggu: number;
  totalMenitMinggu: number;
  totalTugasPerluDiperiksa: number;
  totalCbtAktif: number;
}

/**
 * Returns typical default minutes per JP based on school jenjang.
 */
export function getDefaultMinutesPerJp(jenjang: string | null | undefined): number {
  switch (jenjang) {
    case "SD":
      return 35;
    case "SMP":
      return 40;
    case "SMA":
    case "SMK":
    default:
      return 45;
  }
}

export function validateClassInput(input: ClassValidationInput): {
  valid: boolean;
  error: string | null;
} {
  if (input.namaKelas.trim().length < 2) {
    return { valid: false, error: "Nama kelas minimal 2 karakter (misal: X IPA 1)." };
  }

  if (input.mataPelajaran.trim().length < 2) {
    return { valid: false, error: "Nama mata pelajaran minimal 2 karakter." };
  }

  if (input.jpPerMinggu !== undefined && input.jpPerMinggu !== null) {
    if (!Number.isInteger(input.jpPerMinggu) || input.jpPerMinggu < 1 || input.jpPerMinggu > 40) {
      return { valid: false, error: "Beban JP per minggu harus antara 1 sampai 40 JP." };
    }
  }

  if (input.menitPerJp !== undefined && input.menitPerJp !== null) {
    if (!Number.isInteger(input.menitPerJp) || input.menitPerJp < 15 || input.menitPerJp > 120) {
      return { valid: false, error: "Durasi per JP harus antara 15 sampai 120 menit." };
    }
  }

  return { valid: true, error: null };
}

export function validateStudentInput(input: StudentValidationInput): {
  valid: boolean;
  error: string | null;
} {
  if (input.namaLengkap.trim().length < 2) {
    return { valid: false, error: "Nama siswa minimal 2 karakter." };
  }

  if (
    input.jenisKelamin &&
    input.jenisKelamin !== "L" &&
    input.jenisKelamin !== "P"
  ) {
    return { valid: false, error: "Jenis kelamin hanya boleh L atau P." };
  }

  return { valid: true, error: null };
}

/**
 * Computes real Teacher Command Center KPI metrics from teacher classes and students.
 */
export function computeTeacherDashboardMetrics(
  classes: ClassSummaryRow[],
  students: Pick<StudentSummaryRow, "id" | "class_id">[]
): TeacherDashboardMetrics {
  const uniqueMapels = new Set(
    classes
      .map((item) => item.mata_pelajaran.trim().toLowerCase())
      .filter((name) => name.length > 0)
  );

  const totalJamMinggu = classes.reduce((sum, item) => sum + (item.jp_per_minggu ?? 2), 0);
  const totalMenitMinggu = classes.reduce(
    (sum, item) => sum + (item.jp_per_minggu ?? 2) * (item.menit_per_jp ?? 45),
    0
  );

  return {
    totalRombel: classes.length,
    activeAssignmentsCount: classes.length,
    uniqueMapelsCount: uniqueMapels.size,
    totalSiswaBinaan: students.length,
    totalJamMinggu,
    totalMenitMinggu,
    totalTugasPerluDiperiksa: 0,
    totalCbtAktif: 0,
  };
}

const JOIN_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/**
 * Generates a short human-readable student join code prefixed by the class name.
 */
export function generateClassJoinCode(namaKelas: string): string {
  const prefix = namaKelas
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6) || "KELAS";
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    const idx = Math.floor(Math.random() * JOIN_CODE_CHARS.length);
    suffix += JOIN_CODE_CHARS[idx] ?? "X";
  }
  return `${prefix}-${suffix}`;
}

/**
 * Counts male, female, and total enrolled students in a class.
 */
export function countStudentGenderRatio(
  students: Array<{ jenis_kelamin?: "L" | "P" | null }>
): { male: number; female: number; total: number } {
  let male = 0;
  let female = 0;
  for (const s of students) {
    if (s.jenis_kelamin === "L") male++;
    else if (s.jenis_kelamin === "P") female++;
  }
  return { male, female, total: students.length };
}
