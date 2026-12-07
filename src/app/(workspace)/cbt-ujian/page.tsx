import type { Metadata } from "next";
import { CbtWorkspace } from "@/components/teacher/CbtWorkspace";
import {
  fetchTeacherCbtData,
  fetchTeacherClassesAndStudents,
  requireWorkspaceContext,
} from "@/lib/auth/workspace-context";
import { getTodayJakartaDateString } from "@/lib/teacher/attendance";

export const metadata: Metadata = {
  title: "CBT & Bank Soal — Ruang Pintar",
  description:
    "Susun bank soal, buat paket ujian CBT dengan pengacakan soal & token akses, dan sinkronkan nilai otomatis ke Buku Nilai.",
};

export default async function CbtUjianPage() {
  const { user } = await requireWorkspaceContext();

  const [{ classes, students }, { questionBank, exams, examQuestions, attempts, schemaReady }] =
    await Promise.all([
      fetchTeacherClassesAndStudents(user.id),
      fetchTeacherCbtData(user.id),
    ]);

  return (
    <CbtWorkspace
      classes={classes}
      students={students}
      initialQuestionBank={questionBank}
      initialExams={exams}
      initialExamQuestions={examQuestions}
      initialAttempts={attempts}
      todayDateStr={getTodayJakartaDateString()}
      schemaReady={schemaReady}
    />
  );
}
