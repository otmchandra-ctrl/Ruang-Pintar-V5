"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  getAvatarPreset,
  validateOnboardingWizardPayload,
  type OnboardingWizardPayload,
} from "@/lib/teacher/onboarding-wizard";
import { computeTotalJpFromSessions } from "@/lib/teacher/schedules";
import {
  validateAttendanceSessionInput,
  type AttendanceRecordRow,
  type AttendanceStatus,
  type TeachingSessionRow,
} from "@/lib/teacher/attendance";
import {
  validateMaterialInput,
  type LearningMaterialRow,
  type MaterialStatus,
  type MaterialType,
} from "@/lib/teacher/materials";
import {
  parseScoreInput,
  validateAssessmentInput,
  type AssessmentCategory,
  type AssessmentRow,
  type AssessmentStatus,
  type GradeEntryRow,
} from "@/lib/teacher/grades";

const WORKSPACE_PATHS = [
  "/dashboard",
  "/kelas-saya",
  "/jadwal-saya",
  "/presensi-kelas",
  "/materi",
  "/penilaian",
  "/data-siswa",
  "/profil",
] as const;

function revalidateAllWorkspacePaths() {
  for (const path of WORKSPACE_PATHS) {
    revalidatePath(path);
  }
  revalidatePath("/kelas-saya", "layout");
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
  const resolvedJpPerMinggu = computeTotalJpFromSessions(
    payload.schedules ?? [],
    payload.jpPerMinggu ?? 2
  );

  const [profileUpdateRes, classInsertRes] = await Promise.all([
    supabase
      .from("profiles")
      .update({
        avatar_id: normalizedAvatar,
        school_id: resolvedSchoolId,
        onboarding_completed_at: new Date().toISOString(),
      })
      .eq("id", user.id),
    supabase
      .from("classes")
      .insert({
        teacher_id: user.id,
        school_id: resolvedSchoolId,
        nama_kelas: payload.namaKelas.trim(),
        mata_pelajaran: payload.mataPelajaran.trim(),
        tingkat: payload.tingkat.trim() || null,
        tahun_ajaran: "2026/2027",
        jp_per_minggu: resolvedJpPerMinggu,
        menit_per_jp: payload.menitPerJp ?? 45,
      })
      .select("id")
      .single(),
  ]);

  if (profileUpdateRes.error) {
    return {
      ok: false,
      error: profileUpdateRes.error.message || "Gagal memperbarui profil guru.",
    };
  }

  if (classInsertRes.error || !classInsertRes.data) {
    return {
      ok: false,
      error: classInsertRes.error?.message || "Gagal membuat kelas pertama.",
    };
  }

  const scheduleRows = (payload.schedules ?? []).map((s) => ({
    teacher_id: user.id,
    class_id: classInsertRes.data.id,
    hari: s.hari,
    jam_ke_mulai: s.jamKeMulai,
    jam_ke_selesai: s.jamKeSelesai,
    jam_mulai: s.jamMulai,
    jam_selesai: s.jamSelesai,
    ruangan: s.ruangan?.trim() || null,
  }));

  if (scheduleRows.length > 0) {
    const { error: scheduleInsertError } = await supabase
      .from("teaching_schedules")
      .insert(scheduleRows);

    if (scheduleInsertError) {
      return {
        ok: false,
        error:
          scheduleInsertError.message ||
          "Kelas berhasil dibuat, tetapi gagal menyimpan jadwal mengajar pertama.",
      };
    }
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

export interface SaveAttendancePayload {
  sessionId?: string | null;
  classId: string;
  scheduleId?: string | null;
  tanggal: string;
  jamMulai: string;
  jamSelesai: string;
  topikJurnal?: string | null;
  catatan?: string | null;
  entries: Array<{ studentId: string; status: AttendanceStatus }>;
}

export interface SaveAttendanceResult {
  ok: boolean;
  error: string | null;
  session?: TeachingSessionRow | null;
  records?: AttendanceRecordRow[];
}

/**
 * Saves or updates a KBM session/journal and its per-student attendance statuses under RLS.
 */
export async function saveAttendanceSessionAction(
  payload: SaveAttendancePayload
): Promise<SaveAttendanceResult> {
  const validation = validateAttendanceSessionInput({
    classId: payload.classId,
    tanggal: payload.tanggal,
    jamMulai: payload.jamMulai,
    jamSelesai: payload.jamSelesai,
    topikJurnal: payload.topikJurnal,
  });

  if (!validation.valid) {
    return { ok: false, error: validation.error || "Data sesi presensi belum valid." };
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

  const sessionFields = {
    teacher_id: user.id,
    class_id: payload.classId,
    schedule_id: payload.scheduleId || null,
    tanggal: payload.tanggal,
    jam_mulai: payload.jamMulai,
    jam_selesai: payload.jamSelesai,
    topik_jurnal: payload.topikJurnal?.trim() || null,
    catatan: payload.catatan?.trim() || null,
    status: "SELESAI" as const,
  };

  let savedSession: TeachingSessionRow | null = null;

  if (payload.sessionId) {
    const { data, error } = await supabase
      .from("teaching_sessions")
      .update(sessionFields)
      .eq("id", payload.sessionId)
      .eq("teacher_id", user.id)
      .select(
        "id, class_id, schedule_id, tanggal, jam_mulai, jam_selesai, topik_jurnal, catatan, status, created_at"
      )
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message || "Gagal memperbarui sesi KBM." };
    }
    savedSession = data as TeachingSessionRow;
  } else {
    const { data, error } = await supabase
      .from("teaching_sessions")
      .insert(sessionFields)
      .select(
        "id, class_id, schedule_id, tanggal, jam_mulai, jam_selesai, topik_jurnal, catatan, status, created_at"
      )
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message || "Gagal menyimpan sesi KBM." };
    }
    savedSession = data as TeachingSessionRow;
  }

  let savedRecords: AttendanceRecordRow[] = [];

  if (payload.entries.length > 0) {
    const upsertRows = payload.entries.map((entry) => ({
      session_id: savedSession!.id,
      class_id: payload.classId,
      student_id: entry.studentId,
      teacher_id: user.id,
      status: entry.status,
    }));

    const { data: recData, error: recError } = await supabase
      .from("attendance_records")
      .upsert(upsertRows, { onConflict: "session_id,student_id" })
      .select("id, session_id, class_id, student_id, status, catatan, created_at");

    if (recError) {
      return {
        ok: false,
        error: recError.message || "Sesi tersimpan, tetapi gagal menyimpan presensi siswa.",
      };
    }

    savedRecords = (recData || []) as AttendanceRecordRow[];
  }

  revalidateAllWorkspacePaths();
  return { ok: true, error: null, session: savedSession, records: savedRecords };
}

/**
 * Deletes a KBM session and its cascaded attendance records under RLS.
 */
export async function deleteAttendanceSessionAction(
  sessionId: string
): Promise<{ ok: boolean; error: string | null }> {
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

  const { error } = await supabase
    .from("teaching_sessions")
    .delete()
    .eq("id", sessionId)
    .eq("teacher_id", user.id);

  if (error) {
    return { ok: false, error: error.message || "Gagal menghapus sesi presensi." };
  }

  revalidateAllWorkspacePaths();
  return { ok: true, error: null };
}

async function getActionSupabaseAndUser() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { supabase: null, user: null, error: "Layanan Supabase belum dikonfigurasi." };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      supabase: null,
      user: null,
      error: "Sesi Anda telah berakhir. Silakan masuk ulang.",
    };
  }

  return { supabase, user, error: null };
}

export interface SaveMaterialPayload {
  materialId?: string | null;
  classId: string;
  judul: string;
  babTopik?: string | null;
  tipe: MaterialType;
  tautanUrl?: string | null;
  ringkasan?: string | null;
  status: MaterialStatus;
}

/**
 * Creates or updates a teacher's learning material entry under RLS.
 */
export async function saveMaterialAction(payload: SaveMaterialPayload): Promise<{
  ok: boolean;
  error: string | null;
  material?: LearningMaterialRow | null;
}> {
  const check = validateMaterialInput({
    classId: payload.classId,
    judul: payload.judul,
    babTopik: payload.babTopik,
    tipe: payload.tipe,
    tautanUrl: payload.tautanUrl,
    ringkasan: payload.ringkasan,
    status: payload.status,
  });

  if (!check.valid) {
    return { ok: false, error: check.error || "Data materi belum valid." };
  }

  const auth = await getActionSupabaseAndUser();
  if (!auth.supabase || !auth.user) {
    return { ok: false, error: auth.error };
  }

  const fields = {
    teacher_id: auth.user.id,
    class_id: payload.classId,
    judul: payload.judul.trim(),
    bab_topik: payload.babTopik?.trim() || null,
    tipe: payload.tipe,
    tautan_url: payload.tautanUrl?.trim() || null,
    ringkasan: payload.ringkasan?.trim() || null,
    status: payload.status,
  };

  if (payload.materialId) {
    const { data, error } = await auth.supabase
      .from("learning_materials")
      .update(fields)
      .eq("id", payload.materialId)
      .eq("teacher_id", auth.user.id)
      .select("id, class_id, judul, bab_topik, tipe, tautan_url, ringkasan, status, created_at")
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message || "Gagal memperbarui materi." };
    }

    revalidateAllWorkspacePaths();
    return { ok: true, error: null, material: data as LearningMaterialRow };
  }

  const { data, error } = await auth.supabase
    .from("learning_materials")
    .insert(fields)
    .select("id, class_id, judul, bab_topik, tipe, tautan_url, ringkasan, status, created_at")
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message || "Gagal menyimpan materi." };
  }

  revalidateAllWorkspacePaths();
  return { ok: true, error: null, material: data as LearningMaterialRow };
}

/**
 * Toggles a learning material between DRAFT and TERPUBLIKASI under RLS.
 */
export async function toggleMaterialStatusAction(
  materialId: string,
  nextStatus: MaterialStatus
): Promise<{ ok: boolean; error: string | null }> {
  const auth = await getActionSupabaseAndUser();
  if (!auth.supabase || !auth.user) {
    return { ok: false, error: auth.error };
  }

  const { error } = await auth.supabase
    .from("learning_materials")
    .update({ status: nextStatus })
    .eq("id", materialId)
    .eq("teacher_id", auth.user.id);

  if (error) {
    return { ok: false, error: error.message || "Gagal mengubah status materi." };
  }

  revalidateAllWorkspacePaths();
  return { ok: true, error: null };
}

/**
 * Deletes a teacher's learning material under RLS.
 */
export async function deleteMaterialAction(
  materialId: string
): Promise<{ ok: boolean; error: string | null }> {
  const auth = await getActionSupabaseAndUser();
  if (!auth.supabase || !auth.user) {
    return { ok: false, error: auth.error };
  }

  const { error } = await auth.supabase
    .from("learning_materials")
    .delete()
    .eq("id", materialId)
    .eq("teacher_id", auth.user.id);

  if (error) {
    return { ok: false, error: error.message || "Gagal menghapus materi." };
  }

  revalidateAllWorkspacePaths();
  return { ok: true, error: null };
}

export interface SaveAssessmentPayload {
  assessmentId?: string | null;
  classId: string;
  judul: string;
  kategori: AssessmentCategory;
  tanggal: string;
  bobot: number;
  kkm: number;
  status: AssessmentStatus;
  catatan?: string | null;
}

/**
 * Creates or updates an assessment column in a class gradebook under RLS.
 */
export async function saveAssessmentAction(payload: SaveAssessmentPayload): Promise<{
  ok: boolean;
  error: string | null;
  assessment?: AssessmentRow | null;
}> {
  const check = validateAssessmentInput({
    classId: payload.classId,
    judul: payload.judul,
    kategori: payload.kategori,
    tanggal: payload.tanggal,
    bobot: payload.bobot,
    kkm: payload.kkm,
    status: payload.status,
  });

  if (!check.valid) {
    return { ok: false, error: check.error || "Data penilaian belum valid." };
  }

  const auth = await getActionSupabaseAndUser();
  if (!auth.supabase || !auth.user) {
    return { ok: false, error: auth.error };
  }

  const fields = {
    teacher_id: auth.user.id,
    class_id: payload.classId,
    judul: payload.judul.trim(),
    kategori: payload.kategori,
    tanggal: payload.tanggal,
    bobot: payload.bobot,
    kkm: payload.kkm,
    status: payload.status,
    catatan: payload.catatan?.trim() || null,
  };

  if (payload.assessmentId) {
    const { data, error } = await auth.supabase
      .from("assessments")
      .update(fields)
      .eq("id", payload.assessmentId)
      .eq("teacher_id", auth.user.id)
      .select("id, class_id, judul, kategori, tanggal, bobot, kkm, status, catatan, created_at")
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message || "Gagal memperbarui penilaian." };
    }

    revalidateAllWorkspacePaths();
    return { ok: true, error: null, assessment: data as AssessmentRow };
  }

  const { data, error } = await auth.supabase
    .from("assessments")
    .insert(fields)
    .select("id, class_id, judul, kategori, tanggal, bobot, kkm, status, catatan, created_at")
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message || "Gagal membuat penilaian." };
  }

  revalidateAllWorkspacePaths();
  return { ok: true, error: null, assessment: data as AssessmentRow };
}

/**
 * Deletes an assessment and its cascaded grade entries under RLS.
 */
export async function deleteAssessmentAction(
  assessmentId: string
): Promise<{ ok: boolean; error: string | null }> {
  const auth = await getActionSupabaseAndUser();
  if (!auth.supabase || !auth.user) {
    return { ok: false, error: auth.error };
  }

  const { error } = await auth.supabase
    .from("assessments")
    .delete()
    .eq("id", assessmentId)
    .eq("teacher_id", auth.user.id);

  if (error) {
    return { ok: false, error: error.message || "Gagal menghapus penilaian." };
  }

  revalidateAllWorkspacePaths();
  return { ok: true, error: null };
}

/**
 * Batch-upserts student scores for an assessment (validating 0..100 or null per entry) under RLS.
 */
export async function saveGradeBatchAction(payload: {
  assessmentId: string;
  classId: string;
  entries: Array<{ studentId: string; rawScore: string | number | null; catatan?: string | null }>;
}): Promise<{ ok: boolean; error: string | null; records?: GradeEntryRow[] }> {
  if (!payload.assessmentId || !payload.classId) {
    return { ok: false, error: "Penilaian dan kelas wajib dipilih." };
  }

  const normalizedRows: Array<{
    assessment_id: string;
    class_id: string;
    student_id: string;
    nilai: number | null;
    catatan: string | null;
  }> = [];

  for (const item of payload.entries) {
    const parsed = parseScoreInput(item.rawScore);
    if (!parsed.valid) {
      return { ok: false, error: parsed.error || "Terdapat nilai di luar rentang 0–100." };
    }
    normalizedRows.push({
      assessment_id: payload.assessmentId,
      class_id: payload.classId,
      student_id: item.studentId,
      nilai: parsed.value,
      catatan: item.catatan?.trim() || null,
    });
  }

  const auth = await getActionSupabaseAndUser();
  if (!auth.supabase || !auth.user) {
    return { ok: false, error: auth.error };
  }

  if (normalizedRows.length === 0) {
    return { ok: true, error: null, records: [] };
  }

  const upsertPayload = normalizedRows.map((row) => ({
    ...row,
    teacher_id: auth.user!.id,
  }));

  const { data, error } = await auth.supabase
    .from("grade_entries")
    .upsert(upsertPayload, { onConflict: "assessment_id,student_id" })
    .select("id, assessment_id, class_id, student_id, nilai, catatan, created_at");

  if (error) {
    return { ok: false, error: error.message || "Gagal menyimpan daftar nilai siswa." };
  }

  const records = ((data || []) as Array<
    Omit<GradeEntryRow, "nilai"> & { nilai: number | string | null }
  >).map((r) => ({
    ...r,
    nilai: r.nilai === null || r.nilai === undefined ? null : Number(r.nilai),
  }));

  revalidateAllWorkspacePaths();
  return { ok: true, error: null, records };
}
