import type { Metadata } from "next";
import { TeacherDashboard } from "@/components/dashboard/teacher-dashboard";
import { GuardianDashboard } from "@/components/dashboard/guardian-dashboard";
import {
  requireWorkspaceContext,
  fetchTeacherClassesAndStudents,
  fetchTeacherSchedules,
  fetchTeacherAttendanceData,
} from "@/lib/auth/workspace-context";
import { computeTeacherDashboardMetrics } from "@/lib/teacher/classes";
import { getTodayJakartaDateString } from "@/lib/teacher/attendance";

export const metadata: Metadata = {
  title: "Dashboard — Ruang Pintar",
  description: "Portal operasional dan pembelajaran Ruang Pintar.",
};

export default async function DashboardPage() {
  const { user } = await requireWorkspaceContext();

  if (user.role === "GUARDIAN") {
    return <GuardianDashboard user={user} />;
  }

  const [{ classes, students }, schedules, { sessions, records }] = await Promise.all([
    fetchTeacherClassesAndStudents(user.id),
    fetchTeacherSchedules(user.id),
    fetchTeacherAttendanceData(user.id),
  ]);
  const metrics = computeTeacherDashboardMetrics(classes, students);

  return (
    <TeacherDashboard
      user={user}
      classes={classes}
      schedules={schedules}
      attendanceSessions={sessions}
      attendanceRecords={records}
      todayDateStr={getTodayJakartaDateString()}
      metrics={metrics}
    />
  );
}
