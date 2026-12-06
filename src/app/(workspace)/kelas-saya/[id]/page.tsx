import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ClassHubDetail, type ClassHubTab } from "@/components/teacher/ClassHubDetail";
import {
  requireWorkspaceContext,
  fetchTeacherClassesAndStudents,
  fetchTeacherSchedules,
  fetchTeacherAttendanceData,
} from "@/lib/auth/workspace-context";
import { getTodayJakartaDateString } from "@/lib/teacher/attendance";

export const metadata: Metadata = {
  title: "Detail Kelas — Ruang Pintar",
  description: "Ruang kerja terpadu untuk ringkasan kelas, siswa, dan presensi harian.",
};

export default async function ClassHubPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const [{ id }, query, { user }] = await Promise.all([
    params,
    searchParams,
    requireWorkspaceContext(),
  ]);

  const [{ classes, students }, schedules, { sessions, records }] = await Promise.all([
    fetchTeacherClassesAndStudents(user.id),
    fetchTeacherSchedules(user.id),
    fetchTeacherAttendanceData(user.id),
  ]);

  const classItem = classes.find((c) => c.id === id);
  if (!classItem) {
    notFound();
  }

  const rawTab = (query.tab || "").toUpperCase();
  const initialTab: ClassHubTab =
    rawTab === "SISWA" || rawTab === "PRESENSI" ? rawTab : "RINGKASAN";

  return (
    <ClassHubDetail
      teacherId={user.id}
      classItem={classItem}
      initialStudents={students.filter((s) => s.class_id === classItem.id)}
      classSchedules={schedules.filter((s) => s.class_id === classItem.id)}
      initialSessions={sessions.filter((s) => s.class_id === classItem.id)}
      initialRecords={records.filter((r) => r.class_id === classItem.id)}
      initialTab={initialTab}
      todayDateStr={getTodayJakartaDateString()}
    />
  );
}
