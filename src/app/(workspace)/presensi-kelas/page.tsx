import type { Metadata } from "next";
import { AttendanceWorkspace } from "@/components/teacher/AttendanceWorkspace";
import {
  requireWorkspaceContext,
  fetchTeacherClassesAndStudents,
  fetchTeacherSchedules,
  fetchTeacherAttendanceData,
  fetchTeacherMaterials,
} from "@/lib/auth/workspace-context";
import { getTodayJakartaDateString } from "@/lib/teacher/attendance";

export const metadata: Metadata = {
  title: "Presensi & Jurnal — Ruang Pintar",
  description: "Catat kehadiran siswa harian dan jurnal materi mengajar per kelas.",
};

export default async function PresensiKelasPage({
  searchParams,
}: {
  searchParams: Promise<{ classId?: string; quick?: string; tab?: string }>;
}) {
  const [{ user }, params] = await Promise.all([
    requireWorkspaceContext(),
    searchParams,
  ]);

  const [{ classes, students }, schedules, { sessions, records }, materials] =
    await Promise.all([
      fetchTeacherClassesAndStudents(user.id),
      fetchTeacherSchedules(user.id),
      fetchTeacherAttendanceData(user.id),
      fetchTeacherMaterials(user.id),
    ]);

  const rawTab = (params.tab || "").toUpperCase();
  const initialTab =
    rawTab === "RIWAYAT" || rawTab === "REKAP" ? rawTab : "CATAT";

  return (
    <AttendanceWorkspace
      classes={classes}
      students={students}
      schedules={schedules}
      materials={materials}
      initialSessions={sessions}
      initialRecords={records}
      initialClassId={params.classId || null}
      initialTab={initialTab}
      isQuickMode={params.quick === "1"}
      todayDateStr={getTodayJakartaDateString()}
    />
  );
}
