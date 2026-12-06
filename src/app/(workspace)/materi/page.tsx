import type { Metadata } from "next";
import { MaterialsWorkspace } from "@/components/teacher/MaterialsWorkspace";
import {
  fetchTeacherClassesAndStudents,
  fetchTeacherMaterials,
  requireWorkspaceContext,
} from "@/lib/auth/workspace-context";

export const metadata: Metadata = {
  title: "Materi Pembelajaran — Ruang Pintar",
  description: "Kelola modul ajar, slide, LKPD, dan tautan belajar per kelas.",
};

export default async function MateriPage({
  searchParams,
}: {
  searchParams: Promise<{ classId?: string }>;
}) {
  const [params, { user }] = await Promise.all([searchParams, requireWorkspaceContext()]);

  const [{ classes }, materials] = await Promise.all([
    fetchTeacherClassesAndStudents(user.id),
    fetchTeacherMaterials(user.id),
  ]);

  return (
    <MaterialsWorkspace
      classes={classes}
      initialMaterials={materials}
      initialClassId={params.classId ?? null}
    />
  );
}
