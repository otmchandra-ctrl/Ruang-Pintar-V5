export type AttendanceStatus = "HADIR" | "TERLAMBAT" | "SAKIT" | "IZIN" | "ALPA";
export type SessionStatus = "TERJADWAL" | "BERLANGSUNG" | "SELESAI";

export interface AttendanceStatusOption {
  value: AttendanceStatus;
  label: string;
  shortLabel: string;
  activeClass: string;
}

export const ATTENDANCE_STATUS_OPTIONS: AttendanceStatusOption[] = [
  {
    value: "HADIR",
    label: "Hadir",
    shortLabel: "H",
    activeClass:
      "bg-emerald-600 text-white border-emerald-600 shadow-xs",
  },
  {
    value: "TERLAMBAT",
    label: "Terlambat",
    shortLabel: "T",
    activeClass:
      "bg-amber-500 text-white border-amber-500 shadow-xs",
  },
  {
    value: "SAKIT",
    label: "Sakit",
    shortLabel: "S",
    activeClass:
      "bg-sky-600 text-white border-sky-600 shadow-xs",
  },
  {
    value: "IZIN",
    label: "Izin",
    shortLabel: "I",
    activeClass:
      "bg-indigo-600 text-white border-indigo-600 shadow-xs",
  },
  {
    value: "ALPA",
    label: "Alpa",
    shortLabel: "A",
    activeClass:
      "bg-rose-600 text-white border-rose-600 shadow-xs",
  },
];

export interface TeachingSessionRow {
  id: string;
  class_id: string;
  schedule_id?: string | null;
  tanggal: string;
  jam_mulai: string;
  jam_selesai: string;
  topik_jurnal?: string | null;
  catatan?: string | null;
  status: SessionStatus;
  created_at?: string;
}

export interface AttendanceRecordRow {
  id: string;
  session_id: string;
  class_id: string;
  student_id: string;
  status: AttendanceStatus;
  catatan?: string | null;
  created_at?: string;
}

export interface AttendanceSessionValidationInput {
  classId: string;
  tanggal: string;
  jamMulai: string;
  jamSelesai: string;
  topikJurnal?: string | null;
}

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const HHMM_REGEX = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

function parseMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(":");
  return Number.parseInt(hStr || "0", 10) * 60 + Number.parseInt(mStr || "0", 10);
}

/**
 * Returns today's YYYY-MM-DD calendar date in Asia/Jakarta (WIB).
 */
export function getTodayJakartaDateString(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/**
 * Validates teaching session and attendance metadata before saving.
 */
export function validateAttendanceSessionInput(
  input: AttendanceSessionValidationInput
): { valid: boolean; error: string | null } {
  if (!input.classId.trim()) {
    return { valid: false, error: "Pilih kelas terlebih dahulu." };
  }

  if (!DATE_REGEX.test(input.tanggal)) {
    return { valid: false, error: "Tanggal sesi mengajar tidak valid." };
  }

  if (!HHMM_REGEX.test(input.jamMulai) || !HHMM_REGEX.test(input.jamSelesai)) {
    return { valid: false, error: "Format jam mulai dan selesai harus 24 jam (HH:MM)." };
  }

  if (parseMinutes(input.jamSelesai) <= parseMinutes(input.jamMulai)) {
    return {
      valid: false,
      error: "Jam selesai harus lebih lambat daripada jam mulai.",
    };
  }

  return { valid: true, error: null };
}

/**
 * Computes percentage of HADIR + TERLAMBAT out of total recorded entries, or null when 0 records exist.
 */
export function computeAttendanceRate(
  records: Pick<AttendanceRecordRow, "status">[]
): number | null {
  if (records.length === 0) return null;
  const presentCount = records.filter(
    (r) => r.status === "HADIR" || r.status === "TERLAMBAT"
  ).length;
  return Math.round((presentCount / records.length) * 100);
}

export interface AttendanceDashboardSummary {
  hasSessionsToday: boolean;
  totalSessionsToday: number;
  completedSessionsToday: number;
  completedJournalsCount: number;
  todayPresensiItems: Array<{
    status: AttendanceStatus;
    sesi_kelas_id: string;
    rombel_id: string;
  }>;
}

/**
 * Aggregates today's session progress, completed journals, and attendance items for Dashboard gauges.
 */
export function computeAttendanceDashboardSummary(
  sessions: Pick<
    TeachingSessionRow,
    "id" | "class_id" | "tanggal" | "topik_jurnal" | "status"
  >[],
  records: Pick<AttendanceRecordRow, "session_id" | "class_id" | "status">[],
  todayDateStr: string = getTodayJakartaDateString()
): AttendanceDashboardSummary {
  const todaySessions = sessions.filter((s) => s.tanggal === todayDateStr);
  const todaySessionIds = new Set(todaySessions.map((s) => s.id));

  const completedToday = todaySessions.filter((s) => s.status === "SELESAI");
  const completedJournalsCount = completedToday.filter(
    (s) => Boolean(s.topik_jurnal && s.topik_jurnal.trim().length > 0)
  ).length;

  const todayPresensiItems = records
    .filter((r) => todaySessionIds.has(r.session_id))
    .map((r) => ({
      status: r.status,
      sesi_kelas_id: r.session_id,
      rombel_id: r.class_id,
    }));

  return {
    hasSessionsToday: todaySessions.length > 0,
    totalSessionsToday: todaySessions.length,
    completedSessionsToday: completedToday.length,
    completedJournalsCount,
    todayPresensiItems,
  };
}

export interface StudentAttendanceBreakdown {
  hadir: number;
  terlambat: number;
  sakit: number;
  izin: number;
  alpa: number;
  totalRecorded: number;
  ratePercent: number | null;
}

/**
 * Computes per-student and overall class attendance breakdown without 0/0 = 100% distortion.
 */
export function buildClassAttendanceBreakdown(
  students: { id: string; nama_lengkap?: string }[],
  records: Pick<AttendanceRecordRow, "student_id" | "status">[]
): {
  overallRate: number | null;
  perStudent: Map<string, StudentAttendanceBreakdown>;
} {
  const perStudent = new Map<string, StudentAttendanceBreakdown>();

  for (const s of students) {
    const studentRecords = records.filter((r) => r.student_id === s.id);
    const hadir = studentRecords.filter((r) => r.status === "HADIR").length;
    const terlambat = studentRecords.filter((r) => r.status === "TERLAMBAT").length;
    const sakit = studentRecords.filter((r) => r.status === "SAKIT").length;
    const izin = studentRecords.filter((r) => r.status === "IZIN").length;
    const alpa = studentRecords.filter((r) => r.status === "ALPA").length;

    perStudent.set(s.id, {
      hadir,
      terlambat,
      sakit,
      izin,
      alpa,
      totalRecorded: studentRecords.length,
      ratePercent: computeAttendanceRate(studentRecords),
    });
  }

  return {
    overallRate: computeAttendanceRate(records),
    perStudent,
  };
}
