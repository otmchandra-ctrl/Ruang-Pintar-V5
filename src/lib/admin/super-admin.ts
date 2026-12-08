import { calculateTrialStatus } from "../auth/onboarding.ts";
import { escapeCsvCell } from "../teacher/csv.ts";

export type TeacherPlanTier =
  | "TRIAL"
  | "GURU_PRO"
  | "GURU_AI"
  | "SCHOOL_SPONSORED"
  | "FREE_LIMITED";

export type SchoolPlanTier = "FREE" | "SCHOOL_REGULAR" | "SCHOOL_PREMIUM";
export type SubscriptionStatus = "ACTIVE" | "EXPIRED" | "SUSPENDED";
export type SchoolJenjang = "SD" | "SMP" | "SMA" | "SMK" | "UMUM";

export interface TeacherSubscriptionRecord {
  plan_tier: TeacherPlanTier;
  status: SubscriptionStatus;
  monthly_price: number;
  starts_at?: string | null;
  ends_at?: string | null;
  notes?: string | null;
}

export interface SchoolSubscriptionRecord {
  plan_tier: SchoolPlanTier;
  status: SubscriptionStatus;
  seat_limit?: number | null;
  price_per_student: number;
  teacher_incentive_per_student: number;
  starts_at?: string | null;
  ends_at?: string | null;
  notes?: string | null;
}

export interface SuperAdminSchoolItem {
  id: string;
  nama: string;
  jenjang: SchoolJenjang;
  npsn?: string | null;
  lokasi?: string | null;
  created_by?: string | null;
  created_at?: string | null;
  teacher_count: number;
  class_count: number;
  student_count: number;
  subscription: SchoolSubscriptionRecord | null;
}

export interface SuperAdminTeacherItem {
  id: string;
  email: string;
  nama_lengkap: string;
  teacher_mode?: "TRIAL" | "JOIN" | null;
  school_id?: string | null;
  school_nama?: string | null;
  school_jenjang?: SchoolJenjang | null;
  is_school_owner?: boolean;
  trial_starts_at?: string | null;
  trial_ends_at?: string | null;
  created_at?: string | null;
  class_count: number;
  student_count: number;
  subscription: TeacherSubscriptionRecord | null;
}

export interface SuperAdminGuardianItem {
  id: string;
  email: string;
  nama_lengkap: string;
  school_id?: string | null;
  school_nama?: string | null;
  school_jenjang?: SchoolJenjang | null;
  created_at?: string | null;
}

export interface SuperAdminActivityDays {
  SENIN: number;
  SELASA: number;
  RABU: number;
  KAMIS: number;
  JUMAT: number;
  SABTU: number;
}

export interface SuperAdminUserTrafficDays extends SuperAdminActivityDays {
  MINGGU: number;
}

export interface SuperAdminAttendanceRaw {
  total: number;
  hadir: number;
  terlambat: number;
  sakit_izin: number;
  alpa: number;
}

export interface SuperAdminAuditLogItem {
  id: string;
  target_type: "TEACHER" | "SCHOOL";
  target_id: string;
  action: string;
  detail: Record<string, unknown>;
  created_at: string;
}

export interface SuperAdminOverviewPayload {
  counts: {
    total_guardians: number;
    total_classes: number;
    total_students: number;
    active_cbt_exams: number;
    total_cbt_exams?: number;
    total_cbt_attempts?: number;
    sessions_today: number;
    total_sessions?: number;
    active_users_today?: number;
    active_users_30d?: number;
  };
  activity_days?: SuperAdminActivityDays;
  user_traffic_days?: SuperAdminUserTrafficDays;
  attendance_summary?: SuperAdminAttendanceRaw;
  schools: SuperAdminSchoolItem[];
  teachers: SuperAdminTeacherItem[];
  guardians?: SuperAdminGuardianItem[];
  audit_logs: SuperAdminAuditLogItem[];
}

export type EffectiveTeacherPlanCode =
  | "SUSPENDED"
  | "SCHOOL_SPONSORED"
  | "GURU_AI"
  | "GURU_PRO"
  | "TRIAL_ACTIVE"
  | "TRIAL_EXPIRED"
  | "FREE_LIMITED";

export interface EffectiveTeacherPlan {
  code: EffectiveTeacherPlanCode;
  label: string;
  badgeClass: string;
  isPaidOrActive: boolean;
  daysRemaining: number;
  monthlyPrice: number;
}

export const GURU_PRO_MONTHLY_PRICE = 20000;

export const TEACHER_PLAN_PRESETS: Array<{
  tier: TeacherPlanTier;
  label: string;
  defaultPrice: number;
  description: string;
}> = [
  {
    tier: "GURU_PRO",
    label: "Guru Pro",
    defaultPrice: GURU_PRO_MONTHLY_PRICE,
    description:
      "Setara segelas kopi: kelas & siswa tanpa batas, presensi WA, CBT ujian online, buku nilai & ekspor leger.",
  },
  {
    tier: "FREE_LIMITED",
    label: "Gratis Terbatas",
    defaultPrice: 0,
    description: "Akses dasar baca data setelah masa uji coba berakhir.",
  },
];

export const SCHOOL_PLAN_PRESETS: Array<{
  tier: SchoolPlanTier;
  label: string;
  defaultPricePerStudent: number;
  defaultIncentivePerStudent: number;
  description: string;
}> = [
  {
    tier: "FREE",
    label: "Sekolah Gratis / Uji Coba",
    defaultPricePerStudent: 0,
    defaultIncentivePerStudent: 0,
    description: "Belum memiliki lisensi sekolah terpadu.",
  },
  {
    tier: "SCHOOL_REGULAR",
    label: "Sekolah Hemat",
    defaultPricePerStudent: 5000,
    defaultIncentivePerStudent: 0,
    description: "Seluruh guru sekolah otomatis Pro, tanpa dana insentif tambahan.",
  },
  {
    tier: "SCHOOL_PREMIUM",
    label: "Sekolah Penuh + Insentif Guru",
    defaultPricePerStudent: 15000,
    defaultIncentivePerStudent: 3000,
    description: "Layanan penuh siswa & guru + alokasi Rp 3.000/siswa kembali ke guru.",
  },
];

const VALID_JENJANG = new Set<SchoolJenjang>(["SD", "SMP", "SMA", "SMK", "UMUM"]);

/**
 * Formats an integer amount into Indonesian Rupiah display.
 */
export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `Rp ${safe.toLocaleString("id-ID")}`;
}

function isFutureDate(iso: string | null | undefined, now: Date): boolean {
  if (!iso) return true;
  const ms = new Date(iso).getTime();
  return Number.isFinite(ms) && ms > now.getTime();
}

/**
 * Resolves a teacher's effective SaaS plan by combining suspension, active school license,
 * direct paid plan, and 30-day trial status.
 */
export function resolveEffectiveTeacherPlan(params: {
  teacherMode?: "TRIAL" | "JOIN" | null;
  trialEndsAt?: string | null;
  teacherSub?: TeacherSubscriptionRecord | null;
  schoolSub?: SchoolSubscriptionRecord | null;
  now?: Date;
}): EffectiveTeacherPlan {
  const now = params.now ?? new Date();
  const tSub = params.teacherSub;
  const sSub = params.schoolSub;

  if (tSub?.status === "SUSPENDED") {
    return {
      code: "SUSPENDED",
      label: "Dinonaktifkan",
      badgeClass:
        "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800",
      isPaidOrActive: false,
      daysRemaining: 0,
      monthlyPrice: 0,
    };
  }

  const schoolHasActiveLicense =
    sSub &&
    sSub.plan_tier !== "FREE" &&
    sSub.status === "ACTIVE" &&
    isFutureDate(sSub.ends_at, now);

  if (schoolHasActiveLicense) {
    return {
      code: "SCHOOL_SPONSORED",
      label: "Lisensi Sekolah (Pro)",
      badgeClass:
        "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800",
      isPaidOrActive: true,
      daysRemaining: calculateTrialStatus(sSub.ends_at, now).daysRemaining,
      monthlyPrice: 0,
    };
  }

  if (tSub && tSub.status === "ACTIVE" && isFutureDate(tSub.ends_at, now)) {
    if (tSub.plan_tier === "GURU_AI") {
      return {
        code: "GURU_AI",
        label: "Guru Pintar AI",
        badgeClass:
          "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800",
        isPaidOrActive: true,
        daysRemaining: calculateTrialStatus(tSub.ends_at, now).daysRemaining,
        monthlyPrice: tSub.monthly_price || 35000,
      };
    }

    if (tSub.plan_tier === "GURU_PRO") {
      return {
        code: "GURU_PRO",
        label: "Guru Pro",
        badgeClass:
          "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
        isPaidOrActive: true,
        daysRemaining: calculateTrialStatus(tSub.ends_at, now).daysRemaining,
        monthlyPrice: tSub.monthly_price || GURU_PRO_MONTHLY_PRICE,
      };
    }

    if (tSub.plan_tier === "FREE_LIMITED") {
      return {
        code: "FREE_LIMITED",
        label: "Gratis Terbatas",
        badgeClass:
          "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
        isPaidOrActive: false,
        daysRemaining: 0,
        monthlyPrice: 0,
      };
    }
  }

  const effectiveTrialEnd =
    tSub?.plan_tier === "TRIAL" && tSub.ends_at ? tSub.ends_at : params.trialEndsAt;
  const trialStatus = calculateTrialStatus(effectiveTrialEnd, now);

  if (trialStatus.isActive) {
    return {
      code: "TRIAL_ACTIVE",
      label: `Trial (${trialStatus.daysRemaining} hr)`,
      badgeClass:
        "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800",
      isPaidOrActive: true,
      daysRemaining: trialStatus.daysRemaining,
      monthlyPrice: 0,
    };
  }

  if (params.teacherMode === "TRIAL" || effectiveTrialEnd) {
    return {
      code: "TRIAL_EXPIRED",
      label: "Trial Habis",
      badgeClass:
        "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
      isPaidOrActive: false,
      daysRemaining: 0,
      monthlyPrice: 0,
    };
  }

  return {
    code: "FREE_LIMITED",
    label: "Gratis Terbatas",
    badgeClass:
      "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
    isPaidOrActive: false,
    daysRemaining: 0,
    monthlyPrice: 0,
  };
}

/**
 * Computes monthly school license billing, teacher incentive allocation, and net platform revenue.
 */
export function calculateSchoolBillingSummary(params: {
  planTier: SchoolPlanTier;
  seatCount: number;
  pricePerStudent: number;
  teacherIncentivePerStudent: number;
}): {
  grossMonthly: number;
  teacherIncentivePool: number;
  netPlatformRevenue: number;
} {
  if (params.planTier === "FREE") {
    return { grossMonthly: 0, teacherIncentivePool: 0, netPlatformRevenue: 0 };
  }
  const seats = Math.max(0, Math.round(params.seatCount));
  const price = Math.max(0, Math.round(params.pricePerStudent));
  const incentive = Math.min(price, Math.max(0, Math.round(params.teacherIncentivePerStudent)));
  const grossMonthly = seats * price;
  const teacherIncentivePool = seats * incentive;
  return {
    grossMonthly,
    teacherIncentivePool,
    netPlatformRevenue: Math.max(0, grossMonthly - teacherIncentivePool),
  };
}

export interface SaasOverviewMetrics {
  totalSchools: number;
  licensedSchoolsCount: number;
  totalTeachers: number;
  totalGuardians: number;
  totalClasses: number;
  totalStudents: number;
  activeCbtExams: number;
  sessionsToday: number;
  trialActiveCount: number;
  trialExpiredCount: number;
  paidTeachersCount: number;
  schoolSponsoredTeachersCount: number;
  suspendedCount: number;
  estimatedTeacherMrr: number;
  estimatedSchoolMrr: number;
  estimatedTotalMrr: number;
  totalTeacherIncentivePool: number;
  expiringSoonTeachers: Array<{
    teacher: SuperAdminTeacherItem;
    effective: EffectiveTeacherPlan;
  }>;
}

/**
 * Aggregates SaaS growth, subscription conversion, MRR, and expiring trials for Super Admin KPI cards.
 */
export function computeSaasOverviewMetrics(
  payload: Omit<SuperAdminOverviewPayload, "audit_logs"> & { now?: Date }
): SaasOverviewMetrics {
  const now = payload.now ?? new Date();
  const schoolSubMap = new Map(
    payload.schools.map((s) => [s.id, s.subscription])
  );

  let licensedSchoolsCount = 0;
  let estimatedSchoolMrr = 0;
  let totalTeacherIncentivePool = 0;

  for (const school of payload.schools) {
    const sub = school.subscription;
    if (sub && sub.plan_tier !== "FREE" && sub.status === "ACTIVE" && isFutureDate(sub.ends_at, now)) {
      licensedSchoolsCount += 1;
      const seats = sub.seat_limit && sub.seat_limit > 0 ? sub.seat_limit : school.student_count;
      const bill = calculateSchoolBillingSummary({
        planTier: sub.plan_tier,
        seatCount: seats,
        pricePerStudent: sub.price_per_student,
        teacherIncentivePerStudent: sub.teacher_incentive_per_student,
      });
      estimatedSchoolMrr += bill.grossMonthly;
      totalTeacherIncentivePool += bill.teacherIncentivePool;
    }
  }

  let trialActiveCount = 0;
  let trialExpiredCount = 0;
  let paidTeachersCount = 0;
  let schoolSponsoredTeachersCount = 0;
  let suspendedCount = 0;
  let estimatedTeacherMrr = 0;
  const expiringSoonTeachers: Array<{
    teacher: SuperAdminTeacherItem;
    effective: EffectiveTeacherPlan;
  }> = [];

  for (const teacher of payload.teachers) {
    const schoolSub = teacher.school_id ? schoolSubMap.get(teacher.school_id) ?? null : null;
    const effective = resolveEffectiveTeacherPlan({
      teacherMode: teacher.teacher_mode,
      trialEndsAt: teacher.trial_ends_at,
      teacherSub: teacher.subscription,
      schoolSub,
      now,
    });

    if (effective.code === "SUSPENDED") suspendedCount += 1;
    else if (effective.code === "SCHOOL_SPONSORED") schoolSponsoredTeachersCount += 1;
    else if (effective.code === "GURU_PRO" || effective.code === "GURU_AI") {
      paidTeachersCount += 1;
      estimatedTeacherMrr += effective.monthlyPrice;
    } else if (effective.code === "TRIAL_ACTIVE") {
      trialActiveCount += 1;
      if (effective.daysRemaining <= 5) {
        expiringSoonTeachers.push({ teacher, effective });
      }
    } else if (effective.code === "TRIAL_EXPIRED") {
      trialExpiredCount += 1;
      expiringSoonTeachers.push({ teacher, effective });
    }
  }

  expiringSoonTeachers.sort((a, b) => a.effective.daysRemaining - b.effective.daysRemaining);

  return {
    totalSchools: payload.schools.length,
    licensedSchoolsCount,
    totalTeachers: payload.teachers.length,
    totalGuardians: payload.counts.total_guardians,
    totalClasses: payload.counts.total_classes,
    totalStudents: payload.counts.total_students,
    activeCbtExams: payload.counts.active_cbt_exams,
    sessionsToday: payload.counts.sessions_today,
    trialActiveCount,
    trialExpiredCount,
    paidTeachersCount,
    schoolSponsoredTeachersCount,
    suspendedCount,
    estimatedTeacherMrr,
    estimatedSchoolMrr,
    estimatedTotalMrr: estimatedTeacherMrr + estimatedSchoolMrr,
    totalTeacherIncentivePool,
    expiringSoonTeachers,
  };
}

/**
 * Validates school metadata updates triggered by Super Admin.
 */
export function validateSchoolEditInput(input: {
  nama: string;
  jenjang: SchoolJenjang;
}): { valid: boolean; error: string | null } {
  if (input.nama.trim().length < 2) {
    return { valid: false, error: "Nama sekolah minimal 2 karakter." };
  }
  if (!VALID_JENJANG.has(input.jenjang)) {
    return { valid: false, error: "Jenjang sekolah tidak valid." };
  }
  return { valid: true, error: null };
}

/**
 * Exports Super Admin teacher & subscription directory as a formula-safe UTF-8 CSV.
 */
export function buildSuperAdminTeachersCsv(
  teachers: SuperAdminTeacherItem[],
  schools: SuperAdminSchoolItem[] = []
): string {
  const schoolSubMap = new Map(schools.map((s) => [s.id, s.subscription]));
  const headers = [
    "No",
    "Nama Guru",
    "Email",
    "Sekolah",
    "Paket Efektif",
    "Sisa Hari",
    "Harga Bulanan",
    "Jumlah Kelas",
    "Jumlah Siswa",
  ];

  const rows = teachers.map((teacher, idx) => {
    const schoolSub = teacher.school_id ? schoolSubMap.get(teacher.school_id) ?? null : null;
    const effective = resolveEffectiveTeacherPlan({
      teacherMode: teacher.teacher_mode,
      trialEndsAt: teacher.trial_ends_at,
      teacherSub: teacher.subscription,
      schoolSub,
    });

    return [
      idx + 1,
      teacher.nama_lengkap,
      teacher.email,
      teacher.school_nama ?? "Mandiri",
      effective.label,
      effective.daysRemaining,
      effective.monthlyPrice,
      teacher.class_count,
      teacher.student_count,
    ]
      .map(escapeCsvCell)
      .join(",");
  });

  return "\uFEFF" + [headers.map(escapeCsvCell).join(","), ...rows].join("\n");
}

export interface PlatformAttendanceMetrics {
  total: number;
  hadirPlusTerlambat: number;
  sakitIzin: number;
  alpa: number;
  hadirRate: number | null;
  sakitIzinRate: number | null;
  alpaRate: number | null;
}

/**
 * Computes honest platform-wide student attendance rates (returning null when 0 records exist).
 */
export function computePlatformAttendanceSummary(
  raw?: Partial<SuperAdminAttendanceRaw> | null
): PlatformAttendanceMetrics {
  const total = Math.max(0, Number(raw?.total ?? 0));
  const hadir = Math.max(0, Number(raw?.hadir ?? 0));
  const terlambat = Math.max(0, Number(raw?.terlambat ?? 0));
  const sakitIzin = Math.max(0, Number(raw?.sakit_izin ?? 0));
  const alpa = Math.max(0, Number(raw?.alpa ?? 0));
  const hadirPlusTerlambat = hadir + terlambat;

  if (total === 0) {
    return {
      total: 0,
      hadirPlusTerlambat: 0,
      sakitIzin: 0,
      alpa: 0,
      hadirRate: null,
      sakitIzinRate: null,
      alpaRate: null,
    };
  }

  return {
    total,
    hadirPlusTerlambat,
    sakitIzin,
    alpa,
    hadirRate: Math.round((hadirPlusTerlambat / total) * 1000) / 10,
    sakitIzinRate: Math.round((sakitIzin / total) * 1000) / 10,
    alpaRate: Math.round((alpa / total) * 1000) / 10,
  };
}

export interface WeeklyKbmPoint {
  day: string;
  count: number;
  x: number;
  y: number;
}

/**
 * Builds Monday–Saturday KBM activity coordinates and peak-day summary for SVG wave chart.
 */
export function computeWeeklyKbmAnalytics(
  days?: Partial<SuperAdminActivityDays> | null
): {
  totalSessions: number;
  peakDayLabel: string;
  points: WeeklyKbmPoint[];
} {
  const entries: Array<{ day: string; count: number }> = [
    { day: "Senin", count: Math.max(0, Number(days?.SENIN ?? 0)) },
    { day: "Selasa", count: Math.max(0, Number(days?.SELASA ?? 0)) },
    { day: "Rabu", count: Math.max(0, Number(days?.RABU ?? 0)) },
    { day: "Kamis", count: Math.max(0, Number(days?.KAMIS ?? 0)) },
    { day: "Jumat", count: Math.max(0, Number(days?.JUMAT ?? 0)) },
    { day: "Sabtu", count: Math.max(0, Number(days?.SABTU ?? 0)) },
  ];

  const totalSessions = entries.reduce((acc, e) => acc + e.count, 0);
  const maxCount = Math.max(...entries.map((e) => e.count), 1);
  const xCoords = [35, 120, 205, 295, 385, 465];

  const points: WeeklyKbmPoint[] = entries.map((e, idx) => ({
    day: e.day,
    count: e.count,
    x: xCoords[idx],
    y: Math.round(105 - (e.count / maxCount) * 80),
  }));

  if (totalSessions === 0) {
    return { totalSessions: 0, peakDayLabel: "Belum Ada Sesi", points };
  }

  const topCount = Math.max(...entries.map((e) => e.count));
  const peakDays = entries.filter((e) => e.count === topCount).map((e) => e.day);
  return {
    totalSessions,
    peakDayLabel: peakDays.join(" & "),
    points,
  };
}

/**
 * Safety guard preventing accidental deletion or merge-removal of an actively licensed paid school.
 */
export function canDeleteOrMergeSchool(school: SuperAdminSchoolItem): {
  allowed: boolean;
  reason: string | null;
} {
  const sub = school.subscription;
  if (sub && sub.plan_tier !== "FREE" && sub.status === "ACTIVE") {
    return {
      allowed: false,
      reason:
        "Sekolah dengan lisensi berbayar aktif tidak dapat dihapus atau digabung sebagai sekolah asal. Nonaktifkan/akhiri lisensi terlebih dahulu.",
    };
  }
  return { allowed: true, reason: null };
}

/**
 * Formats an audit log record into a concise human-readable Indonesian description.
 */
export function formatAuditLogSummary(log: SuperAdminAuditLogItem): string {
  const d = log.detail || {};
  switch (log.action) {
    case "EXTEND_TRIAL":
      return `Perpanjangan masa uji coba +${String(d.days ?? 30)} hari.`;
    case "UPDATE_TEACHER_PLAN": {
      const tier = String(d.plan_tier ?? "");
      const tierLabel =
        tier === "GURU_AI"
          ? "Guru Pintar AI"
          : tier === "GURU_PRO"
            ? "Guru Pro"
            : tier === "FREE_LIMITED"
              ? "Gratis Terbatas"
              : tier;
      const status = String(d.status ?? "ACTIVE");
      return `Paket diubah ke ${tierLabel} (Status: ${status}).`;
    }
    case "UPDATE_SCHOOL_LICENSE": {
      const tier = String(d.plan_tier ?? "");
      const tierLabel =
        tier === "SCHOOL_PREMIUM"
          ? "Sekolah Penuh + Insentif Guru"
          : tier === "SCHOOL_REGULAR"
            ? "Sekolah Hemat"
            : "Gratis";
      const seats = d.seat_limit ? ` • Kuota ${String(d.seat_limit)} siswa` : "";
      return `Lisensi ${tierLabel}${seats} (Status: ${String(d.status ?? "ACTIVE")}).`;
    }
    case "CREATE_SCHOOL":
      return `Mendaftarkan sekolah baru "${String(d.nama ?? "-")}" (${String(d.jenjang ?? "-")}).`;
    case "EDIT_SCHOOL":
      return `Memperbarui profil sekolah "${String(d.nama ?? "-")}" (${String(d.jenjang ?? "-")}).`;
    case "TOGGLE_SCHOOL_STATUS":
      return `Mengubah status operasional sekolah menjadi ${String(d.status ?? "-")}.`;
    case "MERGE_SCHOOL":
      return `Menggabungkan "${String(d.source_name ?? "-")}" ke "${String(d.target_name ?? "-")}" (${String(d.moved_profiles ?? 0)} akun, ${String(d.moved_classes ?? 0)} kelas).`;
    default:
      return `${log.action}`;
  }
}

/**
 * Checks whether an effective teacher plan code represents a paid or school-sponsored plan
 * (so trial upgrade prompts in the teacher sidebar and dashboard should be hidden).
 */
export function isTeacherPaidPlanCode(
  code?: EffectiveTeacherPlanCode | null
): boolean {
  return code === "GURU_PRO" || code === "GURU_AI" || code === "SCHOOL_SPONSORED";
}

/**
 * Resolves a human-readable Indonesian label for a school subscription plan.
 */
export function resolveSchoolPlanLabel(
  subscription?: SchoolSubscriptionRecord | null
): string {
  if (!subscription) return "Gratis / Uji Coba";
  if (subscription.status === "SUSPENDED") return "Ditangguhkan";
  if (subscription.plan_tier === "SCHOOL_PREMIUM") return "Sekolah Penuh + Insentif Guru";
  if (subscription.plan_tier === "SCHOOL_REGULAR") return "Sekolah Hemat";
  return "Gratis / Uji Coba";
}

export interface SchoolAttentionItem {
  school: SuperAdminSchoolItem;
  reason: "Ditangguhkan" | "Paket Kedaluwarsa";
}

/**
 * Identifies schools that are suspended or whose paid license has expired.
 */
export function getSchoolsNeedingAttention(
  schools: SuperAdminSchoolItem[],
  now: Date = new Date()
): SchoolAttentionItem[] {
  const results: SchoolAttentionItem[] = [];
  for (const school of schools) {
    const sub = school.subscription;
    if (!sub) continue;
    if (sub.status === "SUSPENDED") {
      results.push({ school, reason: "Ditangguhkan" });
      continue;
    }
    const isPaid = sub.plan_tier !== "FREE";
    const isExpired =
      isPaid && (sub.status === "EXPIRED" || !isFutureDate(sub.ends_at, now));
    if (isExpired) {
      results.push({ school, reason: "Paket Kedaluwarsa" });
    }
  }
  return results;
}

/**
 * Builds a single-sentence plain-Indonesian status summary for the Super Admin header.
 */
export function buildSuperAdminStatusSummary(params: {
  totalSchools: number;
  totalTeachers: number;
  followUpTeachersCount: number;
  followUpSchoolsCount: number;
}): string {
  const attentionTotal = params.followUpTeachersCount + params.followUpSchoolsCount;
  if (attentionTotal > 0) {
    return `Saat ini ada ${params.totalSchools} sekolah terdaftar, ${params.totalTeachers} guru aktif, dan ${attentionTotal} akun/sekolah perlu dicek.`;
  }
  return `Saat ini ada ${params.totalSchools} sekolah terdaftar dan ${params.totalTeachers} guru aktif — semuanya berjalan normal.`;
}

/**
 * Paginates audit log items with safe page clamping.
 */
export function paginateAuditLogs(
  logs: SuperAdminAuditLogItem[],
  requestedPage: number,
  pageSize = 5
): {
  items: SuperAdminAuditLogItem[];
  page: number;
  totalPages: number;
  totalItems: number;
} {
  const safeSize = Math.max(1, Math.floor(pageSize));
  const totalItems = logs.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safeSize));
  const page = Math.min(Math.max(1, Math.floor(requestedPage) || 1), totalPages);
  const start = (page - 1) * safeSize;
  return {
    items: logs.slice(start, start + safeSize),
    page,
    totalPages,
    totalItems,
  };
}

/**
 * Collects teacher membership and effective plan details for a single school inspection view.
 */
export function getSchoolDetailInspectSummary(
  school: SuperAdminSchoolItem,
  teachers: SuperAdminTeacherItem[],
  now: Date = new Date()
): {
  school: SuperAdminSchoolItem;
  planLabel: string;
  teachers: Array<{
    teacher: SuperAdminTeacherItem;
    effective: EffectiveTeacherPlan;
  }>;
} {
  const schoolTeachers = teachers
    .filter((t) => t.school_id === school.id)
    .map((teacher) => ({
      teacher,
      effective: resolveEffectiveTeacherPlan({
        teacherMode: teacher.teacher_mode,
        trialEndsAt: teacher.trial_ends_at,
        teacherSub: teacher.subscription,
        schoolSub: school.subscription,
        now,
      }),
    }));

  return {
    school,
    planLabel: resolveSchoolPlanLabel(school.subscription),
    teachers: schoolTeachers,
  };
}

export interface WeeklyKbmBarItem {
  day: string;
  shortDay: string;
  count: number;
  heightPercent: number;
}

/**
 * Computes Monday–Saturday mini bar chart heights (0–100%) for the V4-style platform summary card.
 */
export function computeWeeklyKbmBarItems(
  days?: Partial<SuperAdminActivityDays> | null
): WeeklyKbmBarItem[] {
  const entries = [
    { day: "Senin", shortDay: "Sen", count: Math.max(0, Number(days?.SENIN ?? 0)) },
    { day: "Selasa", shortDay: "Sel", count: Math.max(0, Number(days?.SELASA ?? 0)) },
    { day: "Rabu", shortDay: "Rab", count: Math.max(0, Number(days?.RABU ?? 0)) },
    { day: "Kamis", shortDay: "Kam", count: Math.max(0, Number(days?.KAMIS ?? 0)) },
    { day: "Jumat", shortDay: "Jum", count: Math.max(0, Number(days?.JUMAT ?? 0)) },
    { day: "Sabtu", shortDay: "Sab", count: Math.max(0, Number(days?.SABTU ?? 0)) },
  ];
  const max = Math.max(...entries.map((e) => e.count), 0);
  return entries.map((e) => ({
    ...e,
    heightPercent: max > 0 && e.count > 0 ? Math.max(14, Math.round((e.count / max) * 100)) : 0,
  }));
}

/**
 * Filters audit logs by target category (ALL, SCHOOL, or TEACHER).
 */
export function filterAuditLogsByTarget(
  logs: SuperAdminAuditLogItem[],
  targetType: "ALL" | "SCHOOL" | "TEACHER"
): SuperAdminAuditLogItem[] {
  if (targetType === "ALL") return logs;
  return logs.filter((log) => log.target_type === targetType);
}

export interface UserTrafficWavePoint {
  day: string;
  shortDay: string;
  count: number;
  x: number;
  y: number;
  isPeak: boolean;
}

/**
 * Computes Monday–Sunday active user traffic curve points and highlights the busiest day(s).
 */
export function computeUserTrafficAnalytics(
  days?: Partial<SuperAdminUserTrafficDays> | null
): {
  totalTraffic: number;
  peakCount: number;
  peakDayLabel: string;
  points: UserTrafficWavePoint[];
} {
  const entries = [
    { day: "Senin", shortDay: "Sen", count: Math.max(0, Number(days?.SENIN ?? 0)) },
    { day: "Selasa", shortDay: "Sel", count: Math.max(0, Number(days?.SELASA ?? 0)) },
    { day: "Rabu", shortDay: "Rab", count: Math.max(0, Number(days?.RABU ?? 0)) },
    { day: "Kamis", shortDay: "Kam", count: Math.max(0, Number(days?.KAMIS ?? 0)) },
    { day: "Jumat", shortDay: "Jum", count: Math.max(0, Number(days?.JUMAT ?? 0)) },
    { day: "Sabtu", shortDay: "Sab", count: Math.max(0, Number(days?.SABTU ?? 0)) },
    { day: "Minggu", shortDay: "Min", count: Math.max(0, Number(days?.MINGGU ?? 0)) },
  ];

  const totalTraffic = entries.reduce((acc, e) => acc + e.count, 0);
  const topCount = totalTraffic > 0 ? Math.max(...entries.map((e) => e.count)) : 0;
  const maxForScale = Math.max(topCount, 1);
  const xCoords = [32, 105, 178, 250, 322, 395, 468];

  const points: UserTrafficWavePoint[] = entries.map((e, idx) => ({
    day: e.day,
    shortDay: e.shortDay,
    count: e.count,
    x: xCoords[idx],
    y: Math.round(105 - (e.count / maxForScale) * 80),
    isPeak: topCount > 0 && e.count === topCount,
  }));

  if (totalTraffic === 0) {
    return {
      totalTraffic: 0,
      peakCount: 0,
      peakDayLabel: "Belum Ada Data",
      points,
    };
  }

  const peakDays = entries.filter((e) => e.count === topCount).map((e) => e.day);
  return {
    totalTraffic,
    peakCount: topCount,
    peakDayLabel: peakDays.join(" & "),
    points,
  };
}
