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
import {
  mapAssignmentKindToAssessmentCategory,
  validateAssignmentInput,
  type AssignmentKind,
  type AssignmentRow,
  type AssignmentStatus,
  type AssignmentSubmissionRow,
  type SubmissionStatus,
} from "@/lib/teacher/assignments";
import {
  computeCbtAttemptScore,
  generateCbtAccessToken,
  generateCbtExamCode,
  normalizeCbtQuestionOptions,
  validateCbtExamInput,
  validateCbtQuestionInput,
  type CbtAttemptRow,
  type CbtDifficulty,
  type CbtExamQuestionRow,
  type CbtExamRow,
  type CbtExamStatus,
  type CbtOptionItem,
  type CbtQuestionBankRow,
  type CbtQuestionType,
} from "@/lib/teacher/cbt";
import {
  validateSchoolEditInput,
  type SchoolJenjang,
  type SchoolPlanTier,
  type SubscriptionStatus,
  type TeacherPlanTier,
} from "@/lib/admin/super-admin";
import { validateStudentInput, type StudentSummaryRow } from "@/lib/teacher/classes";
import {
  generateTemporaryStudentPassword,
  validateStudentPasswordInput,
  type StudentAccountStatus,
} from "@/lib/student/portal";

const WORKSPACE_PATHS = [
  "/dashboard",
  "/kelas-saya",
  "/jadwal-saya",
  "/presensi-kelas",
  "/sesi-pembelajaran",
  "/materi",
  "/penilaian",
  "/cbt-ujian",
  "/super-admin",
  "/profil",
] as const;

function revalidateAllWorkspacePaths() {
  for (const path of WORKSPACE_PATHS) {
    revalidatePath(path);
  }
  revalidatePath("/kelas-saya", "layout");
  revalidatePath("/super-admin", "layout");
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
  createdClassId?: string | null;
  insertedStudentsCount?: number;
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

  let insertedStudentsCount = 0;
  const studentRows = (payload.students ?? [])
    .map((s) => ({
      teacher_id: user.id,
      class_id: classInsertRes.data.id,
      nama_lengkap: s.nama_lengkap.trim(),
      nisn: s.nisn?.trim() || null,
      jenis_kelamin: s.jenis_kelamin === "L" || s.jenis_kelamin === "P" ? s.jenis_kelamin : null,
    }))
    .filter((s) => s.nama_lengkap.length >= 2);

  if (studentRows.length > 0) {
    const { error: studentsInsertError } = await supabase
      .from("students")
      .insert(studentRows);

    if (studentsInsertError) {
      return {
        ok: false,
        error:
          studentsInsertError.message ||
          "Kelas berhasil dibuat, tetapi gagal menyimpan daftar siswa awal.",
      };
    }
    insertedStudentsCount = studentRows.length;
  }

  revalidateAllWorkspacePaths();
  return {
    ok: true,
    error: null,
    createdClassId: classInsertRes.data.id,
    insertedStudentsCount,
  };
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
  entries: Array<{ studentId: string; status: AttendanceStatus; catatan?: string | null }>;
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
      catatan: entry.catatan?.trim() || null,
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

export interface SaveAssignmentPayload {
  assignmentId?: string | null;
  classId: string;
  judul: string;
  jenis: AssignmentKind;
  deskripsi?: string | null;
  tautanUrl?: string | null;
  tanggalTenggat: string;
  jamTenggat: string;
  status: AssignmentStatus;
  linkToGradebook?: boolean;
  linkedAssessmentId?: string | null;
  bobot?: number;
  kkm?: number;
}

/**
 * Creates or updates a class assignment under RLS, optionally syncing a linked gradebook column.
 */
export async function saveAssignmentAction(payload: SaveAssignmentPayload): Promise<{
  ok: boolean;
  error: string | null;
  assignment?: AssignmentRow | null;
}> {
  const check = validateAssignmentInput({
    classId: payload.classId,
    judul: payload.judul,
    jenis: payload.jenis,
    tanggalTenggat: payload.tanggalTenggat,
    jamTenggat: payload.jamTenggat,
    tautanUrl: payload.tautanUrl,
    status: payload.status,
  });

  if (!check.valid) {
    return { ok: false, error: check.error || "Data tugas belum valid." };
  }

  const auth = await getActionSupabaseAndUser();
  if (!auth.supabase || !auth.user) {
    return { ok: false, error: auth.error };
  }

  let resolvedAssessmentId: string | null = payload.linkedAssessmentId || null;

  if (payload.linkToGradebook) {
    const assessmentFields = {
      teacher_id: auth.user.id,
      class_id: payload.classId,
      judul: payload.judul.trim(),
      kategori: mapAssignmentKindToAssessmentCategory(payload.jenis),
      tanggal: payload.tanggalTenggat,
      bobot: Number.isInteger(payload.bobot) ? Math.min(100, Math.max(1, payload.bobot!)) : 1,
      kkm: Number.isInteger(payload.kkm) ? Math.min(100, Math.max(1, payload.kkm!)) : 75,
      status: payload.status,
    };

    if (resolvedAssessmentId) {
      const { error: assUpdateErr } = await auth.supabase
        .from("assessments")
        .update(assessmentFields)
        .eq("id", resolvedAssessmentId)
        .eq("teacher_id", auth.user.id);

      if (assUpdateErr) {
        return {
          ok: false,
          error: assUpdateErr.message || "Gagal menyinkronkan kolom Buku Nilai.",
        };
      }
    } else {
      const { data: createdAss, error: assInsertErr } = await auth.supabase
        .from("assessments")
        .insert(assessmentFields)
        .select("id")
        .single();

      if (assInsertErr || !createdAss) {
        return {
          ok: false,
          error: assInsertErr?.message || "Gagal membuat kolom Buku Nilai otomatis.",
        };
      }
      resolvedAssessmentId = createdAss.id;
    }
  } else {
    resolvedAssessmentId = null;
  }

  const fields = {
    teacher_id: auth.user.id,
    class_id: payload.classId,
    linked_assessment_id: resolvedAssessmentId,
    judul: payload.judul.trim(),
    jenis: payload.jenis,
    deskripsi: payload.deskripsi?.trim() || null,
    tautan_url: payload.tautanUrl?.trim() || null,
    tanggal_tenggat: payload.tanggalTenggat,
    jam_tenggat: payload.jamTenggat,
    status: payload.status,
  };

  if (payload.assignmentId) {
    const { data, error } = await auth.supabase
      .from("assignments")
      .update(fields)
      .eq("id", payload.assignmentId)
      .eq("teacher_id", auth.user.id)
      .select(
        "id, class_id, linked_assessment_id, judul, jenis, deskripsi, tautan_url, tanggal_tenggat, jam_tenggat, status, created_at"
      )
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message || "Gagal memperbarui tugas." };
    }

    revalidateAllWorkspacePaths();
    return { ok: true, error: null, assignment: data as AssignmentRow };
  }

  const { data, error } = await auth.supabase
    .from("assignments")
    .insert(fields)
    .select(
      "id, class_id, linked_assessment_id, judul, jenis, deskripsi, tautan_url, tanggal_tenggat, jam_tenggat, status, created_at"
    )
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message || "Gagal menyimpan tugas baru." };
  }

  revalidateAllWorkspacePaths();
  return { ok: true, error: null, assignment: data as AssignmentRow };
}

/**
 * Toggles an assignment status between DRAFT, AKTIF, and SELESAI under RLS.
 */
export async function toggleAssignmentStatusAction(
  assignmentId: string,
  nextStatus: AssignmentStatus
): Promise<{ ok: boolean; error: string | null }> {
  const auth = await getActionSupabaseAndUser();
  if (!auth.supabase || !auth.user) {
    return { ok: false, error: auth.error };
  }

  const { error } = await auth.supabase
    .from("assignments")
    .update({ status: nextStatus })
    .eq("id", assignmentId)
    .eq("teacher_id", auth.user.id);

  if (error) {
    return { ok: false, error: error.message || "Gagal mengubah status tugas." };
  }

  revalidateAllWorkspacePaths();
  return { ok: true, error: null };
}

/**
 * Deletes an assignment and its cascaded submission records under RLS.
 */
export async function deleteAssignmentAction(
  assignmentId: string
): Promise<{ ok: boolean; error: string | null }> {
  const auth = await getActionSupabaseAndUser();
  if (!auth.supabase || !auth.user) {
    return { ok: false, error: auth.error };
  }

  const { error } = await auth.supabase
    .from("assignments")
    .delete()
    .eq("id", assignmentId)
    .eq("teacher_id", auth.user.id);

  if (error) {
    return { ok: false, error: error.message || "Gagal menghapus tugas." };
  }

  revalidateAllWorkspacePaths();
  return { ok: true, error: null };
}

/**
 * Batch-upserts student submission statuses and scores, syncing linked gradebook entries when enabled.
 */
export async function saveAssignmentSubmissionsBatchAction(payload: {
  assignmentId: string;
  classId: string;
  linkedAssessmentId?: string | null;
  entries: Array<{
    studentId: string;
    status: SubmissionStatus;
    rawScore: string | number | null;
    catatan?: string | null;
  }>;
}): Promise<{ ok: boolean; error: string | null; records?: AssignmentSubmissionRow[] }> {
  if (!payload.assignmentId || !payload.classId) {
    return { ok: false, error: "Tugas dan kelas wajib dipilih." };
  }

  const normalizedSubs: Array<{
    assignment_id: string;
    class_id: string;
    student_id: string;
    status: SubmissionStatus;
    nilai: number | null;
    catatan: string | null;
    dikumpulkan_at: string | null;
  }> = [];

  const nowIso = new Date().toISOString();

  for (const item of payload.entries) {
    const parsed = parseScoreInput(item.rawScore);
    if (!parsed.valid) {
      return { ok: false, error: parsed.error || "Terdapat nilai di luar rentang 0–100." };
    }

    normalizedSubs.push({
      assignment_id: payload.assignmentId,
      class_id: payload.classId,
      student_id: item.studentId,
      status: item.status,
      nilai: parsed.value,
      catatan: item.catatan?.trim() || null,
      dikumpulkan_at:
        item.status === "DIKUMPULKAN" || item.status === "TERLAMBAT" ? nowIso : null,
    });
  }

  const auth = await getActionSupabaseAndUser();
  if (!auth.supabase || !auth.user) {
    return { ok: false, error: auth.error };
  }

  if (normalizedSubs.length === 0) {
    return { ok: true, error: null, records: [] };
  }

  const { data, error } = await auth.supabase
    .from("assignment_submissions")
    .upsert(
      normalizedSubs.map((row) => ({ ...row, teacher_id: auth.user!.id })),
      { onConflict: "assignment_id,student_id" }
    )
    .select(
      "id, assignment_id, class_id, student_id, status, nilai, catatan, dikumpulkan_at, created_at"
    );

  if (error) {
    return { ok: false, error: error.message || "Gagal menyimpan pemeriksaan tugas siswa." };
  }

  if (payload.linkedAssessmentId) {
    const { data: linkedAss } = await auth.supabase
      .from("assessments")
      .select("id")
      .eq("id", payload.linkedAssessmentId)
      .eq("teacher_id", auth.user.id)
      .maybeSingle();

    if (linkedAss) {
      const gradeRows = normalizedSubs.map((sub) => ({
        assessment_id: linkedAss.id,
        class_id: payload.classId,
        student_id: sub.student_id,
        teacher_id: auth.user!.id,
        nilai: sub.nilai,
        catatan: sub.catatan,
      }));

      const { error: gradeErr } = await auth.supabase
        .from("grade_entries")
        .upsert(gradeRows, { onConflict: "assessment_id,student_id" });

      if (gradeErr) {
        return {
          ok: false,
          error:
            gradeErr.message ||
            "Status tugas tersimpan, tetapi gagal menyinkronkan nilai ke Buku Nilai.",
        };
      }
    }
  }

  const records = ((data || []) as Array<
    Omit<AssignmentSubmissionRow, "nilai"> & { nilai: number | string | null }
  >).map((r) => ({
    ...r,
    nilai: r.nilai === null || r.nilai === undefined ? null : Number(r.nilai),
  }));

  revalidateAllWorkspacePaths();
  return { ok: true, error: null, records };
}

/**
 * Inserts multiple validated students into a teacher-owned class in one batch under RLS.
 */
export async function bulkInsertStudentsAction(payload: {
  classId: string;
  students: Array<{
    namaLengkap: string;
    nisn?: string | null;
    jenisKelamin?: "L" | "P" | null;
  }>;
}): Promise<{
  ok: boolean;
  error: string | null;
  inserted?: StudentSummaryRow[];
}> {
  if (!payload.classId || payload.students.length === 0) {
    return { ok: false, error: "Pilih kelas dan siapkan minimal 1 data siswa valid." };
  }

  for (const st of payload.students) {
    const check = validateStudentInput({
      namaLengkap: st.namaLengkap,
      nisn: st.nisn,
      jenisKelamin: st.jenisKelamin,
    });
    if (!check.valid) {
      return { ok: false, error: check.error || "Terdapat baris data siswa tidak valid." };
    }
  }

  const auth = await getActionSupabaseAndUser();
  if (!auth.supabase || !auth.user) {
    return { ok: false, error: auth.error };
  }

  const insertRows = payload.students.map((st) => ({
    class_id: payload.classId,
    teacher_id: auth.user!.id,
    nama_lengkap: st.namaLengkap.trim(),
    nisn: st.nisn?.trim() || null,
    jenis_kelamin: st.jenisKelamin || null,
  }));

  const { data, error } = await auth.supabase
    .from("students")
    .insert(insertRows)
    .select("id, class_id, nama_lengkap, nisn, jenis_kelamin, created_at");

  if (error) {
    return { ok: false, error: error.message || "Gagal mengimpor daftar siswa." };
  }

  revalidateAllWorkspacePaths();
  return { ok: true, error: null, inserted: (data || []) as StudentSummaryRow[] };
}

/**
 * Creates or resets a student portal password/PIN and revokes any old active sessions.
 */
export async function setStudentPasswordAction(payload: {
  studentId: string;
  newPassword: string;
}): Promise<{
  ok: boolean;
  error: string | null;
  account?: StudentAccountStatus | null;
}> {
  if (!payload.studentId) {
    return { ok: false, error: "Data siswa tidak ditemukan." };
  }

  const passCheck = validateStudentPasswordInput(payload.newPassword || "");
  if (!passCheck.valid) {
    return { ok: false, error: passCheck.error };
  }

  const auth = await getActionSupabaseAndUser();
  if (!auth.supabase || !auth.user) {
    return { ok: false, error: auth.error };
  }

  const { data, error } = await auth.supabase.rpc("teacher_set_student_password", {
    p_student_id: payload.studentId,
    p_new_password: passCheck.normalized,
  });

  if (error || !data) {
    return {
      ok: false,
      error:
        error?.message ||
        "Gagal mengatur kata sandi siswa. Pastikan migrasi portal siswa sudah dijalankan.",
    };
  }

  const res = data as {
    ok?: boolean;
    error?: string;
    student_id?: string;
    kode_siswa?: string;
    is_active?: boolean;
    password_updated_at?: string;
  };

  if (!res.ok || !res.student_id || !res.kode_siswa) {
    return { ok: false, error: res.error || "Gagal memperbarui akun siswa." };
  }

  revalidateAllWorkspacePaths();
  return {
    ok: true,
    error: null,
    account: {
      student_id: res.student_id,
      kode_siswa: res.kode_siswa,
      is_active: Boolean(res.is_active ?? true),
      password_updated_at: res.password_updated_at || new Date().toISOString(),
      last_login_at: null,
    },
  };
}

/**
 * Generates initial portal accounts & temporary passwords for students in a class without accounts.
 */
export async function bulkGenerateStudentAccountsAction(payload: {
  classId: string;
  studentIds: string[];
}): Promise<{
  ok: boolean;
  error: string | null;
  created?: Array<{
    account: StudentAccountStatus;
    temporaryPassword: string;
  }>;
}> {
  if (!payload.classId || payload.studentIds.length === 0) {
    return { ok: false, error: "Pilih minimal 1 siswa yang belum memiliki akun." };
  }

  const auth = await getActionSupabaseAndUser();
  if (!auth.supabase || !auth.user) {
    return { ok: false, error: auth.error };
  }

  const passwordByStudentId = new Map<string, string>();
  const entries = payload.studentIds.map((studentId) => {
    const pwd = generateTemporaryStudentPassword(6);
    passwordByStudentId.set(studentId, pwd);
    return { student_id: studentId, password: pwd };
  });

  const { data, error } = await auth.supabase.rpc("teacher_bulk_generate_student_accounts", {
    p_class_id: payload.classId,
    p_entries: entries,
  });

  if (error || !data) {
    return {
      ok: false,
      error:
        error?.message ||
        "Gagal membuat akun siswa massal. Pastikan migrasi portal siswa sudah dijalankan.",
    };
  }

  const res = data as {
    ok?: boolean;
    error?: string;
    created?: Array<{
      student_id: string;
      kode_siswa: string;
      is_active: boolean;
      password_updated_at: string;
    }>;
  };

  if (!res.ok) {
    return { ok: false, error: res.error || "Gagal membuat akun siswa massal." };
  }

  const created = (res.created || []).map((row) => ({
    account: {
      student_id: row.student_id,
      kode_siswa: row.kode_siswa,
      is_active: row.is_active,
      password_updated_at: row.password_updated_at,
      last_login_at: null,
    },
    temporaryPassword: passwordByStudentId.get(row.student_id) || "",
  }));

  revalidateAllWorkspacePaths();
  return { ok: true, error: null, created };
}

/**
 * Enables or disables a student's portal login access under teacher verification.
 */
export async function toggleStudentAccountAction(payload: {
  studentId: string;
  isActive: boolean;
}): Promise<{
  ok: boolean;
  error: string | null;
  isActive?: boolean;
}> {
  if (!payload.studentId) {
    return { ok: false, error: "Data siswa tidak ditemukan." };
  }

  const auth = await getActionSupabaseAndUser();
  if (!auth.supabase || !auth.user) {
    return { ok: false, error: auth.error };
  }

  const { data, error } = await auth.supabase.rpc("teacher_toggle_student_account", {
    p_student_id: payload.studentId,
    p_is_active: payload.isActive,
  });

  if (error || !data) {
    return { ok: false, error: error?.message || "Gagal memperbarui status akun siswa." };
  }

  const res = data as { ok?: boolean; error?: string; is_active?: boolean };
  if (!res.ok) {
    return { ok: false, error: res.error || "Gagal memperbarui status akun siswa." };
  }

  revalidateAllWorkspacePaths();
  return { ok: true, error: null, isActive: Boolean(res.is_active) };
}

// --- Fase 3B: CBT Ujian Online & Bank Soal Actions ---

export interface SaveCbtQuestionPayload {
  questionId?: string | null;
  classId?: string | null;
  mataPelajaran: string;
  topik?: string | null;
  tipe: CbtQuestionType;
  tingkatKesulitan: CbtDifficulty;
  pertanyaan: string;
  opsi: CbtOptionItem[];
  kunciJawaban?: string | null;
  poin: number;
  pembahasan?: string | null;
}

/**
 * Creates or updates a CBT question bank item owned by the authenticated teacher under RLS.
 */
export async function saveCbtQuestionAction(payload: SaveCbtQuestionPayload): Promise<{
  ok: boolean;
  error: string | null;
  question?: CbtQuestionBankRow | null;
}> {
  const check = validateCbtQuestionInput({
    mataPelajaran: payload.mataPelajaran,
    tipe: payload.tipe,
    tingkatKesulitan: payload.tingkatKesulitan,
    pertanyaan: payload.pertanyaan,
    opsi: payload.opsi,
    kunciJawaban: payload.kunciJawaban,
    poin: payload.poin,
  });

  if (!check.valid) {
    return { ok: false, error: check.error || "Data soal belum valid." };
  }

  const auth = await getActionSupabaseAndUser();
  if (!auth.supabase || !auth.user) {
    return { ok: false, error: auth.error };
  }

  const normalizedOptions = normalizeCbtQuestionOptions(payload.tipe, payload.opsi);
  const normalizedKey =
    payload.tipe === "ESAI"
      ? payload.kunciJawaban?.trim() || null
      : (payload.kunciJawaban ?? "").trim().toUpperCase();

  const fields = {
    teacher_id: auth.user.id,
    class_id: payload.classId?.trim() || null,
    mata_pelajaran: payload.mataPelajaran.trim(),
    topik: payload.topik?.trim() || null,
    tipe: payload.tipe,
    tingkat_kesulitan: payload.tingkatKesulitan,
    pertanyaan: payload.pertanyaan.trim(),
    opsi_json: normalizedOptions,
    kunci_jawaban: normalizedKey,
    poin: payload.poin,
    pembahasan: payload.pembahasan?.trim() || null,
  };

  if (payload.questionId) {
    const { data, error } = await auth.supabase
      .from("cbt_question_bank")
      .update(fields)
      .eq("id", payload.questionId)
      .eq("teacher_id", auth.user.id)
      .select(
        "id, class_id, mata_pelajaran, topik, tipe, tingkat_kesulitan, pertanyaan, opsi_json, kunci_jawaban, poin, pembahasan, created_at"
      )
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message || "Gagal memperbarui butir soal." };
    }

    revalidateAllWorkspacePaths();
    return { ok: true, error: null, question: data as CbtQuestionBankRow };
  }

  const { data, error } = await auth.supabase
    .from("cbt_question_bank")
    .insert(fields)
    .select(
      "id, class_id, mata_pelajaran, topik, tipe, tingkat_kesulitan, pertanyaan, opsi_json, kunci_jawaban, poin, pembahasan, created_at"
    )
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message || "Gagal menambahkan butir soal." };
  }

  revalidateAllWorkspacePaths();
  return { ok: true, error: null, question: data as CbtQuestionBankRow };
}

/**
 * Deletes a CBT question from the teacher's question bank under RLS.
 */
export async function deleteCbtQuestionAction(
  questionId: string
): Promise<{ ok: boolean; error: string | null }> {
  const auth = await getActionSupabaseAndUser();
  if (!auth.supabase || !auth.user) {
    return { ok: false, error: auth.error };
  }

  const { error } = await auth.supabase
    .from("cbt_question_bank")
    .delete()
    .eq("id", questionId)
    .eq("teacher_id", auth.user.id);

  if (error) {
    return { ok: false, error: error.message || "Gagal menghapus butir soal." };
  }

  revalidateAllWorkspacePaths();
  return { ok: true, error: null };
}

export interface SaveCbtExamPayload {
  examId?: string | null;
  classId: string;
  judul: string;
  deskripsi?: string | null;
  durasiMenit: number;
  tanggalMulai: string;
  jamMulai: string;
  tanggalSelesai: string;
  jamSelesai: string;
  kodeUjian?: string | null;
  tokenAkses: string;
  acakSoal: boolean;
  acakOpsi: boolean;
  tampilkanSkor: boolean;
  kkm: number;
  status: CbtExamStatus;
  questionIds: string[];
  linkToGradebook: boolean;
  linkedAssessmentId?: string | null;
  bobot?: number;
}

/**
 * Creates or updates a CBT exam package, syncs selected bank questions, and optionally links a gradebook assessment.
 */
export async function saveCbtExamAction(payload: SaveCbtExamPayload): Promise<{
  ok: boolean;
  error: string | null;
  exam?: CbtExamRow | null;
  examQuestions?: CbtExamQuestionRow[];
}> {
  const token = (payload.tokenAkses || generateCbtAccessToken()).trim().toUpperCase();
  const check = validateCbtExamInput({
    classId: payload.classId,
    judul: payload.judul,
    durasiMenit: payload.durasiMenit,
    tanggalMulai: payload.tanggalMulai,
    jamMulai: payload.jamMulai,
    tanggalSelesai: payload.tanggalSelesai,
    jamSelesai: payload.jamSelesai,
    tokenAkses: token,
    kkm: payload.kkm,
    status: payload.status,
    questionIds: payload.questionIds,
  });

  if (!check.valid) {
    return { ok: false, error: check.error || "Pengaturan paket ujian belum valid." };
  }

  const auth = await getActionSupabaseAndUser();
  if (!auth.supabase || !auth.user) {
    return { ok: false, error: auth.error };
  }

  const { data: bankRows, error: bankErr } = await auth.supabase
    .from("cbt_question_bank")
    .select("id, tipe, pertanyaan, opsi_json, kunci_jawaban, poin")
    .eq("teacher_id", auth.user.id)
    .in("id", payload.questionIds);

  if (bankErr || !bankRows || bankRows.length === 0) {
    return { ok: false, error: bankErr?.message || "Soal pilihan tidak ditemukan di Bank Soal." };
  }

  const bankMap = new Map(bankRows.map((item) => [item.id, item]));
  const orderedQuestions = payload.questionIds
    .map((id) => bankMap.get(id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  if (orderedQuestions.length === 0) {
    return { ok: false, error: "Minimal 1 soal valid wajib dipilih untuk paket ujian." };
  }

  let resolvedAssessmentId: string | null = payload.linkedAssessmentId || null;

  if (payload.linkToGradebook) {
    const assessmentFields = {
      teacher_id: auth.user.id,
      class_id: payload.classId,
      judul: payload.judul.trim(),
      kategori: "SUMATIF" as const,
      tanggal: payload.tanggalMulai,
      bobot: Number.isInteger(payload.bobot) ? Math.min(100, Math.max(1, payload.bobot!)) : 1,
      kkm: Math.min(100, Math.max(1, payload.kkm)),
      status: payload.status,
    };

    if (resolvedAssessmentId) {
      const { error: assErr } = await auth.supabase
        .from("assessments")
        .update(assessmentFields)
        .eq("id", resolvedAssessmentId)
        .eq("teacher_id", auth.user.id);

      if (assErr) {
        return {
          ok: false,
          error: assErr.message || "Gagal menyinkronkan kolom Buku Nilai.",
        };
      }
    } else {
      const { data: createdAss, error: assInsertErr } = await auth.supabase
        .from("assessments")
        .insert(assessmentFields)
        .select("id")
        .single();

      if (assInsertErr || !createdAss) {
        return {
          ok: false,
          error: assInsertErr?.message || "Gagal membuat kolom Buku Nilai otomatis.",
        };
      }
      resolvedAssessmentId = createdAss.id;
    }
  } else {
    resolvedAssessmentId = null;
  }

  const examCode = (payload.kodeUjian?.trim() || generateCbtExamCode()).toUpperCase();
  const examFields = {
    teacher_id: auth.user.id,
    class_id: payload.classId,
    linked_assessment_id: resolvedAssessmentId,
    kode_ujian: examCode,
    token_akses: token,
    judul: payload.judul.trim(),
    deskripsi: payload.deskripsi?.trim() || null,
    durasi_menit: payload.durasiMenit,
    tanggal_mulai: payload.tanggalMulai,
    jam_mulai: payload.jamMulai,
    tanggal_selesai: payload.tanggalSelesai,
    jam_selesai: payload.jamSelesai,
    acak_soal: payload.acakSoal,
    acak_opsi: payload.acakOpsi,
    tampilkan_skor: payload.tampilkanSkor,
    kkm: payload.kkm,
    status: payload.status,
  };

  let savedExam: CbtExamRow | null = null;

  if (payload.examId) {
    const { data, error } = await auth.supabase
      .from("cbt_exams")
      .update(examFields)
      .eq("id", payload.examId)
      .eq("teacher_id", auth.user.id)
      .select(
        "id, class_id, linked_assessment_id, kode_ujian, token_akses, judul, deskripsi, durasi_menit, tanggal_mulai, jam_mulai, tanggal_selesai, jam_selesai, acak_soal, acak_opsi, tampilkan_skor, kkm, status, created_at"
      )
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message || "Gagal memperbarui paket ujian." };
    }
    savedExam = data as CbtExamRow;

    const { error: delErr } = await auth.supabase
      .from("cbt_exam_questions")
      .delete()
      .eq("exam_id", savedExam.id)
      .eq("teacher_id", auth.user.id);

    if (delErr) {
      return { ok: false, error: delErr.message || "Gagal memperbarui daftar soal ujian." };
    }
  } else {
    const { data, error } = await auth.supabase
      .from("cbt_exams")
      .insert(examFields)
      .select(
        "id, class_id, linked_assessment_id, kode_ujian, token_akses, judul, deskripsi, durasi_menit, tanggal_mulai, jam_mulai, tanggal_selesai, jam_selesai, acak_soal, acak_opsi, tampilkan_skor, kkm, status, created_at"
      )
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message || "Gagal membuat paket ujian baru." };
    }
    savedExam = data as CbtExamRow;
  }

  const snapshotRows = orderedQuestions.map((q, idx) => ({
    exam_id: savedExam!.id,
    question_id: q.id,
    teacher_id: auth.user!.id,
    urutan: idx + 1,
    tipe: q.tipe,
    pertanyaan: q.pertanyaan,
    opsi_json: Array.isArray(q.opsi_json) ? q.opsi_json : [],
    kunci_jawaban: q.kunci_jawaban,
    poin: q.poin,
  }));

  const { data: insertedQuestions, error: insertQErr } = await auth.supabase
    .from("cbt_exam_questions")
    .insert(snapshotRows)
    .select("id, exam_id, question_id, urutan, tipe, pertanyaan, opsi_json, kunci_jawaban, poin");

  if (insertQErr) {
    return {
      ok: false,
      error: insertQErr.message || "Paket tersimpan, tetapi gagal menyimpan butir soal.",
    };
  }

  revalidateAllWorkspacePaths();
  return {
    ok: true,
    error: null,
    exam: savedExam,
    examQuestions: (insertedQuestions || []) as CbtExamQuestionRow[],
  };
}

/**
 * Updates CBT exam publication status (`DRAFT` / `AKTIF` / `SELESAI`) under RLS.
 */
export async function toggleCbtExamStatusAction(
  examId: string,
  nextStatus: CbtExamStatus
): Promise<{ ok: boolean; error: string | null }> {
  const auth = await getActionSupabaseAndUser();
  if (!auth.supabase || !auth.user) {
    return { ok: false, error: auth.error };
  }

  const { error } = await auth.supabase
    .from("cbt_exams")
    .update({ status: nextStatus })
    .eq("id", examId)
    .eq("teacher_id", auth.user.id);

  if (error) {
    return { ok: false, error: error.message || "Gagal mengubah status ujian." };
  }

  revalidateAllWorkspacePaths();
  return { ok: true, error: null };
}

/**
 * Deletes a CBT exam package and its cascaded questions/attempts under RLS.
 */
export async function deleteCbtExamAction(
  examId: string
): Promise<{ ok: boolean; error: string | null }> {
  const auth = await getActionSupabaseAndUser();
  if (!auth.supabase || !auth.user) {
    return { ok: false, error: auth.error };
  }

  const { error } = await auth.supabase
    .from("cbt_exams")
    .delete()
    .eq("id", examId)
    .eq("teacher_id", auth.user.id);

  if (error) {
    return { ok: false, error: error.message || "Gagal menghapus paket ujian." };
  }

  revalidateAllWorkspacePaths();
  return { ok: true, error: null };
}

/**
 * Saves manual essay scores for a student attempt, recalculates final score, and syncs to Buku Nilai.
 */
export async function gradeCbtEssayAndSyncAction(payload: {
  attemptId: string;
  examId: string;
  essayScores: Record<string, number>;
  catatanGuru?: string | null;
}): Promise<{ ok: boolean; error: string | null; attempt?: CbtAttemptRow | null }> {
  const auth = await getActionSupabaseAndUser();
  if (!auth.supabase || !auth.user) {
    return { ok: false, error: auth.error };
  }

  const [attemptRes, examRes, questionsRes] = await Promise.all([
    auth.supabase
      .from("cbt_attempts")
      .select(
        "id, exam_id, class_id, student_id, status, jawaban_json, skor_esai_json, skor_otomatis, skor_akhir, jumlah_benar, jumlah_soal, tab_switch_count, durasi_detik, mulai_at, selesai_at, catatan_guru"
      )
      .eq("id", payload.attemptId)
      .eq("exam_id", payload.examId)
      .eq("teacher_id", auth.user.id)
      .single(),
    auth.supabase
      .from("cbt_exams")
      .select("id, kode_ujian, linked_assessment_id, class_id")
      .eq("id", payload.examId)
      .eq("teacher_id", auth.user.id)
      .single(),
    auth.supabase
      .from("cbt_exam_questions")
      .select("id, tipe, kunci_jawaban, poin")
      .eq("exam_id", payload.examId)
      .eq("teacher_id", auth.user.id),
  ]);

  if (attemptRes.error || !attemptRes.data || examRes.error || !examRes.data) {
    return { ok: false, error: "Data pengerjaan ujian tidak ditemukan." };
  }

  const questions = (questionsRes.data || []) as Array<{
    id: string;
    tipe: CbtQuestionType;
    kunci_jawaban: string | null;
    poin: number;
  }>;

  const normalizedEssayScores: Record<string, number> = {};
  for (const q of questions) {
    if (q.tipe === "ESAI") {
      const val = payload.essayScores[q.id];
      if (val !== undefined && val !== null && !Number.isNaN(Number(val))) {
        normalizedEssayScores[q.id] = Math.min(q.poin, Math.max(0, Number(val)));
      }
    }
  }

  const computed = computeCbtAttemptScore(
    questions,
    (attemptRes.data.jawaban_json as Record<string, string>) || {},
    normalizedEssayScores
  );

  const { data: updated, error: updErr } = await auth.supabase
    .from("cbt_attempts")
    .update({
      skor_esai_json: normalizedEssayScores,
      skor_otomatis: computed.skorOtomatis,
      skor_akhir: computed.skorAkhir,
      jumlah_benar: computed.correctCount,
      status: computed.status,
      catatan_guru: payload.catatanGuru?.trim() || null,
    })
    .eq("id", payload.attemptId)
    .eq("teacher_id", auth.user.id)
    .select(
      "id, exam_id, class_id, student_id, status, jawaban_json, skor_esai_json, skor_otomatis, skor_akhir, jumlah_benar, jumlah_soal, tab_switch_count, durasi_detik, mulai_at, selesai_at, catatan_guru"
    )
    .single();

  if (updErr || !updated) {
    return { ok: false, error: updErr?.message || "Gagal menyimpan koreksi esai." };
  }

  if (
    examRes.data.linked_assessment_id &&
    computed.status === "SELESAI" &&
    computed.skorAkhir !== null
  ) {
    const { error: gradeErr } = await auth.supabase.from("grade_entries").upsert(
      {
        assessment_id: examRes.data.linked_assessment_id,
        class_id: examRes.data.class_id,
        student_id: attemptRes.data.student_id,
        teacher_id: auth.user.id,
        nilai: computed.skorAkhir,
        catatan: `Nilai CBT (${examRes.data.kode_ujian})`,
      },
      { onConflict: "assessment_id,student_id" }
    );

    if (gradeErr) {
      return {
        ok: false,
        error: gradeErr.message || "Koreksi tersimpan, namun gagal sinkron ke Buku Nilai.",
      };
    }
  }

  revalidateAllWorkspacePaths();
  return {
    ok: true,
    error: null,
    attempt: {
      ...(updated as CbtAttemptRow),
      skor_otomatis: Number(updated.skor_otomatis ?? 0),
      skor_akhir:
        updated.skor_akhir === null || updated.skor_akhir === undefined
          ? null
          : Number(updated.skor_akhir),
    },
  };
}

/**
 * Deletes a student attempt so the student can retake the CBT exam.
 */
export async function resetCbtAttemptAction(
  attemptId: string
): Promise<{ ok: boolean; error: string | null }> {
  const auth = await getActionSupabaseAndUser();
  if (!auth.supabase || !auth.user) {
    return { ok: false, error: auth.error };
  }

  const { error } = await auth.supabase
    .from("cbt_attempts")
    .delete()
    .eq("id", attemptId)
    .eq("teacher_id", auth.user.id);

  if (error) {
    return { ok: false, error: error.message || "Gagal mengatur ulang pengerjaan siswa." };
  }

  revalidateAllWorkspacePaths();
  return { ok: true, error: null };
}

/**
 * Batch-syncs all finalized CBT scores for an exam into its linked gradebook assessment.
 */
export async function syncCbtResultsToGradebookAction(
  examId: string
): Promise<{ ok: boolean; error: string | null; syncedCount?: number }> {
  const auth = await getActionSupabaseAndUser();
  if (!auth.supabase || !auth.user) {
    return { ok: false, error: auth.error };
  }

  const { data: exam, error: examErr } = await auth.supabase
    .from("cbt_exams")
    .select("id, class_id, kode_ujian, linked_assessment_id")
    .eq("id", examId)
    .eq("teacher_id", auth.user.id)
    .single();

  if (examErr || !exam) {
    return { ok: false, error: "Paket ujian tidak ditemukan." };
  }
  if (!exam.linked_assessment_id) {
    return {
      ok: false,
      error: "Paket ujian ini belum ditautkan ke Buku Nilai. Aktifkan tautan di Edit Paket.",
    };
  }

  const { data: attempts, error: attErr } = await auth.supabase
    .from("cbt_attempts")
    .select("student_id, skor_akhir, status")
    .eq("exam_id", examId)
    .eq("teacher_id", auth.user.id)
    .eq("status", "SELESAI");

  if (attErr) {
    return { ok: false, error: attErr.message || "Gagal membaca hasil ujian." };
  }

  const readyRows = (attempts || []).filter(
    (item) => item.skor_akhir !== null && item.skor_akhir !== undefined
  );

  if (readyRows.length === 0) {
    return { ok: false, error: "Belum ada nilai ujian berstatus Selesai untuk disinkronkan." };
  }

  const { error: upsertErr } = await auth.supabase.from("grade_entries").upsert(
    readyRows.map((row) => ({
      assessment_id: exam.linked_assessment_id,
      class_id: exam.class_id,
      student_id: row.student_id,
      teacher_id: auth.user!.id,
      nilai: Number(row.skor_akhir),
      catatan: `Nilai CBT (${exam.kode_ujian})`,
    })),
    { onConflict: "assessment_id,student_id" }
  );

  if (upsertErr) {
    return { ok: false, error: upsertErr.message || "Gagal menyinkronkan nilai ke Buku Nilai." };
  }

  revalidateAllWorkspacePaths();
  return { ok: true, error: null, syncedCount: readyRows.length };
}

// --- Fase 3C: Super Admin SaaS Actions ---

async function requireSuperAdminAction() {
  const auth = await getActionSupabaseAndUser();
  if (!auth.supabase || !auth.user) {
    return { supabase: null, user: null, error: auth.error };
  }

  const { data: adminRow, error } = await auth.supabase
    .from("platform_admins")
    .select("user_id")
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (error || !adminRow) {
    return {
      supabase: null,
      user: null,
      error: "Akses ditolak: aksi ini hanya untuk Super Admin platform.",
    };
  }

  return { supabase: auth.supabase, user: auth.user, error: null };
}

/**
 * Extends a teacher's trial period and records an audit log entry under Super Admin RLS.
 */
export async function superAdminExtendTrialAction(payload: {
  teacherId: string;
  days: number;
  currentTrialEndsAt?: string | null;
}): Promise<{ ok: boolean; error: string | null }> {
  if (!payload.teacherId || !Number.isInteger(payload.days) || payload.days < 1 || payload.days > 365) {
    return { ok: false, error: "Jumlah hari perpanjangan trial tidak valid." };
  }

  const auth = await requireSuperAdminAction();
  if (!auth.supabase || !auth.user) {
    return { ok: false, error: auth.error };
  }

  const nowMs = Date.now();
  const currentMs = payload.currentTrialEndsAt ? new Date(payload.currentTrialEndsAt).getTime() : 0;
  const baseMs = Number.isFinite(currentMs) && currentMs > nowMs ? currentMs : nowMs;
  const nextEndIso = new Date(baseMs + payload.days * 24 * 60 * 60 * 1000).toISOString();

  const { error: upsertErr } = await auth.supabase.from("teacher_subscriptions").upsert(
    {
      teacher_id: payload.teacherId,
      plan_tier: "TRIAL",
      status: "ACTIVE",
      monthly_price: 0,
      starts_at: new Date().toISOString(),
      ends_at: nextEndIso,
      notes: `Perpanjangan trial +${payload.days} hari oleh Super Admin`,
      updated_by: auth.user.id,
    },
    { onConflict: "teacher_id" }
  );

  if (upsertErr) {
    return { ok: false, error: upsertErr.message || "Gagal memperpanjang masa trial guru." };
  }

  await auth.supabase.from("admin_audit_logs").insert({
    admin_id: auth.user.id,
    target_type: "TEACHER",
    target_id: payload.teacherId,
    action: "EXTEND_TRIAL",
    detail: { days: payload.days, ends_at: nextEndIso },
  });

  revalidateAllWorkspacePaths();
  return { ok: true, error: null };
}

/**
 * Updates an individual teacher subscription tier (`GURU_PRO`, `GURU_AI`, `FREE_LIMITED`, or `SUSPENDED`).
 */
export async function superAdminUpdateTeacherPlanAction(payload: {
  teacherId: string;
  planTier: TeacherPlanTier;
  status: SubscriptionStatus;
  monthlyPrice: number;
  durationDays?: number;
  notes?: string | null;
}): Promise<{ ok: boolean; error: string | null }> {
  if (!payload.teacherId) {
    return { ok: false, error: "Akun guru tidak valid." };
  }

  const auth = await requireSuperAdminAction();
  if (!auth.supabase || !auth.user) {
    return { ok: false, error: auth.error };
  }

  const days = payload.durationDays && payload.durationDays > 0 ? payload.durationDays : 30;
  const now = new Date();
  const endsAt =
    payload.planTier === "FREE_LIMITED" || payload.status === "SUSPENDED"
      ? null
      : new Date(now.getTime() + days * 24 * 60 * 60 * 1000).toISOString();

  const { error } = await auth.supabase.from("teacher_subscriptions").upsert(
    {
      teacher_id: payload.teacherId,
      plan_tier: payload.planTier,
      status: payload.status,
      monthly_price: Math.max(0, Math.round(payload.monthlyPrice)),
      starts_at: now.toISOString(),
      ends_at: endsAt,
      notes: payload.notes?.trim() || null,
      updated_by: auth.user.id,
    },
    { onConflict: "teacher_id" }
  );

  if (error) {
    return { ok: false, error: error.message || "Gagal memperbarui paket guru." };
  }

  await auth.supabase.from("admin_audit_logs").insert({
    admin_id: auth.user.id,
    target_type: "TEACHER",
    target_id: payload.teacherId,
    action: "UPDATE_TEACHER_PLAN",
    detail: {
      plan_tier: payload.planTier,
      status: payload.status,
      monthly_price: Math.max(0, Math.round(payload.monthlyPrice)),
      ends_at: endsAt,
    },
  });

  revalidateAllWorkspacePaths();
  return { ok: true, error: null };
}

/**
 * Updates a school tenant's license tier, per-student pricing, teacher incentive allocation, and expiry.
 */
export async function superAdminUpdateSchoolPlanAction(payload: {
  schoolId: string;
  planTier: SchoolPlanTier;
  status: SubscriptionStatus;
  seatLimit?: number | null;
  pricePerStudent: number;
  teacherIncentivePerStudent: number;
  durationDays?: number;
  notes?: string | null;
}): Promise<{ ok: boolean; error: string | null }> {
  if (!payload.schoolId) {
    return { ok: false, error: "Sekolah tidak valid." };
  }

  const auth = await requireSuperAdminAction();
  if (!auth.supabase || !auth.user) {
    return { ok: false, error: auth.error };
  }

  const days = payload.durationDays && payload.durationDays > 0 ? payload.durationDays : 365;
  const now = new Date();
  const endsAt =
    payload.planTier === "FREE"
      ? null
      : new Date(now.getTime() + days * 24 * 60 * 60 * 1000).toISOString();

  const { error } = await auth.supabase.from("school_subscriptions").upsert(
    {
      school_id: payload.schoolId,
      plan_tier: payload.planTier,
      status: payload.status,
      seat_limit:
        payload.seatLimit && payload.seatLimit > 0 ? Math.round(payload.seatLimit) : null,
      price_per_student: Math.max(0, Math.round(payload.pricePerStudent)),
      teacher_incentive_per_student: Math.max(
        0,
        Math.round(payload.teacherIncentivePerStudent)
      ),
      starts_at: now.toISOString(),
      ends_at: endsAt,
      notes: payload.notes?.trim() || null,
      updated_by: auth.user.id,
    },
    { onConflict: "school_id" }
  );

  if (error) {
    return { ok: false, error: error.message || "Gagal memperbarui lisensi sekolah." };
  }

  await auth.supabase.from("admin_audit_logs").insert({
    admin_id: auth.user.id,
    target_type: "SCHOOL",
    target_id: payload.schoolId,
    action: "UPDATE_SCHOOL_LICENSE",
    detail: {
      plan_tier: payload.planTier,
      status: payload.status,
      seat_limit: payload.seatLimit ?? null,
      price_per_student: payload.pricePerStudent,
      teacher_incentive_per_student: payload.teacherIncentivePerStudent,
    },
  });

  revalidateAllWorkspacePaths();
  return { ok: true, error: null };
}

/**
 * Updates school metadata (name, jenjang, NPSN, location) by Super Admin.
 */
export async function superAdminEditSchoolAction(payload: {
  schoolId: string;
  nama: string;
  jenjang: SchoolJenjang;
  npsn?: string | null;
  lokasi?: string | null;
}): Promise<{ ok: boolean; error: string | null }> {
  const check = validateSchoolEditInput({ nama: payload.nama, jenjang: payload.jenjang });
  if (!check.valid) {
    return { ok: false, error: check.error || "Data sekolah tidak valid." };
  }

  const auth = await requireSuperAdminAction();
  if (!auth.supabase || !auth.user) {
    return { ok: false, error: auth.error };
  }

  const { error } = await auth.supabase
    .from("schools")
    .update({
      nama: payload.nama.trim(),
      jenjang: payload.jenjang,
      npsn: payload.npsn?.trim() || null,
      lokasi: payload.lokasi?.trim() || null,
    })
    .eq("id", payload.schoolId);

  if (error) {
    return { ok: false, error: error.message || "Gagal memperbarui data sekolah." };
  }

  await auth.supabase.from("admin_audit_logs").insert({
    admin_id: auth.user.id,
    target_type: "SCHOOL",
    target_id: payload.schoolId,
    action: "EDIT_SCHOOL",
    detail: { nama: payload.nama.trim(), jenjang: payload.jenjang },
  });

  revalidateAllWorkspacePaths();
  return { ok: true, error: null };
}

/**
 * Merges a duplicate school tenant into a target school via SECURITY DEFINER RPC.
 */
export async function superAdminMergeSchoolsAction(payload: {
  sourceSchoolId: string;
  targetSchoolId: string;
}): Promise<{ ok: boolean; error: string | null }> {
  const auth = await requireSuperAdminAction();
  if (!auth.supabase || !auth.user) {
    return { ok: false, error: auth.error };
  }

  const { data, error } = await auth.supabase.rpc("super_admin_merge_schools", {
    p_source_school_id: payload.sourceSchoolId,
    p_target_school_id: payload.targetSchoolId,
  });

  if (error || !data || data.ok === false) {
    return {
      ok: false,
      error: data?.error || error?.message || "Gagal menggabungkan data sekolah.",
    };
  }

  revalidateAllWorkspacePaths();
  return { ok: true, error: null };
}

/**
 * Registers a new partner school tenant directly from the Super Admin cockpit
 * with an optional initial school subscription plan.
 */
export async function superAdminCreateSchoolAction(payload: {
  nama: string;
  jenjang: SchoolJenjang;
  npsn?: string | null;
  lokasi?: string | null;
  planTier: SchoolPlanTier;
  seatLimit?: number | null;
  pricePerStudent?: number;
  teacherIncentivePerStudent?: number;
  durationDays?: number;
  notes?: string | null;
}): Promise<{ ok: boolean; error: string | null }> {
  const check = validateSchoolEditInput({ nama: payload.nama, jenjang: payload.jenjang });
  if (!check.valid) {
    return { ok: false, error: check.error || "Data sekolah tidak valid." };
  }

  const auth = await requireSuperAdminAction();
  if (!auth.supabase || !auth.user) {
    return { ok: false, error: auth.error };
  }

  const { data: createdSchool, error: schoolErr } = await auth.supabase
    .from("schools")
    .insert({
      nama: payload.nama.trim(),
      jenjang: payload.jenjang,
      npsn: payload.npsn?.trim() || null,
      lokasi: payload.lokasi?.trim() || null,
      created_by: auth.user.id,
    })
    .select("id")
    .single();

  if (schoolErr || !createdSchool) {
    return { ok: false, error: schoolErr?.message || "Gagal mendaftarkan sekolah baru." };
  }

  if (payload.planTier !== "FREE") {
    const days = payload.durationDays && payload.durationDays > 0 ? payload.durationDays : 365;
    const now = new Date();
    const endsAt = new Date(now.getTime() + days * 24 * 60 * 60 * 1000).toISOString();

    const { error: subErr } = await auth.supabase.from("school_subscriptions").upsert(
      {
        school_id: createdSchool.id,
        plan_tier: payload.planTier,
        status: "ACTIVE",
        seat_limit:
          payload.seatLimit && payload.seatLimit > 0 ? Math.round(payload.seatLimit) : 100,
        price_per_student: Math.max(0, Math.round(payload.pricePerStudent ?? 15000)),
        teacher_incentive_per_student: Math.max(
          0,
          Math.round(payload.teacherIncentivePerStudent ?? 3000)
        ),
        starts_at: now.toISOString(),
        ends_at: endsAt,
        notes: payload.notes?.trim() || "Didaftarkan oleh Super Admin",
        updated_by: auth.user.id,
      },
      { onConflict: "school_id" }
    );

    if (subErr) {
      return {
        ok: false,
        error: subErr.message || "Sekolah tersimpan, tetapi gagal menyimpan lisensi awal.",
      };
    }
  }

  await auth.supabase.from("admin_audit_logs").insert({
    admin_id: auth.user.id,
    target_type: "SCHOOL",
    target_id: createdSchool.id,
    action: "CREATE_SCHOOL",
    detail: {
      nama: payload.nama.trim(),
      jenjang: payload.jenjang,
      plan_tier: payload.planTier,
    },
  });

  revalidateAllWorkspacePaths();
  return { ok: true, error: null };
}

/**
 * Toggles a school tenant operational status between ACTIVE and SUSPENDED.
 */
export async function superAdminToggleSchoolStatusAction(payload: {
  schoolId: string;
  nextStatus: "ACTIVE" | "SUSPENDED";
  currentPlanTier?: SchoolPlanTier;
  currentPricePerStudent?: number;
  currentIncentivePerStudent?: number;
  currentSeatLimit?: number | null;
}): Promise<{ ok: boolean; error: string | null }> {
  if (!payload.schoolId) {
    return { ok: false, error: "Sekolah tidak valid." };
  }

  const auth = await requireSuperAdminAction();
  if (!auth.supabase || !auth.user) {
    return { ok: false, error: auth.error };
  }

  const { error } = await auth.supabase.from("school_subscriptions").upsert(
    {
      school_id: payload.schoolId,
      plan_tier: payload.currentPlanTier ?? "FREE",
      status: payload.nextStatus,
      seat_limit: payload.currentSeatLimit ?? null,
      price_per_student: Math.max(0, Math.round(payload.currentPricePerStudent ?? 0)),
      teacher_incentive_per_student: Math.max(
        0,
        Math.round(payload.currentIncentivePerStudent ?? 0)
      ),
      updated_by: auth.user.id,
    },
    { onConflict: "school_id" }
  );

  if (error) {
    return { ok: false, error: error.message || "Gagal mengubah status operasional sekolah." };
  }

  await auth.supabase.from("admin_audit_logs").insert({
    admin_id: auth.user.id,
    target_type: "SCHOOL",
    target_id: payload.schoolId,
    action: "TOGGLE_SCHOOL_STATUS",
    detail: { status: payload.nextStatus },
  });

  revalidateAllWorkspacePaths();
  return { ok: true, error: null };
}
