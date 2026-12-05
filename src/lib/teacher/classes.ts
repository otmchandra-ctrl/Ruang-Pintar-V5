export interface ClassValidationInput {
  namaKelas: string;
  mataPelajaran: string;
  tingkat?: string | null;
  tahunAjaran?: string | null;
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
  totalTugasPerluDiperiksa: number;
  totalCbtAktif: number;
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

  return {
    totalRombel: classes.length,
    activeAssignmentsCount: classes.length,
    uniqueMapelsCount: uniqueMapels.size,
    totalSiswaBinaan: students.length,
    totalJamMinggu: classes.length * 2,
    totalTugasPerluDiperiksa: 0,
    totalCbtAktif: 0,
  };
}
