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
import type {
  AssignmentRow,
  AssignmentSubmissionRow,
} from "@/lib/teacher/assignments";
import type {
  CbtAttemptRow,
  CbtExamQuestionRow,
  CbtExamRow,
  CbtOptionItem,
  CbtQuestionBankRow,
} from "@/lib/teacher/cbt";
import {
  isTeacherPaidPlanCode,
  resolveEffectiveTeacherPlan,
  type SchoolSubscriptionRecord,
  type SuperAdminOverviewPayload,
  type TeacherSubscriptionRecord,
} from "@/lib/admin/super-admin";
import type { StudentAccountStatus } from "@/lib/student/portal";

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

  let isSuperAdmin = false;
  const { data: adminRow, error: adminErr } = await supabase
    .from("platform_admins")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!adminErr && adminRow) {
    isSuperAdmin = true;
  } else {
    try {
      await supabase.rpc("record_user_daily_activity");
    } catch {
      // Non-blocking when migration 0014 has not been applied yet
    }
  }

  const trialStatus = calculateTrialStatus(profile.trial_ends_at);
  const schoolName = profile.school
    ? `${profile.school.nama} (${profile.school.jenjang})`
    : null;

  let hasPaidPlan = false;
  let activePlanCode: string | null = null;
  let activePlanLabel: string | null = null;

  if (!isSuperAdmin && profile.role === "TEACHER") {
    try {
      const [tSubRes, sSubRes] = await Promise.all([
        supabase
          .from("teacher_subscriptions")
          .select("plan_tier, status, monthly_price, starts_at, ends_at, notes")
          .eq("teacher_id", profile.id)
          .maybeSingle(),
        profile.school_id
          ? supabase
              .from("school_subscriptions")
              .select(
                "plan_tier, status, seat_limit, price_per_student, teacher_incentive_per_student, starts_at, ends_at, notes"
              )
              .eq("school_id", profile.school_id)
              .maybeSingle()
          : Promise.resolve({ data: null, error: null }),
      ]);

      const effective = resolveEffectiveTeacherPlan({
        teacherMode: profile.teacher_mode,
        trialEndsAt: profile.trial_ends_at,
        teacherSub: (tSubRes.data as TeacherSubscriptionRecord | null) ?? null,
        schoolSub: (sSubRes.data as SchoolSubscriptionRecord | null) ?? null,
      });

      hasPaidPlan = isTeacherPaidPlanCode(effective.code);
      activePlanCode = effective.code;
      activePlanLabel = effective.label;
    } catch {
      // Degrade gracefully when subscription tables have not been migrated yet
    }
  }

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
      is_super_admin: isSuperAdmin,
      has_paid_plan: hasPaidPlan,
      active_plan_code: activePlanCode,
      active_plan_label: activePlanLabel,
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

/**
 * Fetches assignments and submission records owned by the authenticated teacher under RLS.
 * Degrades gracefully when migration 0010 has not yet been applied.
 */
export async function fetchTeacherAssignmentsData(teacherId: string): Promise<{
  assignments: AssignmentRow[];
  submissions: AssignmentSubmissionRow[];
  schemaReady: boolean;
}> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { assignments: [], submissions: [], schemaReady: false };
  }

  const [assignmentsRes, submissionsRes] = await Promise.all([
    supabase
      .from("assignments")
      .select(
        "id, class_id, linked_assessment_id, judul, jenis, deskripsi, tautan_url, tanggal_tenggat, jam_tenggat, status, created_at"
      )
      .eq("teacher_id", teacherId)
      .order("tanggal_tenggat", { ascending: true })
      .order("created_at", { ascending: false }),
    supabase
      .from("assignment_submissions")
      .select(
        "id, assignment_id, class_id, student_id, status, nilai, catatan, dikumpulkan_at, created_at"
      )
      .eq("teacher_id", teacherId),
  ]);

  if (assignmentsRes.error || submissionsRes.error) {
    return { assignments: [], submissions: [], schemaReady: false };
  }

  const rawSubs = (submissionsRes.data || []) as Array<
    Omit<AssignmentSubmissionRow, "nilai"> & { nilai: number | string | null }
  >;

  return {
    assignments: (assignmentsRes.data || []) as AssignmentRow[],
    submissions: rawSubs.map((sub) => ({
      ...sub,
      nilai: sub.nilai === null || sub.nilai === undefined ? null : Number(sub.nilai),
    })),
    schemaReady: true,
  };
}

/**
 * Fetches CBT question bank items, exam packages, exam questions, and student attempts under RLS.
 * Degrades gracefully when migration 0011 has not yet been applied.
 */
export async function fetchTeacherCbtData(teacherId: string): Promise<{
  questionBank: CbtQuestionBankRow[];
  exams: CbtExamRow[];
  examQuestions: CbtExamQuestionRow[];
  attempts: CbtAttemptRow[];
  schemaReady: boolean;
}> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      questionBank: [],
      exams: [],
      examQuestions: [],
      attempts: [],
      schemaReady: false,
    };
  }

  const [questionsRes, examsRes, examQuestionsRes, attemptsRes] = await Promise.all([
    supabase
      .from("cbt_question_bank")
      .select(
        "id, class_id, mata_pelajaran, topik, tipe, tingkat_kesulitan, pertanyaan, opsi_json, kunci_jawaban, poin, pembahasan, created_at"
      )
      .eq("teacher_id", teacherId)
      .order("created_at", { ascending: false }),
    supabase
      .from("cbt_exams")
      .select(
        "id, class_id, linked_assessment_id, kode_ujian, token_akses, judul, deskripsi, durasi_menit, tanggal_mulai, jam_mulai, tanggal_selesai, jam_selesai, acak_soal, acak_opsi, tampilkan_skor, kkm, status, created_at"
      )
      .eq("teacher_id", teacherId)
      .order("tanggal_mulai", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("cbt_exam_questions")
      .select("id, exam_id, question_id, urutan, tipe, pertanyaan, opsi_json, kunci_jawaban, poin")
      .eq("teacher_id", teacherId)
      .order("urutan", { ascending: true }),
    supabase
      .from("cbt_attempts")
      .select(
        "id, exam_id, class_id, student_id, status, jawaban_json, skor_esai_json, skor_otomatis, skor_akhir, jumlah_benar, jumlah_soal, tab_switch_count, durasi_detik, mulai_at, selesai_at, catatan_guru"
      )
      .eq("teacher_id", teacherId),
  ]);

  if (
    questionsRes.error ||
    examsRes.error ||
    examQuestionsRes.error ||
    attemptsRes.error
  ) {
    return {
      questionBank: [],
      exams: [],
      examQuestions: [],
      attempts: [],
      schemaReady: false,
    };
  }

  const rawQuestions = (questionsRes.data || []) as Array<
    Omit<CbtQuestionBankRow, "opsi_json"> & { opsi_json: CbtOptionItem[] | null }
  >;

  const rawExamQuestions = (examQuestionsRes.data || []) as Array<
    Omit<CbtExamQuestionRow, "opsi_json"> & { opsi_json: CbtOptionItem[] | null }
  >;

  const rawAttempts = (attemptsRes.data || []) as Array<
    Omit<CbtAttemptRow, "skor_otomatis" | "skor_akhir" | "jawaban_json" | "skor_esai_json"> & {
      skor_otomatis: number | string;
      skor_akhir: number | string | null;
      jawaban_json: Record<string, string> | null;
      skor_esai_json: Record<string, number> | null;
    }
  >;

  return {
    questionBank: rawQuestions.map((q) => ({
      ...q,
      opsi_json: Array.isArray(q.opsi_json) ? q.opsi_json : [],
    })),
    exams: (examsRes.data || []) as CbtExamRow[],
    examQuestions: rawExamQuestions.map((eq) => ({
      ...eq,
      opsi_json: Array.isArray(eq.opsi_json) ? eq.opsi_json : [],
    })),
    attempts: rawAttempts.map((a) => ({
      ...a,
      jawaban_json: a.jawaban_json ?? {},
      skor_esai_json: a.skor_esai_json ?? {},
      skor_otomatis: Number(a.skor_otomatis ?? 0),
      skor_akhir:
        a.skor_akhir === null || a.skor_akhir === undefined ? null : Number(a.skor_akhir),
    })),
    schemaReady: true,
  };
}

/**
 * Loads cross-tenant SaaS overview data via SECURITY DEFINER RPC for verified Super Admins.
 * Degrades gracefully when migration 0012 has not yet been applied.
 */
export async function fetchSuperAdminOverview(): Promise<{
  overview: SuperAdminOverviewPayload | null;
  authorized: boolean;
  schemaReady: boolean;
}> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { overview: null, authorized: false, schemaReady: false };
  }

  const { data, error } = await supabase.rpc("get_super_admin_overview");
  if (error) {
    return { overview: null, authorized: false, schemaReady: false };
  }

  if (!data || data.ok === false) {
    return { overview: null, authorized: false, schemaReady: true };
  }

  return {
    overview: {
      counts: data.counts,
      activity_days: data.activity_days,
      user_traffic_days: data.user_traffic_days,
      attendance_summary: data.attendance_summary,
      schools: Array.isArray(data.schools) ? data.schools : [],
      teachers: Array.isArray(data.teachers) ? data.teachers : [],
      guardians: Array.isArray(data.guardians) ? data.guardians : [],
      audit_logs: Array.isArray(data.audit_logs) ? data.audit_logs : [],
    } as SuperAdminOverviewPayload,
    authorized: true,
    schemaReady: true,
  };
}

/**
 * Fetches student portal account statuses for one teacher-owned class via RPC.
 * Degrades gracefully when migration 0015 has not yet been applied.
 */
export async function fetchTeacherClassStudentAccounts(classId: string): Promise<{
  accounts: StudentAccountStatus[];
  schemaReady: boolean;
}> {
  const supabase = await createSupabaseServerClient();
  if (!supabase || !classId) {
    return { accounts: [], schemaReady: false };
  }

  const { data, error } = await supabase.rpc("teacher_get_class_student_accounts", {
    p_class_id: classId,
  });

  if (error || !data) {
    return { accounts: [], schemaReady: false };
  }

  const res = data as { ok?: boolean; accounts?: StudentAccountStatus[] };
  if (!res.ok) {
    return { accounts: [], schemaReady: true };
  }

  return {
    accounts: Array.isArray(res.accounts) ? res.accounts : [],
    schemaReady: true,
  };
}
