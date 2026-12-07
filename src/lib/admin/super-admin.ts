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
  trial_starts_at?: string | null;
  trial_ends_at?: string | null;
  created_at?: string | null;
  class_count: number;
  student_count: number;
  subscription: TeacherSubscriptionRecord | null;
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
    sessions_today: number;
  };
  schools: SuperAdminSchoolItem[];
  teachers: SuperAdminTeacherItem[];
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

export const TEACHER_PLAN_PRESETS: Array<{
  tier: TeacherPlanTier;
  label: string;
  defaultPrice: number;
  description: string;
}> = [
  {
    tier: "GURU_PRO",
    label: "Guru Pro",
    defaultPrice: 15000,
    description: "Kelas & siswa tanpa batas, CBT, buku nilai & ekspor leger.",
  },
  {
    tier: "GURU_AI",
    label: "Guru Pintar AI",
    defaultPrice: 35000,
    description: "Semua fitur Guru Pro + Asisten AI pembuat soal, LKPD & materi CP.",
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
        monthlyPrice: tSub.monthly_price || 15000,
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
