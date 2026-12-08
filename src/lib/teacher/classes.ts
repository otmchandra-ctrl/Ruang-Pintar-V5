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

export interface ParsedBulkStudentRow {
  namaLengkap: string;
  nisn: string | null;
  jenisKelamin: "L" | "P" | null;
}

export interface BulkStudentsParseResult {
  validRows: ParsedBulkStudentRow[];
  invalidLines: Array<{ lineNumber: number; raw: string; reason: string }>;
  duplicateLines: Array<{ lineNumber: number; raw: string; reason: string }>;
}

function normalizeGenderToken(token: string): "L" | "P" | null | "UNKNOWN" {
  const clean = token.trim().toUpperCase().replace(/[^A-Z]/g, "");
  if (!clean) return null;
  if (clean === "L" || clean === "LK" || clean === "LAKILAKI" || clean === "PUTRA" || clean === "M") {
    return "L";
  }
  if (clean === "P" || clean === "PR" || clean === "PEREMPUAN" || clean === "PUTRI" || clean === "F") {
    return "P";
  }
  return "UNKNOWN";
}

function isHeaderRow(cells: string[]): boolean {
  const joined = cells.join(" ").toLowerCase();
  return (
    /\bnama\b/.test(joined) &&
    (joined.includes("nisn") ||
      joined.includes("kelamin") ||
      joined.includes("l/p") ||
      joined.includes("no") ||
      cells.length <= 2)
  );
}

/**
 * Parses multiline Excel/Google Sheets (tab) or CSV/semicolon student rosters cleanly.
 * Automatically skips table headers and optional leading row numbers (`1`, `2`, ...).
 */
export function parseBulkStudentsInput(
  rawText: string,
  existingStudents: Array<{ nama_lengkap?: string | null; nisn?: string | null }> = []
): BulkStudentsParseResult {
  const validRows: ParsedBulkStudentRow[] = [];
  const invalidLines: Array<{ lineNumber: number; raw: string; reason: string }> = [];
  const duplicateLines: Array<{ lineNumber: number; raw: string; reason: string }> = [];

  const seenNames = new Set<string>(
    existingStudents
      .map((s) => (s.nama_lengkap || "").trim().toLowerCase())
      .filter((name) => name.length > 0)
  );
  const seenNisns = new Set<string>(
    existingStudents
      .map((s) => (s.nisn || "").trim())
      .filter((nisn) => nisn.length > 0)
  );

  const lines = rawText.split(/\r?\n/);

  lines.forEach((rawLine, idx) => {
    const lineNumber = idx + 1;
    const trimmed = rawLine.trim();
    if (!trimmed) return;

    const delimiter = trimmed.includes("\t")
      ? "\t"
      : trimmed.includes(";")
        ? ";"
        : trimmed.includes(",")
          ? ","
          : null;

    let cells = (delimiter ? trimmed.split(delimiter) : [trimmed])
      .map((cell) => cell.trim().replace(/^["']|["']$/g, ""))
      .filter((cell, cellIdx, arr) => !(cellIdx === arr.length - 1 && cell === ""));

    if (cells.length === 0) return;

    // Skip spreadsheet header row before any parsed data rows
    if (validRows.length === 0 && invalidLines.length === 0 && isHeaderRow(cells)) {
      return;
    }

    // Strip optional leading row number column (e.g. "1\tAhmad Fauzi\t008111\tL")
    if (cells.length >= 2 && /^\d{1,3}\.?$/.test(cells[0]) && cells[1].trim().length >= 2) {
      cells = cells.slice(1);
    }

    const namaLengkap = (cells[0] || "").trim();
    if (namaLengkap.length < 2) {
      invalidLines.push({
        lineNumber,
        raw: trimmed,
        reason: "Nama siswa minimal 2 karakter.",
      });
      return;
    }

    let nisn: string | null = null;
    let jenisKelamin: "L" | "P" | null = null;

    for (const extra of cells.slice(1)) {
      if (!extra) continue;
      const g = normalizeGenderToken(extra);
      if (g === "L" || g === "P") {
        jenisKelamin = g;
      } else if (!nisn) {
        nisn = extra.trim();
      }
    }

    const nameKey = namaLengkap.toLowerCase();
    if (seenNames.has(nameKey) || (nisn && seenNisns.has(nisn))) {
      duplicateLines.push({
        lineNumber,
        raw: trimmed,
        reason: `Siswa "${namaLengkap}" sudah ada di kelas atau terduplikasi.`,
      });
      return;
    }

    seenNames.add(nameKey);
    if (nisn) seenNisns.add(nisn);

    validRows.push({
      namaLengkap,
      nisn,
      jenisKelamin,
    });
  });

  return { validRows, invalidLines, duplicateLines };
}

/**
 * Formats a student's gender code honestly, returning "Belum diisi" when null/undefined.
 */
export function formatStudentGenderLabel(
  jenisKelamin: "L" | "P" | string | null | undefined
): "Laki-laki" | "Perempuan" | "Belum diisi" {
  if (jenisKelamin === "L") return "Laki-laki";
  if (jenisKelamin === "P") return "Perempuan";
  return "Belum diisi";
}

/**
 * Validates and normalizes inputs for updating an existing student row.
 */
export function buildStudentUpdatePayload(input: {
  namaLengkap: string;
  nisn?: string | null;
  jenisKelamin?: "L" | "P" | string | null;
}): {
  ok: boolean;
  error: string | null;
  payload: {
    nama_lengkap: string;
    nisn: string | null;
    jenis_kelamin: "L" | "P" | null;
  } | null;
} {
  const trimmedName = input.namaLengkap.trim();
  const trimmedNisn = (input.nisn ?? "").trim() || null;
  const cleanGender = input.jenisKelamin ? input.jenisKelamin.trim() : null;

  const check = validateStudentInput({
    namaLengkap: trimmedName,
    nisn: trimmedNisn,
    jenisKelamin: cleanGender,
  });
  if (!check.valid) {
    return { ok: false, error: check.error, payload: null };
  }

  return {
    ok: true,
    error: null,
    payload: {
      nama_lengkap: trimmedName,
      nisn: trimmedNisn,
      jenis_kelamin: cleanGender === "L" || cleanGender === "P" ? cleanGender : null,
    },
  };
}
