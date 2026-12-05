import { Suspense } from "react";
import type { Metadata } from "next";
import { AcademicShell } from "@/components/shell/academic-shell";
import { TeacherDashboard } from "@/components/dashboard/teacher-dashboard";
import { GuardianDashboard } from "@/components/dashboard/guardian-dashboard";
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

  const breadcrumbItems = [{ label: "Dashboard", href: "/dashboard", isCurrent: true }];

  if (user.role === "GUARDIAN") {
    return (
      <AcademicShell user={user} breadcrumbItems={breadcrumbItems}>
        <GuardianDashboard user={user} />
      </AcademicShell>
    );
  }

  const { classes, students } = await fetchTeacherClassesAndStudents(user.id);
  const metrics = computeTeacherDashboardMetrics(classes, students);

  return (
    <AcademicShell user={user} breadcrumbItems={breadcrumbItems}>
      <TeacherDashboard user={user} classes={classes} metrics={metrics} />
    </AcademicShell>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center bg-[#F8FAFC] text-sm text-slate-600">
          Memuat dashboard Ruang Pintar...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
