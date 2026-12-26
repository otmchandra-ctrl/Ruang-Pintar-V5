export type HariBelajar =
  | "SENIN"
  | "SELASA"
  | "RABU"
  | "KAMIS"
  | "JUMAT"
  | "SABTU"
  | "MINGGU";

export interface HariOption {
  value: HariBelajar;
  label: string;
  shortLabel: string;
}

export const HARI_OPTIONS: HariOption[] = [
  { value: "SENIN", label: "Senin", shortLabel: "Sen" },
  { value: "SELASA", label: "Selasa", shortLabel: "Sel" },
  { value: "RABU", label: "Rabu", shortLabel: "Rab" },
  { value: "KAMIS", label: "Kamis", shortLabel: "Kam" },
  { value: "JUMAT", label: "Jumat", shortLabel: "Jum" },
  { value: "SABTU", label: "Sabtu", shortLabel: "Sab" },
];

export const HARI_LABELS: Record<HariBelajar, string> = {
  SENIN: "Senin",
  SELASA: "Selasa",
  RABU: "Rabu",
  KAMIS: "Kamis",
  JUMAT: "Jumat",
  SABTU: "Sabtu",
  MINGGU: "Minggu",
};

const DAY_ORDER: HariBelajar[] = [
  "SENIN",
  "SELASA",
  "RABU",
  "KAMIS",
  "JUMAT",
  "SABTU",
  "MINGGU",
];

const WEEKDAY_FROM_EN_SHORT: Record<string, HariBelajar> = {
  Mon: "SENIN",
  Tue: "SELASA",
  Wed: "RABU",
  Thu: "KAMIS",
  Fri: "JUMAT",
  Sat: "SABTU",
  Sun: "MINGGU",
};

export interface ScheduleClassRef {
  id: string;
  nama_kelas: string;
  mata_pelajaran: string;
  tingkat?: string | null;
  tahun_ajaran?: string | null;
  jp_per_minggu?: number | null;
  menit_per_jp?: number | null;
}

export interface TeachingScheduleRow {
  id: string;
  class_id: string;
  hari: HariBelajar;
  jam_ke_mulai: number;
  jam_ke_selesai: number;
  jam_mulai: string;
  jam_selesai: string;
  ruangan?: string | null;
  catatan?: string | null;
  created_at?: string;
}

export interface ScheduleValidationInput {
  classId: string;
  hari: HariBelajar;
  jamKeMulai: number;
  jamKeSelesai: number;
  jamMulai: string;
  jamSelesai: string;
  ruangan?: string | null;
}

export type ScheduleLiveStatus = "BERLANGSUNG" | "AKAN_DATANG" | "SELESAI";

export interface EnrichedScheduleBlock extends TeachingScheduleRow {
  nama_kelas: string;
  mata_pelajaran: string;
  tingkat?: string | null;
  jp_sesi: number;
  durasi_menit: number;
  status: ScheduleLiveStatus;
}

export interface TimelineSummary {
  todayHari: HariBelajar;
  todayLabel: string;
  currentHHMM: string;
  todayBlocks: EnrichedScheduleBlock[];
  allTodayFinished: boolean;
  activeHeroBlock: EnrichedScheduleBlock | null;
  otherTodayBlocks: EnrichedScheduleBlock[];
  nextBlock: EnrichedScheduleBlock | null;
  nextDayBlocks: EnrichedScheduleBlock[];
  totalSchedulesCount: number;
}

const HHMM_REGEX = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

export function parseHHMMToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number.parseInt(hStr || "0", 10);
  const m = Number.parseInt(mStr || "0", 10);
  return h * 60 + m;
}

export function formatMinutesToHHMM(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMinutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/**
 * Computes end time (HH:MM) from start time, session JP count, and minutes per JP.
 */
export function calculateEndTime(
  jamMulai: string,
  jpCount: number,
  menitPerJp: number
): string {
  if (!HHMM_REGEX.test(jamMulai)) return "09:00";
  const safeJp = Math.max(1, Math.min(15, jpCount));
  const safeMenit = Math.max(15, Math.min(120, menitPerJp));
  const startMinutes = parseHHMMToMinutes(jamMulai);
  return formatMinutesToHHMM(startMinutes + safeJp * safeMenit);
}

/**
 * Formats period range cleanly, e.g. "Jam ke 1–2" or "Jam ke 3".
 */
export function formatJamKeLabel(jamKeMulai: number, jamKeSelesai: number): string {
  if (jamKeMulai === jamKeSelesai) return `Jam ke-${jamKeMulai}`;
  return `Jam ke-${jamKeMulai}–${jamKeSelesai}`;
}

/**
 * Validates schedule entry fields before saving to Supabase.
 */
export function validateScheduleInput(input: ScheduleValidationInput): {
  valid: boolean;
  error: string | null;
} {
  if (!input.classId.trim()) {
    return { valid: false, error: "Pilih kelas terlebih dahulu." };
  }

  if (!DAY_ORDER.includes(input.hari)) {
    return { valid: false, error: "Hari mengajar tidak valid." };
  }

  if (
    !Number.isInteger(input.jamKeMulai) ||
    !Number.isInteger(input.jamKeSelesai) ||
    input.jamKeMulai < 1 ||
    input.jamKeMulai > 15 ||
    input.jamKeSelesai < 1 ||
    input.jamKeSelesai > 15
  ) {
    return { valid: false, error: "Jam ke- harus antara 1 sampai 15." };
  }

  if (input.jamKeSelesai < input.jamKeMulai) {
    return {
      valid: false,
      error: "Jam ke- selesai tidak boleh lebih kecil dari jam ke- mulai.",
    };
  }

  if (!HHMM_REGEX.test(input.jamMulai) || !HHMM_REGEX.test(input.jamSelesai)) {
    return { valid: false, error: "Format jam mulai dan selesai harus HH:MM." };
  }

  if (parseHHMMToMinutes(input.jamSelesai) <= parseHHMMToMinutes(input.jamMulai)) {
    return {
      valid: false,
      error: "Jam selesai harus lebih lambat daripada jam mulai.",
    };
  }

  return { valid: true, error: null };
}

/**
 * Detects time overlap on the same weekday, excluding an optional schedule ID being edited.
 */
export function checkScheduleConflict<
  T extends Pick<
    TeachingScheduleRow,
    "id" | "hari" | "jam_mulai" | "jam_selesai" | "jam_ke_mulai" | "jam_ke_selesai"
  >,
>(
  existing: T[],
  candidate: { hari: HariBelajar; jamMulai: string; jamSelesai: string },
  ignoreId?: string | null
): T | null {
  const cStart = parseHHMMToMinutes(candidate.jamMulai);
  const cEnd = parseHHMMToMinutes(candidate.jamSelesai);

  for (const item of existing) {
    if (ignoreId && item.id === ignoreId) continue;
    if (item.hari !== candidate.hari) continue;

    const eStart = parseHHMMToMinutes(item.jam_mulai);
    const eEnd = parseHHMMToMinutes(item.jam_selesai);

    if (cStart < eEnd && cEnd > eStart) {
      return item;
    }
  }

  return null;
}

function getDayAndHHMMInTimezone(
  now: Date,
  timeZone: string
): { hari: HariBelajar; hhmm: string } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const weekdayPart = parts.find((p) => p.type === "weekday")?.value || "Mon";
  let hourPart = parts.find((p) => p.type === "hour")?.value || "08";
  if (hourPart === "24") hourPart = "00";
  const minutePart = parts.find((p) => p.type === "minute")?.value || "00";

  return {
    hari: WEEKDAY_FROM_EN_SHORT[weekdayPart] ?? "SENIN",
    hhmm: `${hourPart.padStart(2, "0")}:${minutePart.padStart(2, "0")}`,
  };
}

function enrichBlock(
  schedule: TeachingScheduleRow,
  classMap: Map<string, ScheduleClassRef>,
  status: ScheduleLiveStatus
): EnrichedScheduleBlock | null {
  const cls = classMap.get(schedule.class_id);
  if (!cls) return null;

  const jpSesi = Math.max(1, schedule.jam_ke_selesai - schedule.jam_ke_mulai + 1);
  const durasiMenit = Math.max(
    1,
    parseHHMMToMinutes(schedule.jam_selesai) - parseHHMMToMinutes(schedule.jam_mulai)
  );

  return {
    ...schedule,
    nama_kelas: cls.nama_kelas,
    mata_pelajaran: cls.mata_pelajaran,
    tingkat: cls.tingkat,
    jp_sesi: jpSesi,
    durasi_menit: durasiMenit,
    status,
  };
}

/**
 * Computes today's teaching timeline blocks and next upcoming schedule for the dashboard.
 */
export function getTimelineSummary(
  schedules: TeachingScheduleRow[],
  classes: ScheduleClassRef[],
  now: Date = new Date(),
  timeZone = "Asia/Jakarta"
): TimelineSummary {
  const classMap = new Map(classes.map((c) => [c.id, c]));
  const { hari: todayHari, hhmm: currentHHMM } = getDayAndHHMMInTimezone(now, timeZone);
  const currentMinutes = parseHHMMToMinutes(currentHHMM);

  const todayBlocks = schedules
    .filter((s) => s.hari === todayHari)
    .sort((a, b) => a.jam_mulai.localeCompare(b.jam_mulai))
    .map((item) => {
      const startM = parseHHMMToMinutes(item.jam_mulai);
      const endM = parseHHMMToMinutes(item.jam_selesai);
      const status: ScheduleLiveStatus =
        currentMinutes >= startM && currentMinutes <= endM
          ? "BERLANGSUNG"
          : currentMinutes < startM
            ? "AKAN_DATANG"
            : "SELESAI";
      return enrichBlock(item, classMap, status);
    })
    .filter((b): b is EnrichedScheduleBlock => b !== null);

  const activeHeroBlock =
    todayBlocks.find((b) => b.status === "BERLANGSUNG") ||
    todayBlocks.find((b) => b.status === "AKAN_DATANG") ||
    todayBlocks[0] ||
    null;

  const otherTodayBlocks = activeHeroBlock
    ? todayBlocks.filter((b) => b.id !== activeHeroBlock.id)
    : [];

  const allTodayFinished =
    todayBlocks.length > 0 && todayBlocks.every((b) => b.status === "SELESAI");

  let nextBlock: EnrichedScheduleBlock | null = null;
  const nextDayBlocks: EnrichedScheduleBlock[] = [];
  if (todayBlocks.length === 0 && schedules.length > 0) {
    const todayIdx = Math.max(0, DAY_ORDER.indexOf(todayHari));
    for (let offset = 1; offset <= 7; offset++) {
      const targetHari = DAY_ORDER[(todayIdx + offset) % 7];
      const dayItems = schedules
        .filter((s) => s.hari === targetHari)
        .sort((a, b) => a.jam_mulai.localeCompare(b.jam_mulai));
      for (const candidate of dayItems) {
        const enriched = enrichBlock(candidate, classMap, "AKAN_DATANG");
        if (enriched) {
          nextDayBlocks.push(enriched);
        }
      }
      if (nextDayBlocks.length > 0) {
        nextBlock = nextDayBlocks[0];
        break;
      }
    }
  }

  return {
    todayHari,
    todayLabel: HARI_LABELS[todayHari],
    currentHHMM,
    todayBlocks,
    allTodayFinished,
    activeHeroBlock,
    otherTodayBlocks,
    nextBlock,
    nextDayBlocks,
    totalSchedulesCount: schedules.length,
  };
}

export interface ScheduleDraftSession {
  hari: HariBelajar;
  jamKeMulai: number;
  jamKeSelesai: number;
  jamMulai: string;
  jamSelesai: string;
  ruangan?: string | null;
}

const JS_WEEKDAY_TO_HARI: HariBelajar[] = [
  "MINGGU",
  "SENIN",
  "SELASA",
  "RABU",
  "KAMIS",
  "JUMAT",
  "SABTU",
];

/**
 * Converts a YYYY-MM-DD calendar date string into its Indonesian HariBelajar weekday.
 */
export function getHariFromDateString(dateStr: string): HariBelajar {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return "SENIN";
  const parsed = new Date(`${dateStr}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return "SENIN";
  return JS_WEEKDAY_TO_HARI[parsed.getUTCDay()] ?? "SENIN";
}

/**
 * Computes total weekly JP count from a list of draft sessions, falling back when empty.
 */
export function computeTotalJpFromSessions(
  sessions: Array<Pick<ScheduleDraftSession, "jamKeMulai" | "jamKeSelesai">>,
  fallbackJp = 2
): number {
  if (sessions.length === 0) return fallbackJp;
  const total = sessions.reduce(
    (sum, s) => sum + Math.max(1, s.jamKeSelesai - s.jamKeMulai + 1),
    0
  );
  return Math.max(1, Math.min(40, total));
}

/**
 * Validates all draft rows in a multi-session batch and checks intra-batch & existing conflicts.
 */
export function validateScheduleDraftRows(
  sessions: ScheduleDraftSession[],
  existingSchedules: Array<
    Pick<TeachingScheduleRow, "id" | "hari" | "jam_mulai" | "jam_selesai" | "jam_ke_mulai" | "jam_ke_selesai">
  > = [],
  ignoreId?: string | null
): { valid: boolean; error: string | null } {
  const virtualPool = [...existingSchedules];

  for (let idx = 0; idx < sessions.length; idx++) {
    const row = sessions[idx];
    const check = validateScheduleInput({
      classId: "draft-class",
      hari: row.hari,
      jamKeMulai: row.jamKeMulai,
      jamKeSelesai: row.jamKeSelesai,
      jamMulai: row.jamMulai,
      jamSelesai: row.jamSelesai,
      ruangan: row.ruangan,
    });

    if (!check.valid) {
      return {
        valid: false,
        error: `Sesi ${idx + 1} (${HARI_LABELS[row.hari]}): ${check.error}`,
      };
    }

    const overlap = checkScheduleConflict(
      virtualPool,
      { hari: row.hari, jamMulai: row.jamMulai, jamSelesai: row.jamSelesai },
      ignoreId
    );
    if (overlap) {
      return {
        valid: false,
        error: `Bentrok di hari ${HARI_LABELS[row.hari]} pada ${row.jamMulai}–${row.jamSelesai} WIB.`,
      };
    }

    virtualPool.push({
      id: `draft-${idx}`,
      hari: row.hari,
      jam_ke_mulai: row.jamKeMulai,
      jam_ke_selesai: row.jamKeSelesai,
      jam_mulai: row.jamMulai,
      jam_selesai: row.jamSelesai,
    });
  }

  return { valid: true, error: null };
}

export interface WeeklyStripDayItem {
  value: HariBelajar;
  label: string;
  shortLabel: string;
  count: number;
  hasSchedules: boolean;
  isToday: boolean;
}

/**
 * Builds the 6-column Mon-Sat weekly calendar strip model for mobile & desktop schedules.
 */
export function buildWeeklyCalendarStrip(
  schedules: Array<Pick<TeachingScheduleRow, "hari">>,
  todayHari: HariBelajar
): WeeklyStripDayItem[] {
  const counts = new Map<HariBelajar, number>();
  for (const s of schedules) {
    counts.set(s.hari, (counts.get(s.hari) ?? 0) + 1);
  }

  return HARI_OPTIONS.map((opt) => {
    const count = counts.get(opt.value) ?? 0;
    return {
      value: opt.value,
      label: opt.label,
      shortLabel: opt.shortLabel,
      count,
      hasSchedules: count > 0,
      isToday: opt.value === todayHari,
    };
  });
}

/**
 * Chooses the smartest initial day filter: today if it has classes, otherwise the first
 * scheduled Mon-Sat day, or today (falling back to SENIN on Sunday) when empty.
 */
export function resolveInitialScheduleDaySelection(
  schedules: Array<Pick<TeachingScheduleRow, "hari">>,
  todayHari: HariBelajar
): HariBelajar {
  const validToday: HariBelajar = todayHari === "MINGGU" ? "SENIN" : todayHari;
  if (schedules.some((s) => s.hari === validToday)) {
    return validToday;
  }

  const firstScheduled = HARI_OPTIONS.find((opt) =>
    schedules.some((s) => s.hari === opt.value)
  );
  return firstScheduled ? firstScheduled.value : validToday;
}
