import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ClassHubDetail, type ClassHubTab } from "@/components/teacher/ClassHubDetail";
import {
  requireWorkspaceContext,
  fetchTeacherClassesAndStudents,
  fetchTeacherClassStudentAccounts,
  fetchTeacherSchedules,
  fetchTeacherAttendanceData,
  fetchTeacherMaterials,
  fetchTeacherGradesData,
  fetchTeacherAssignmentsData,
} from "@/lib/auth/workspace-context";
import { getTodayJakartaDateString } from "@/lib/teacher/attendance";
import { computeClassPerformanceSummary } from "@/lib/teacher/grades";

export const metadata: Metadata = {
  title: "Detail Kelas — Ruang Pintar",
  description: "Ruang kerja terpadu untuk ringkasan kelas, siswa, presensi harian, dan pengaturan kelas.",
};

export default async function ClassHubPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const [{ id }, query, { user }] = await Promise.all([
    params,
    searchParams,
    requireWorkspaceContext(),
  ]);

  const [
    { classes, students },
    schedules,
    { sessions, records },
    materials,
    { assessments, gradeEntries },
    { assignments },
  ] = await Promise.all([
    fetchTeacherClassesAndStudents(user.id),
    fetchTeacherSchedules(user.id),
    fetchTeacherAttendanceData(user.id),
    fetchTeacherMaterials(user.id),
    fetchTeacherGradesData(user.id),
    fetchTeacherAssignmentsData(user.id),
  ]);

  const classItem = classes.find((c) => c.id === id);
  if (!classItem) {
    notFound();
  }

  const { accounts: studentAccounts, schemaReady: studentPortalSchemaReady } =
    await fetchTeacherClassStudentAccounts(classItem.id);

  const rawTab = (query.tab || "").toUpperCase();
  const initialTab: ClassHubTab =
    rawTab === "SISWA" || rawTab === "PRESENSI" || rawTab === "PENGATURAN"
      ? rawTab
      : "RINGKASAN";

  const classMaterials = materials.filter((m) => m.class_id === classItem.id);
  const activeAssignmentsCount = assignments.filter(
    (a) => a.class_id === classItem.id && a.status === "AKTIF"
  ).length;
  const classAssessments = assessments.filter((a) => a.class_id === classItem.id);
  const classGradeEntries = gradeEntries.filter((g) => g.class_id === classItem.id);
  const perf = computeClassPerformanceSummary(
    [classItem],
    classAssessments,
    classGradeEntries
  );

  return (
    <ClassHubDetail
      teacherId={user.id}
      teacherName={user.nama_lengkap}
      classItem={classItem}
      initialStudents={students.filter((s) => s.class_id === classItem.id)}
      classSchedules={schedules.filter((s) => s.class_id === classItem.id)}
      initialSessions={sessions.filter((s) => s.class_id === classItem.id)}
      initialRecords={records.filter((r) => r.class_id === classItem.id)}
      materialsCount={classMaterials.length}
      activeAssignmentsCount={activeAssignmentsCount}
      classAssessments={classAssessments}
      classGradeEntries={classGradeEntries}
      classAverageScore={perf.perClassAverage.get(classItem.id) ?? null}
      initialTab={initialTab}
      initialStudentAccounts={studentAccounts}
      studentPortalSchemaReady={studentPortalSchemaReady}
      todayDateStr={getTodayJakartaDateString()}
    />
  );
}
