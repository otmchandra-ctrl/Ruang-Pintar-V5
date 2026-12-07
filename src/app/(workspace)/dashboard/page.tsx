import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { TeacherDashboard } from "@/components/dashboard/teacher-dashboard";
import { GuardianDashboard } from "@/components/dashboard/guardian-dashboard";
import {
  requireWorkspaceContext,
  fetchTeacherClassesAndStudents,
  fetchTeacherSchedules,
  fetchTeacherAttendanceData,
  fetchTeacherGradesData,
  fetchTeacherAssignmentsData,
  fetchTeacherCbtData,
} from "@/lib/auth/workspace-context";
import { computeTeacherDashboardMetrics } from "@/lib/teacher/classes";
import { getTodayJakartaDateString } from "@/lib/teacher/attendance";
import { computeClassPerformanceSummary } from "@/lib/teacher/grades";
import { countPendingUnlinkedAssignments } from "@/lib/teacher/assignments";

export const metadata: Metadata = {
  title: "Dashboard — Ruang Pintar",
  description: "Portal operasional dan pembelajaran Ruang Pintar.",
};

export default async function DashboardPage() {
  const { user } = await requireWorkspaceContext();

  if (user.is_super_admin) {
    redirect("/super-admin");
  }

  if (user.role === "GUARDIAN") {
    return <GuardianDashboard user={user} />;
  }

  const [
    { classes, students },
    schedules,
    { sessions, records },
    { assessments, gradeEntries },
    { assignments, submissions },
    { exams },
  ] = await Promise.all([
    fetchTeacherClassesAndStudents(user.id),
    fetchTeacherSchedules(user.id),
    fetchTeacherAttendanceData(user.id),
    fetchTeacherGradesData(user.id),
    fetchTeacherAssignmentsData(user.id),
    fetchTeacherCbtData(user.id),
  ]);
  const baseMetrics = computeTeacherDashboardMetrics(classes, students);
  const perfSummary = computeClassPerformanceSummary(classes, assessments, gradeEntries, students);
  const pendingUnlinkedAssignments = countPendingUnlinkedAssignments(
    assignments,
    students,
    submissions
  );
  const metrics = {
    ...baseMetrics,
    totalTugasPerluDiperiksa: perfSummary.pendingGradingCount + pendingUnlinkedAssignments,
    totalCbtAktif: exams.filter((exam) => exam.status === "AKTIF").length,
  };

  return (
    <TeacherDashboard
      user={user}
      classes={classes}
      schedules={schedules}
      attendanceSessions={sessions}
      attendanceRecords={records}
      assessments={assessments}
      gradeEntries={gradeEntries}
      todayDateStr={getTodayJakartaDateString()}
      metrics={metrics}
    />
  );
}
