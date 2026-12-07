import type { Metadata } from "next";
import { AssignmentsWorkspace } from "@/components/teacher/AssignmentsWorkspace";
import {
  fetchTeacherAssignmentsData,
  fetchTeacherClassesAndStudents,
  requireWorkspaceContext,
} from "@/lib/auth/workspace-context";
import { getTodayJakartaDateString } from "@/lib/teacher/attendance";

export const metadata: Metadata = {
  title: "Pembelajaran & Tugas — Ruang Pintar",
  description: "Kelola penugasan siswa, status pengumpulan, dan sinkronisasi ke Buku Nilai.",
};

export default async function SesiPembelajaranPage({
  searchParams,
}: {
  searchParams: Promise<{ classId?: string }>;
}) {
  const [params, { user }] = await Promise.all([searchParams, requireWorkspaceContext()]);

  const [{ classes, students }, { assignments, submissions, schemaReady }] = await Promise.all([
    fetchTeacherClassesAndStudents(user.id),
    fetchTeacherAssignmentsData(user.id),
  ]);

  return (
    <AssignmentsWorkspace
      classes={classes}
      students={students}
      initialAssignments={assignments}
      initialSubmissions={submissions}
      initialClassId={params.classId ?? null}
      todayDateStr={getTodayJakartaDateString()}
      schemaReady={schemaReady}
    />
  );
}
