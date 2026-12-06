import type { Metadata } from "next";
import { ClassesManager } from "@/components/teacher/ClassesManager";
import {
  requireWorkspaceContext,
  fetchTeacherClassesAndStudents,
  fetchTeacherSchedules,
  fetchTeacherAttendanceData,
  fetchTeacherMaterials,
} from "@/lib/auth/workspace-context";

export const metadata: Metadata = {
  title: "Kelas Saya — Ruang Pintar",
  description: "Kelola rombel, daftar siswa, jadwal, dan ruang kelas Anda.",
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

  const [{ classes, students }, schedules, { sessions }, materials] = await Promise.all([
    fetchTeacherClassesAndStudents(user.id),
    fetchTeacherSchedules(user.id),
    fetchTeacherAttendanceData(user.id),
    fetchTeacherMaterials(user.id),
  ]);

  return (
    <ClassesManager
      teacherId={user.id}
      teacherName={user.nama_lengkap}
      schoolId={profile.school_id}
      schoolJenjang={user.school_jenjang}
      initialClasses={classes}
      initialStudents={students}
      schedules={schedules}
      sessions={sessions}
      materials={materials}
      initialQuery={params.q || ""}
    />
  );
}
