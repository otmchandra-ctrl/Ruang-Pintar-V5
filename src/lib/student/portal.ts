import {
  computeAttendanceRate,
  type AttendanceStatus,
} from "../teacher/attendance.ts";

export const STUDENT_SESSION_COOKIE_NAME = "rp_student_session";

export interface StudentAccountStatus {
  student_id: string;
  kode_siswa: string;
  is_active: boolean;
  password_updated_at: string;
  last_login_at: string | null;
}

export interface StudentPortalAttendanceItem {
  record_id: string;
  session_id: string;
  tanggal: string;
  jam_mulai: string;
  jam_selesai: string;
  topik_jurnal: string | null;
  session_status: string;
  status: AttendanceStatus;
  catatan: string | null;
}

export interface StudentPortalScheduleItem {
  id: string;
  hari: string;
  jam_ke_mulai: number | null;
  jam_ke_selesai: number | null;
  jam_mulai: string;
  jam_selesai: string;
  ruang: string | null;
}

export interface StudentPortalExamItem {
  id: string;
  kode_ujian: string;
  judul: string;
  durasi_menit: number;
  tanggal_mulai: string;
  jam_mulai: string;
  tanggal_selesai: string;
  jam_selesai: string;
  status: string;
}

export interface StudentPortalDashboardData {
  ok: boolean;
  student?: {
    id: string;
    nama_lengkap: string;
    nisn: string | null;
    jenis_kelamin: "L" | "P" | null;
    kode_siswa: string;
  };
  classInfo?: {
    id: string;
    nama_kelas: string;
    mata_pelajaran: string;
    tingkat: string | null;
    tahun_ajaran: string;
    join_code: string | null;
    teacher_name: string | null;
    school_name: string | null;
    school_jenjang: string | null;
  };
  attendanceRecords?: StudentPortalAttendanceItem[];
  schedules?: StudentPortalScheduleItem[];
  activeExams?: StudentPortalExamItem[];
}

export interface StudentAttendanceSummary {
  hadir: number;
  terlambat: number;
  sakit: number;
  izin: number;
  alpa: number;
  totalRecorded: number;
  ratePercent: number | null;
  statusLabel: string;
}

const TEMP_PASSWORD_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/**
 * Validates and trims a student portal password created or reset by a teacher.
 */
export function validateStudentPasswordInput(password: string): {
  valid: boolean;
  normalized: string;
  error: string | null;
} {
  const normalized = password.trim();
  if (normalized.length < 6) {
    return {
      valid: false,
      normalized,
      error: "Kata sandi siswa minimal 6 karakter.",
    };
  }
  if (normalized.length > 64) {
    return {
      valid: false,
      normalized,
      error: "Kata sandi siswa maksimal 64 karakter.",
    };
  }
  return { valid: true, normalized, error: null };
}

/**
 * Generates an unambiguous temporary password/PIN for student login.
 */
export function generateTemporaryStudentPassword(length = 6): string {
  const safeLength = Math.max(6, Math.min(16, Math.trunc(length)));
  const charsLen = TEMP_PASSWORD_CHARS.length;
  let result = "";

  if (typeof globalThis.crypto !== "undefined" && typeof globalThis.crypto.getRandomValues === "function") {
    const buf = new Uint32Array(safeLength);
    globalThis.crypto.getRandomValues(buf);
    for (let i = 0; i < safeLength; i++) {
      result += TEMP_PASSWORD_CHARS[(buf[i] ?? 0) % charsLen] ?? "K";
    }
    return result;
  }

  for (let i = 0; i < safeLength; i++) {
    result += TEMP_PASSWORD_CHARS[Math.floor(Math.random() * charsLen)] ?? "K";
  }
  return result;
}

/**
 * Trims extra whitespace on a student login identifier (Kode Siswa or NISN).
 */
export function normalizeStudentIdentifier(raw: string): string {
  return raw.trim();
}

/**
 * Computes per-student attendance breakdown, canonical percentage, and qualitative status label.
 */
export function computeStudentPortalAttendanceSummary(
  records: Pick<StudentPortalAttendanceItem, "status">[]
): StudentAttendanceSummary {
  let hadir = 0;
  let terlambat = 0;
  let sakit = 0;
  let izin = 0;
  let alpa = 0;

  for (const r of records) {
    if (r.status === "HADIR") hadir++;
    else if (r.status === "TERLAMBAT") terlambat++;
    else if (r.status === "SAKIT") sakit++;
    else if (r.status === "IZIN") izin++;
    else if (r.status === "ALPA") alpa++;
  }

  const ratePercent = computeAttendanceRate(records);

  let statusLabel = "Belum Ada Catatan";
  if (ratePercent !== null) {
    if (ratePercent >= 90) statusLabel = "Kehadiran Sangat Baik";
    else if (ratePercent >= 75) statusLabel = "Kehadiran Baik";
    else statusLabel = "Perlu Ditingkatkan";
  }

  return {
    hadir,
    terlambat,
    sakit,
    izin,
    alpa,
    totalRecorded: records.length,
    ratePercent,
    statusLabel,
  };
}

/**
 * Builds copy-ready plain text credentials after bulk account creation in a class.
 */
export function buildBulkCredentialsShareText(
  className: string,
  rows: Array<{
    namaLengkap: string;
    nisn?: string | null;
    kodeSiswa: string;
    temporaryPassword: string;
  }>
): string {
  const header = `Akun Portal Siswa — Kelas ${className} (Masuk di /masuk tab Siswa)`;
  const lines = rows.map((row, idx) => {
    const nisnPart = row.nisn?.trim() ? ` | NISN: ${row.nisn.trim()}` : "";
    return `${idx + 1}. ${row.namaLengkap}${nisnPart} | Kode Siswa: ${row.kodeSiswa} | Sandi: ${row.temporaryPassword}`;
  });
  return [header, ...lines].join("\n");
}
