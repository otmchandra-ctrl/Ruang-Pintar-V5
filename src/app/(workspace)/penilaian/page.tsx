import type { Metadata } from "next";
import { GradesWorkspace } from "@/components/teacher/GradesWorkspace";
import {
  fetchTeacherClassesAndStudents,
  fetchTeacherGradesData,
  requireWorkspaceContext,
} from "@/lib/auth/workspace-context";
import { getTodayJakartaDateString } from "@/lib/teacher/attendance";

export const metadata: Metadata = {
  title: "Buku Nilai & Leger — Ruang Pintar",
  description: "Input nilai formatif/sumatif dan ekspor leger Kurikulum Merdeka.",
};

export default async function PenilaianPage({
  searchParams,
}: {
  searchParams: Promise<{ classId?: string }>;
}) {
  const [params, { user }] = await Promise.all([searchParams, requireWorkspaceContext()]);

  const [{ classes, students }, { assessments, gradeEntries }] = await Promise.all([
    fetchTeacherClassesAndStudents(user.id),
    fetchTeacherGradesData(user.id),
  ]);

  return (
    <GradesWorkspace
      classes={classes}
      students={students}
      initialAssessments={assessments}
      initialEntries={gradeEntries}
      initialClassId={params.classId ?? null}
      todayDateStr={getTodayJakartaDateString()}
    />
  );
}
