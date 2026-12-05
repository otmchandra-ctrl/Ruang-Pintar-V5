export type OnboardingRole = "TEACHER" | "GUARDIAN";
export type OnboardingTeacherMode = "TRIAL" | "JOIN";

export interface TrialStatus {
  isActive: boolean;
  daysRemaining: number;
}

export interface ProfileInsertInput {
  userId: string;
  email: string;
  namaLengkap: string;
  role: OnboardingRole;
  teacherMode: OnboardingTeacherMode;
  schoolId: string | null;
  now?: Date;
}

export interface ProfileInsertPayload {
  id: string;
  email: string;
  nama_lengkap: string;
  role: OnboardingRole;
  teacher_mode: OnboardingTeacherMode | null;
  school_id: string | null;
  trial_starts_at: string | null;
  trial_ends_at: string | null;
}

const TRIAL_DURATION_DAYS = 30;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Calculates remaining days for a 30-day teacher trial window.
 */
export function calculateTrialStatus(
  trialEndsAtIso: string | null | undefined,
  now: Date = new Date()
): TrialStatus {
  if (!trialEndsAtIso) {
    return { isActive: false, daysRemaining: 0 };
  }

  const endsMs = new Date(trialEndsAtIso).getTime();
  if (!Number.isFinite(endsMs)) {
    return { isActive: false, daysRemaining: 0 };
  }

  const diffMs = endsMs - now.getTime();
  if (diffMs <= 0) {
    return { isActive: false, daysRemaining: 0 };
  }

  return {
    isActive: true,
    daysRemaining: Math.ceil(diffMs / MS_PER_DAY),
  };
}

/**
 * Builds the normalized payload inserted into public.profiles.
 */
export function buildProfileInsertPayload(input: ProfileInsertInput): ProfileInsertPayload {
  const now = input.now ?? new Date();
  const isTeacher = input.role === "TEACHER";
  const isTrial = isTeacher && input.teacherMode === "TRIAL";

  const trialStartsAt = isTrial ? now.toISOString() : null;
  const trialEndsAt = isTrial
    ? new Date(now.getTime() + TRIAL_DURATION_DAYS * MS_PER_DAY).toISOString()
    : null;

  return {
    id: input.userId,
    email: input.email.trim().toLowerCase(),
    nama_lengkap: input.namaLengkap.trim(),
    role: input.role,
    teacher_mode: isTeacher ? input.teacherMode : null,
    school_id: input.schoolId,
    trial_starts_at: trialStartsAt,
    trial_ends_at: trialEndsAt,
  };
}
