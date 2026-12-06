"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  getAvatarPreset,
  validateOnboardingWizardPayload,
  type OnboardingWizardPayload,
} from "@/lib/teacher/onboarding-wizard";

const WORKSPACE_PATHS = [
  "/dashboard",
  "/kelas-saya",
  "/jadwal-saya",
  "/data-siswa",
  "/profil",
] as const;

function revalidateAllWorkspacePaths() {
  for (const path of WORKSPACE_PATHS) {
    revalidatePath(path);
  }
}

/**
 * Invalidates cached workspace route payloads after authenticated profile,
 * class, or student mutations so prefetched client routes stay up to date.
 */
export async function revalidateWorkspaceRoutes(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return;
  revalidateAllWorkspacePaths();
}

export interface OnboardingActionResult {
  ok: boolean;
  error: string | null;
}

/**
 * Saves avatar, optional school/jenjang workspace, and first class in one fast request.
 */
export async function completeTeacherOnboardingAction(
  payload: OnboardingWizardPayload
): Promise<OnboardingActionResult> {
  const validation = validateOnboardingWizardPayload(payload);
  if (!validation.valid) {
    return { ok: false, error: validation.error || "Data persiapan belum lengkap." };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Layanan Supabase belum dikonfigurasi." };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Sesi Anda telah berakhir. Silakan masuk ulang." };
  }

  const { data: profile, error: profileReadError } = await supabase
    .from("profiles")
    .select("id, role, school_id")
    .eq("id", user.id)
    .maybeSingle();

  if (profileReadError || !profile) {
    return { ok: false, error: "Profil pengguna tidak ditemukan." };
  }

  let resolvedSchoolId: string | null = profile.school_id ?? null;

  if (!resolvedSchoolId) {
    const { data: createdSchool, error: schoolError } = await supabase
      .from("schools")
      .insert({
        nama: payload.teachingPlaceName.trim(),
        jenjang: payload.jenjang,
        created_by: user.id,
      })
      .select("id")
      .single();

    if (schoolError || !createdSchool) {
      return {
        ok: false,
        error: schoolError?.message || "Gagal menyimpan tempat mengajar.",
      };
    }

    resolvedSchoolId = createdSchool.id;
  }

  const normalizedAvatar = getAvatarPreset(payload.avatarId).id;

  const [profileUpdateRes, classInsertRes] = await Promise.all([
    supabase
      .from("profiles")
      .update({
        avatar_id: normalizedAvatar,
        school_id: resolvedSchoolId,
        onboarding_completed_at: new Date().toISOString(),
      })
      .eq("id", user.id),
    supabase.from("classes").insert({
      teacher_id: user.id,
      school_id: resolvedSchoolId,
      nama_kelas: payload.namaKelas.trim(),
      mata_pelajaran: payload.mataPelajaran.trim(),
      tingkat: payload.tingkat.trim() || null,
      tahun_ajaran: "2026/2027",
      jp_per_minggu: payload.jpPerMinggu ?? 2,
      menit_per_jp: payload.menitPerJp ?? 45,
    }),
  ]);

  if (profileUpdateRes.error) {
    return {
      ok: false,
      error: profileUpdateRes.error.message || "Gagal memperbarui profil guru.",
    };
  }

  if (classInsertRes.error) {
    return {
      ok: false,
      error: classInsertRes.error.message || "Gagal membuat kelas pertama.",
    };
  }

  revalidateAllWorkspacePaths();
  return { ok: true, error: null };
}

/**
 * Marks teacher onboarding as skipped/completed and optionally saves avatar selection.
 */
export async function skipTeacherOnboardingAction(input?: {
  avatarId?: string;
}): Promise<OnboardingActionResult> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Layanan Supabase belum dikonfigurasi." };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Sesi Anda telah berakhir." };
  }

  const updates: { onboarding_completed_at: string; avatar_id?: string } = {
    onboarding_completed_at: new Date().toISOString(),
  };

  if (input?.avatarId) {
    updates.avatar_id = getAvatarPreset(input.avatarId).id;
  }

  const { error } = await supabase
    .from("profiles")
    .update(updates)
    .eq("id", user.id);

  if (error) {
    return { ok: false, error: error.message || "Gagal menyimpan status persiapan." };
  }

  revalidateAllWorkspacePaths();
  return { ok: true, error: null };
}
