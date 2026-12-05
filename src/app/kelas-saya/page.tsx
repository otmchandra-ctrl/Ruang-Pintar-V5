import { Suspense } from "react";
import type { Metadata } from "next";
import { AcademicShell } from "@/components/shell/academic-shell";
import { ClassesManager } from "@/components/teacher/ClassesManager";
import {
  requireWorkspaceContext,
  fetchTeacherClassesAndStudents,
} from "@/lib/auth/workspace-context";

export const metadata: Metadata = {
  title: "Kelas Saya — Ruang Pintar",
  description: "Kelola kelas, mata pelajaran, dan daftar siswa Anda.",
};

async function KelasSayaContent({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const [{ user, profile }, params] = await Promise.all([
    requireWorkspaceContext(),
    searchParams,
  ]);
  const { classes, students } = await fetchTeacherClassesAndStudents(user.id);

  return (
    <AcademicShell
      user={user}
      breadcrumbItems={[
        { label: "Dashboard", href: "/dashboard" },
        { label: "Kelas Saya", href: "/kelas-saya", isCurrent: true },
      ]}
    >
      <ClassesManager
        teacherId={user.id}
        schoolId={profile.school_id}
        initialClasses={classes}
        initialStudents={students}
        initialQuery={params.q || ""}
      />
    </AcademicShell>
  );
}

export default function KelasSayaPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center bg-[#F8FAFC] text-sm text-slate-600">
          Memuat daftar kelas...
        </div>
      }
    >
      <KelasSayaContent searchParams={searchParams} />
    </Suspense>
  );
}
