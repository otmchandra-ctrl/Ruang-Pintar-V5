import type { SupabaseClient, User } from "@supabase/supabase-js";
import { buildProfileInsertPayload, type OnboardingRole, type OnboardingTeacherMode } from "./onboarding";
import type { SchoolChoiceInput, SchoolJenjang } from "./validation";

export interface SchoolRecord {
  id: string;
  nama: string;
  jenjang: SchoolJenjang;
  npsn: string | null;
  lokasi: string | null;
}

export interface UserProfileWithSchool {
  id: string;
  email: string;
  nama_lengkap: string;
  role: OnboardingRole;
  teacher_mode: OnboardingTeacherMode | null;
  school_id: string | null;
  avatar_id: string | null;
  onboarding_completed_at: string | null;
  trial_starts_at: string | null;
  trial_ends_at: string | null;
  school: SchoolRecord | null;
}

export interface OnboardingMetadata {
  onboarding_role?: OnboardingRole;
  onboarding_teacher_mode?: OnboardingTeacherMode;
  onboarding_nama_lengkap?: string;
  onboarding_school_id?: string | null;
  onboarding_new_school_name?: string | null;
  onboarding_new_school_jenjang?: SchoolJenjang | null;
  onboarding_new_school_npsn?: string | null;
}

function normalizeSchoolRelation(
  raw: SchoolRecord | SchoolRecord[] | null | undefined
): SchoolRecord | null {
  if (!raw) return null;
  if (Array.isArray(raw)) return raw[0] ?? null;
  return raw;
}

/**
 * Fetches the authenticated user's profile and joined school record.
 */
export async function fetchUserProfile(
  supabase: SupabaseClient,
  userId: string
): Promise<UserProfileWithSchool | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select(
      "id, email, nama_lengkap, role, teacher_mode, school_id, avatar_id, onboarding_completed_at, trial_starts_at, trial_ends_at, school:schools(id, nama, jenjang, npsn, lokasi)"
    )
    .eq("id", userId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return {
    id: data.id,
    email: data.email,
    nama_lengkap: data.nama_lengkap,
    role: data.role,
    teacher_mode: data.teacher_mode,
    school_id: data.school_id,
    avatar_id: data.avatar_id ?? null,
    onboarding_completed_at: data.onboarding_completed_at ?? null,
    trial_starts_at: data.trial_starts_at,
    trial_ends_at: data.trial_ends_at,
    school: normalizeSchoolRelation(data.school as SchoolRecord | SchoolRecord[] | null),
  };
}

/**
 * Saves school (if creating new) and upserts the user's profile under RLS.
 */
export async function saveOnboardingProfile(
  supabase: SupabaseClient,
  user: User,
  input: {
    namaLengkap: string;
    role: OnboardingRole;
    teacherMode: OnboardingTeacherMode;
    schoolChoice: SchoolChoiceInput | null;
  }
): Promise<{ profile: UserProfileWithSchool | null; error: string | null }> {
  let resolvedSchoolId: string | null = input.schoolChoice?.schoolId?.trim() || null;

  const shouldResolveSchool = input.role === "GUARDIAN" || input.teacherMode === "JOIN";
  if (shouldResolveSchool && !resolvedSchoolId && input.schoolChoice?.newSchoolName) {
    const cleanName = input.schoolChoice.newSchoolName.trim();
    const cleanJenjang = input.schoolChoice.jenjang || "UMUM";
    const cleanNpsn = input.schoolChoice.npsn?.trim() || null;

    const { data: createdSchool, error: schoolError } = await supabase
      .from("schools")
      .insert({
        nama: cleanName,
        jenjang: cleanJenjang,
        npsn: cleanNpsn,
        created_by: user.id,
      })
      .select("id")
      .single();

    if (schoolError || !createdSchool) {
      return {
        profile: null,
        error: schoolError?.message || "Gagal menyimpan data sekolah baru.",
      };
    }

    resolvedSchoolId = createdSchool.id;
  }

  const payload = buildProfileInsertPayload({
    userId: user.id,
    email: user.email || "",
    namaLengkap: input.namaLengkap,
    role: input.role,
    teacherMode: input.teacherMode,
    schoolId: resolvedSchoolId,
  });

  const { error: profileError } = await supabase
    .from("profiles")
    .upsert(payload, { onConflict: "id" });

  if (profileError) {
    return {
      profile: null,
      error: profileError.message || "Gagal menyimpan profil pengguna.",
    };
  }

  const profile = await fetchUserProfile(supabase, user.id);
  return { profile, error: null };
}

/**
 * Ensures a profile exists for the user, provisioning from signup metadata when available.
 */
export async function ensureProfileFromAuthUser(
  supabase: SupabaseClient,
  user: User
): Promise<UserProfileWithSchool | null> {
  const existing = await fetchUserProfile(supabase, user.id);
  if (existing) {
    return existing;
  }

  const meta = (user.user_metadata || {}) as OnboardingMetadata;
  if (meta.onboarding_role !== "TEACHER" && meta.onboarding_role !== "GUARDIAN") {
    return null;
  }

  const namaLengkap =
    meta.onboarding_nama_lengkap?.trim() ||
    (typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name.trim()) ||
    (typeof user.user_metadata?.name === "string" && user.user_metadata.name.trim()) ||
    user.email?.split("@")[0] ||
    "Pengguna Ruang Pintar";

  const teacherMode: OnboardingTeacherMode =
    meta.onboarding_teacher_mode === "JOIN" ? "JOIN" : "TRIAL";

  const schoolChoice: SchoolChoiceInput | null =
    meta.onboarding_school_id || meta.onboarding_new_school_name
      ? {
          schoolId: meta.onboarding_school_id || undefined,
          newSchoolName: meta.onboarding_new_school_name || undefined,
          jenjang: meta.onboarding_new_school_jenjang || "UMUM",
          npsn: meta.onboarding_new_school_npsn || undefined,
        }
      : null;

  const { profile } = await saveOnboardingProfile(supabase, user, {
    namaLengkap,
    role: meta.onboarding_role,
    teacherMode,
    schoolChoice,
  });

  return profile;
}
