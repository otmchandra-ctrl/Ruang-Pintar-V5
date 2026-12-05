import { Suspense } from "react";
import type { Metadata } from "next";
import { TeacherDashboard } from "@/components/dashboard/teacher-dashboard";
import { GuardianDashboard } from "@/components/dashboard/guardian-dashboard";
import { WorkspaceContentSkeleton } from "@/components/shell/workspace-skeleton";
import {
  requireWorkspaceContext,
  fetchTeacherClassesAndStudents,
} from "@/lib/auth/workspace-context";
import { computeTeacherDashboardMetrics } from "@/lib/teacher/classes";

export const metadata: Metadata = {
  title: "Dashboard — Ruang Pintar",
  description: "Portal operasional dan pembelajaran Ruang Pintar.",
};

async function DashboardContent() {
  const { user } = await requireWorkspaceContext();

  if (user.role === "GUARDIAN") {
    return <GuardianDashboard user={user} />;
  }

  const { classes, students } = await fetchTeacherClassesAndStudents(user.id);
  const metrics = computeTeacherDashboardMetrics(classes, students);

  return <TeacherDashboard user={user} classes={classes} metrics={metrics} />;
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<WorkspaceContentSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
