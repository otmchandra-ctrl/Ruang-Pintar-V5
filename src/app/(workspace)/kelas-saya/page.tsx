import { Suspense } from "react";
import type { Metadata } from "next";
import { ClassesManager } from "@/components/teacher/ClassesManager";
import { WorkspaceContentSkeleton } from "@/components/shell/workspace-skeleton";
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
    <ClassesManager
      teacherId={user.id}
      schoolId={profile.school_id}
      initialClasses={classes}
      initialStudents={students}
      initialQuery={params.q || ""}
    />
  );
}

export default function KelasSayaPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  return (
    <Suspense fallback={<WorkspaceContentSkeleton />}>
      <KelasSayaContent searchParams={searchParams} />
    </Suspense>
  );
}
