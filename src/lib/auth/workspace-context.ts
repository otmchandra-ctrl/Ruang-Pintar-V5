import { cache } from "react";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  ensureProfileFromAuthUser,
  type UserProfileWithSchool,
} from "@/lib/auth/profile-service";
import { calculateTrialStatus } from "@/lib/auth/onboarding";
import type { ShellUser } from "@/components/shell/navigation";
import type { ClassSummaryRow, StudentSummaryRow } from "@/lib/teacher/classes";
import type { TeachingScheduleRow } from "@/lib/teacher/schedules";
import type { AttendanceRecordRow, TeachingSessionRow } from "@/lib/teacher/attendance";
import type { LearningMaterialRow } from "@/lib/teacher/materials";
import type { AssessmentRow, GradeEntryRow } from "@/lib/teacher/grades";

export interface WorkspaceSessionContext {
  user: ShellUser;
  profile: UserProfileWithSchool;
}

/**
 * Loads authenticated user & profile for workspace pages, deduplicated per request via React.cache.
 */
export const requireWorkspaceContext = cache(async (): Promise<WorkspaceSessionContext> => {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    redirect("/masuk");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/masuk");
  }

  const profile = await ensureProfileFromAuthUser(supabase, user);
  if (!profile) {
    redirect("/lengkapi-profil");
  }

  const trialStatus = calculateTrialStatus(profile.trial_ends_at);
  const schoolName = profile.school
    ? `${profile.school.nama} (${profile.school.jenjang})`
    : null;

  return {
    profile,
    user: {
      id: profile.id,
      email: profile.email,
      nama_lengkap: profile.nama_lengkap,
      role: profile.role,
      teacher_mode: profile.teacher_mode,
      school_name: schoolName,
      school_raw_name: profile.school?.nama ?? null,
      school_jenjang: profile.school?.jenjang ?? null,
      avatar_id: profile.avatar_id,
      onboarding_completed_at: profile.onboarding_completed_at,
      trial_days_remaining: trialStatus.daysRemaining,
      is_trial_active: trialStatus.isActive,
    },
  };
});

/**
 * Fetches classes and students owned by the authenticated teacher under RLS.
 */
export async function fetchTeacherClassesAndStudents(teacherId: string): Promise<{
  classes: ClassSummaryRow[];
  students: StudentSummaryRow[];
}> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { classes: [], students: [] };
  }

  const [classesRes, studentsRes] = await Promise.all([
    supabase
      .from("classes")
      .select("id, nama_kelas, mata_pelajaran, tingkat, tahun_ajaran, jp_per_minggu, menit_per_jp, join_code, created_at")
      .eq("teacher_id", teacherId)
      .order("created_at", { ascending: false }),
    supabase
      .from("students")
      .select("id, class_id, nama_lengkap, nisn, jenis_kelamin, created_at")
      .eq("teacher_id", teacherId)
      .order("nama_lengkap", { ascending: true }),
  ]);

  return {
    classes: (classesRes.data || []) as ClassSummaryRow[],
    students: (studentsRes.data || []) as StudentSummaryRow[],
  };
}

/**
 * Fetches weekly teaching schedules owned by the authenticated teacher under RLS.
 */
export async function fetchTeacherSchedules(
  teacherId: string
): Promise<TeachingScheduleRow[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return [];
  }

  const { data } = await supabase
    .from("teaching_schedules")
    .select(
      "id, class_id, hari, jam_ke_mulai, jam_ke_selesai, jam_mulai, jam_selesai, ruangan, catatan, created_at"
    )
    .eq("teacher_id", teacherId)
    .order("jam_mulai", { ascending: true });

  return (data || []) as TeachingScheduleRow[];
}

/**
 * Fetches teaching sessions (KBM & journal) and attendance records owned by the teacher.
 */
export async function fetchTeacherAttendanceData(teacherId: string): Promise<{
  sessions: TeachingSessionRow[];
  records: AttendanceRecordRow[];
}> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { sessions: [], records: [] };
  }

  const [sessionsRes, recordsRes] = await Promise.all([
    supabase
      .from("teaching_sessions")
      .select(
        "id, class_id, schedule_id, tanggal, jam_mulai, jam_selesai, topik_jurnal, catatan, status, created_at"
      )
      .eq("teacher_id", teacherId)
      .order("tanggal", { ascending: false })
      .order("jam_mulai", { ascending: false }),
    supabase
      .from("attendance_records")
      .select("id, session_id, class_id, student_id, status, catatan, created_at")
      .eq("teacher_id", teacherId),
  ]);

  return {
    sessions: (sessionsRes.data || []) as TeachingSessionRow[],
    records: (recordsRes.data || []) as AttendanceRecordRow[],
  };
}

/**
 * Fetches learning materials owned by the authenticated teacher under RLS.
 */
export async function fetchTeacherMaterials(
  teacherId: string
): Promise<LearningMaterialRow[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return [];
  }

  const { data } = await supabase
    .from("learning_materials")
    .select("id, class_id, judul, bab_topik, tipe, tautan_url, ringkasan, status, created_at")
    .eq("teacher_id", teacherId)
    .order("created_at", { ascending: false });

  return (data || []) as LearningMaterialRow[];
}

/**
 * Fetches assessments and student grade entries owned by the authenticated teacher under RLS.
 */
export async function fetchTeacherGradesData(teacherId: string): Promise<{
  assessments: AssessmentRow[];
  gradeEntries: GradeEntryRow[];
}> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { assessments: [], gradeEntries: [] };
  }

  const [assessmentsRes, entriesRes] = await Promise.all([
    supabase
      .from("assessments")
      .select("id, class_id, judul, kategori, tanggal, bobot, kkm, status, catatan, created_at")
      .eq("teacher_id", teacherId)
      .order("tanggal", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("grade_entries")
      .select("id, assessment_id, class_id, student_id, nilai, catatan, created_at")
      .eq("teacher_id", teacherId),
  ]);

  const rawEntries = (entriesRes.data || []) as Array<
    Omit<GradeEntryRow, "nilai"> & { nilai: number | string | null }
  >;

  return {
    assessments: (assessmentsRes.data || []) as AssessmentRow[],
    gradeEntries: rawEntries.map((entry) => ({
      ...entry,
      nilai: entry.nilai === null || entry.nilai === undefined ? null : Number(entry.nilai),
    })),
  };
}
