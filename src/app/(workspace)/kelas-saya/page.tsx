import type { Metadata } from "next";
import { ClassesManager } from "@/components/teacher/ClassesManager";
import {
  requireWorkspaceContext,
  fetchTeacherClassesAndStudents,
} from "@/lib/auth/workspace-context";

export const metadata: Metadata = {
  title: "Kelas Saya — Ruang Pintar",
  description: "Kelola kelas, mata pelajaran, dan daftar siswa Anda.",
};

export default async function KelasSayaPage({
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
      schoolJenjang={user.school_jenjang}
      initialClasses={classes}
      initialStudents={students}
      initialQuery={params.q || ""}
    />
  );
}
