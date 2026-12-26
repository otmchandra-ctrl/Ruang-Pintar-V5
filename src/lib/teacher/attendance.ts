import { escapeCsvCell } from "./csv.ts";
import {
  HARI_LABELS,
  calculateEndTime,
  getHariFromDateString,
  type HariBelajar,
  type ScheduleClassRef,
  type TeachingScheduleRow,
} from "./schedules.ts";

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

export interface SuggestedSessionTiming {
  source: "SCHEDULE_MATCHED_DAY" | "SCHEDULE_OTHER_DAY" | "DEFAULT_ESTIMATE";
  scheduleId: string | null;
  hari: HariBelajar;
  hariLabel: string;
  jamKeMulai: number | null;
  jamKeSelesai: number | null;
  jamMulai: string;
  jamSelesai: string;
}

/**
 * Automatically picks session start/end times from the teacher's saved schedule for a class & date.
 */
export function resolveSuggestedSessionTiming(
  classId: string,
  dateStr: string,
  schedules: TeachingScheduleRow[],
  classes: ScheduleClassRef[]
): SuggestedSessionTiming {
  const targetHari = getHariFromDateString(dateStr);
  const classSchedules = schedules
    .filter((s) => s.class_id === classId)
    .sort((a, b) => a.jam_mulai.localeCompare(b.jam_mulai));

  const matchedDay = classSchedules.find((s) => s.hari === targetHari);
  if (matchedDay) {
    return {
      source: "SCHEDULE_MATCHED_DAY",
      scheduleId: matchedDay.id,
      hari: matchedDay.hari,
      hariLabel: HARI_LABELS[matchedDay.hari],
      jamKeMulai: matchedDay.jam_ke_mulai,
      jamKeSelesai: matchedDay.jam_ke_selesai,
      jamMulai: matchedDay.jam_mulai,
      jamSelesai: matchedDay.jam_selesai,
    };
  }

  const otherDay = classSchedules[0];
  if (otherDay) {
    return {
      source: "SCHEDULE_OTHER_DAY",
      scheduleId: otherDay.id,
      hari: otherDay.hari,
      hariLabel: HARI_LABELS[otherDay.hari],
      jamKeMulai: otherDay.jam_ke_mulai,
      jamKeSelesai: otherDay.jam_ke_selesai,
      jamMulai: otherDay.jam_mulai,
      jamSelesai: otherDay.jam_selesai,
    };
  }

  const cls = classes.find((c) => c.id === classId);
  const defaultJp = Math.max(1, Math.min(12, cls?.jp_per_minggu ?? 2));
  const defaultMenit = cls?.menit_per_jp ?? 45;

  return {
    source: "DEFAULT_ESTIMATE",
    scheduleId: null,
    hari: targetHari,
    hariLabel: HARI_LABELS[targetHari],
    jamKeMulai: null,
    jamKeSelesai: null,
    jamMulai: "07:30",
    jamSelesai: calculateEndTime("07:30", defaultJp, defaultMenit),
  };
}

export interface StudentAttentionFlag {
  studentId: string;
  namaLengkap: string;
  sakit: number;
  izin: number;
  alpa: number;
  terlambat: number;
  absenceTotal: number;
}

/**
 * Flags students whose accumulated non-present records meet or exceed the threshold.
 */
export function getStudentsNeedingAttention(
  students: Array<{ id: string; nama_lengkap?: string }>,
  perStudent: Map<string, StudentAttendanceBreakdown>,
  threshold = 3
): StudentAttentionFlag[] {
  const flagged: StudentAttentionFlag[] = [];
  for (const st of students) {
    const stat = perStudent.get(st.id);
    if (!stat) continue;
    const absenceTotal = stat.sakit + stat.izin + stat.alpa + stat.terlambat;
    if (absenceTotal >= threshold) {
      flagged.push({
        studentId: st.id,
        namaLengkap: st.nama_lengkap || "Siswa",
        sakit: stat.sakit,
        izin: stat.izin,
        alpa: stat.alpa,
        terlambat: stat.terlambat,
        absenceTotal,
      });
    }
  }
  return flagged.sort((a, b) => b.absenceTotal - a.absenceTotal);
}

export interface AttendanceTally {
  hadir: number;
  terlambat: number;
  sakit: number;
  izin: number;
  alpa: number;
  total: number;
}

/**
 * Counts live student attendance statuses, defaulting unset students to HADIR.
 */
export function computeAttendanceTally(
  students: Array<{ id: string }>,
  statusMap: Record<string, AttendanceStatus>
): AttendanceTally {
  const tally: AttendanceTally = {
    hadir: 0,
    terlambat: 0,
    sakit: 0,
    izin: 0,
    alpa: 0,
    total: students.length,
  };

  for (const st of students) {
    const status = statusMap[st.id] ?? "HADIR";
    if (status === "HADIR") tally.hadir++;
    else if (status === "TERLAMBAT") tally.terlambat++;
    else if (status === "SAKIT") tally.sakit++;
    else if (status === "IZIN") tally.izin++;
    else if (status === "ALPA") tally.alpa++;
  }

  return tally;
}

/**
 * Builds a clean, ready-to-share Indonesian WhatsApp attendance recap message.
 */
export function buildAttendanceWhatsAppRecap(input: {
  className: string;
  subjectName: string;
  tanggal: string;
  jamMulai: string;
  jamSelesai: string;
  topikJurnal?: string | null;
  students: Array<{ id: string; nama_lengkap?: string }>;
  statusMap: Record<string, AttendanceStatus>;
  notesMap?: Record<string, string>;
}): string {
  const tally = computeAttendanceTally(input.students, input.statusMap);
  const hari = HARI_LABELS[getHariFromDateString(input.tanggal)];
  const buckets: Record<Exclude<AttendanceStatus, "HADIR">, string[]> = {
    TERLAMBAT: [],
    SAKIT: [],
    IZIN: [],
    ALPA: [],
  };

  for (const st of input.students) {
    const status = input.statusMap[st.id] ?? "HADIR";
    if (status !== "HADIR") {
      const baseName = st.nama_lengkap || "Siswa";
      const note = input.notesMap?.[st.id]?.trim();
      buckets[status].push(note ? `${baseName} (${note})` : baseName);
    }
  }

  const lines: string[] = [
    `*Rekap Presensi & Jurnal KBM*`,
    `Kelas: *${input.className}* (${input.subjectName})`,
    `Waktu: ${hari}, ${input.tanggal} • ${input.jamMulai}–${input.jamSelesai} WIB`,
  ];

  if (input.topikJurnal?.trim()) {
    lines.push(`Materi: ${input.topikJurnal.trim()}`);
  }

  lines.push(
    `Ringkasan (${tally.total} Siswa): Hadir ${tally.hadir} | Terlambat ${tally.terlambat} | Sakit ${tally.sakit} | Izin ${tally.izin} | Alpa ${tally.alpa}`
  );

  if (buckets.SAKIT.length > 0) lines.push(`• Sakit: ${buckets.SAKIT.join(", ")}`);
  if (buckets.IZIN.length > 0) lines.push(`• Izin: ${buckets.IZIN.join(", ")}`);
  if (buckets.ALPA.length > 0) lines.push(`• Alpa: ${buckets.ALPA.join(", ")}`);
  if (buckets.TERLAMBAT.length > 0) lines.push(`• Terlambat: ${buckets.TERLAMBAT.join(", ")}`);

  return lines.join("\n");
}

export interface ClassAttendanceRecapItem {
  classId: string;
  namaKelas: string;
  mataPelajaran: string;
  sessionsCount: number;
  recordedCount: number;
  attendanceRate: number | null;
  hadir: number;
  terlambat: number;
  sakit: number;
  izin: number;
  alpa: number;
}

/**
 * Aggregates cumulative attendance rate and status totals per class cleanly.
 */
export function buildAttendancePerClassRecap(
  classes: Array<{ id: string; nama_kelas: string; mata_pelajaran: string }>,
  sessions: Array<Pick<TeachingSessionRow, "id" | "class_id">>,
  records: Array<Pick<AttendanceRecordRow, "class_id" | "status">>
): ClassAttendanceRecapItem[] {
  return classes.map((cls) => {
    const classSessions = sessions.filter((s) => s.class_id === cls.id);
    const classRecords = records.filter((r) => r.class_id === cls.id);

    let hadir = 0;
    let terlambat = 0;
    let sakit = 0;
    let izin = 0;
    let alpa = 0;

    for (const r of classRecords) {
      if (r.status === "HADIR") hadir++;
      else if (r.status === "TERLAMBAT") terlambat++;
      else if (r.status === "SAKIT") sakit++;
      else if (r.status === "IZIN") izin++;
      else if (r.status === "ALPA") alpa++;
    }

    return {
      classId: cls.id,
      namaKelas: cls.nama_kelas,
      mataPelajaran: cls.mata_pelajaran,
      sessionsCount: classSessions.length,
      recordedCount: classRecords.length,
      attendanceRate: computeAttendanceRate(classRecords),
      hadir,
      terlambat,
      sakit,
      izin,
      alpa,
    };
  });
}

const STATUS_EXPORT_LABEL: Record<Exclude<AttendanceStatus, "HADIR">, string> = {
  TERLAMBAT: "Terlambat",
  SAKIT: "Sakit",
  IZIN: "Izin",
  ALPA: "Alpa",
};

/**
 * Generates an Excel-friendly UTF-8 BOM CSV export of KBM journals and attendance tallies.
 */
export function buildAttendanceRecapCsv(
  classes: Array<{ id: string; nama_kelas: string; mata_pelajaran: string }>,
  sessions: Array<
    Pick<
      TeachingSessionRow,
      "id" | "class_id" | "tanggal" | "jam_mulai" | "jam_selesai" | "topik_jurnal" | "catatan"
    >
  >,
  students: Array<{ id: string; nama_lengkap?: string }>,
  records: Array<Pick<AttendanceRecordRow, "session_id" | "student_id" | "status">>
): string {
  const classMap = new Map(classes.map((c) => [c.id, c]));
  const studentMap = new Map(students.map((s) => [s.id, s.nama_lengkap || "Siswa"]));

  const header = [
    "Tanggal",
    "Jam (WIB)",
    "Kelas",
    "Mata Pelajaran",
    "Topik Jurnal",
    "Catatan",
    "Hadir",
    "Terlambat",
    "Sakit",
    "Izin",
    "Alpa",
    "Tingkat Kehadiran (%)",
    "Siswa Tidak Hadir / Terlambat",
  ];

  const rows = [header.map(escapeCsvCell).join(",")];

  for (const ses of sessions) {
    const cls = classMap.get(ses.class_id);
    const sesRecords = records.filter((r) => r.session_id === ses.id);

    let hadir = 0;
    let terlambat = 0;
    let sakit = 0;
    let izin = 0;
    let alpa = 0;
    const flaggedNotes: string[] = [];

    for (const rec of sesRecords) {
      if (rec.status === "HADIR") {
        hadir++;
      } else {
        if (rec.status === "TERLAMBAT") terlambat++;
        else if (rec.status === "SAKIT") sakit++;
        else if (rec.status === "IZIN") izin++;
        else if (rec.status === "ALPA") alpa++;

        const studentName = studentMap.get(rec.student_id) || "Siswa";
        flaggedNotes.push(`${studentName} (${STATUS_EXPORT_LABEL[rec.status]})`);
      }
    }

    const rate = computeAttendanceRate(sesRecords);

    rows.push(
      [
        ses.tanggal,
        `${ses.jam_mulai}-${ses.jam_selesai}`,
        cls?.nama_kelas || "-",
        cls?.mata_pelajaran || "-",
        ses.topik_jurnal || "-",
        ses.catatan || "-",
        hadir,
        terlambat,
        sakit,
        izin,
        alpa,
        rate === null ? "-" : rate,
        flaggedNotes.length > 0 ? flaggedNotes.join("; ") : "Semua Hadir",
      ]
        .map(escapeCsvCell)
        .join(",")
    );
  }

  return `\uFEFF${rows.join("\n")}`;
}

export interface PaginatedStudentsResult<T> {
  items: T[];
  currentPage: number;
  totalPages: number;
  startNumber: number;
  endNumber: number;
  totalItems: number;
}

/**
 * Slices student attendance rows into ergonomic 10-student pages for mobile phones.
 */
export function paginateAttendanceStudents<T>(
  items: T[],
  requestedPage: number,
  pageSize = 10
): PaginatedStudentsResult<T> {
  const safePageSize = Math.max(1, Math.floor(pageSize));
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));
  const currentPage = Math.min(Math.max(1, Math.floor(requestedPage || 1)), totalPages);
  const startIndex = (currentPage - 1) * safePageSize;
  const sliced = items.slice(startIndex, startIndex + safePageSize);

  return {
    items: sliced,
    currentPage,
    totalPages,
    startNumber: totalItems === 0 ? 0 : startIndex + 1,
    endNumber: totalItems === 0 ? 0 : startIndex + sliced.length,
    totalItems,
  };
}

/**
 * Returns the most recent non-empty journal topic recorded for a given class.
 */
export function getLatestTopicForClass(
  classId: string,
  sessions: TeachingSessionRow[]
): string | null {
  const candidates = sessions
    .filter((s) => s.class_id === classId && Boolean(s.topik_jurnal?.trim()))
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  return candidates[0]?.topik_jurnal?.trim() ?? null;
}

/**
 * Builds a wa.me URL for opening WhatsApp directly with pre-filled recap text (and optional recipient phone).
 */
export function buildWhatsAppShareUrl(
  recapText: string,
  phoneNumber?: string | null
): string {
  const encodedText = encodeURIComponent(recapText);
  if (!phoneNumber) {
    return `https://wa.me/?text=${encodedText}`;
  }

  let digits = phoneNumber.replace(/[^0-9]/g, "");
  if (!digits) {
    return `https://wa.me/?text=${encodedText}`;
  }
  if (digits.startsWith("0")) {
    digits = `62${digits.slice(1)}`;
  } else if (!digits.startsWith("62") && digits.length >= 9) {
    digits = `62${digits}`;
  }
  return `https://wa.me/${digits}?text=${encodedText}`;
}
