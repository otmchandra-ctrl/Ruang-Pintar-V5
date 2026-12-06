import type { Metadata } from "next";
import { ScheduleManager } from "@/components/teacher/ScheduleManager";
import {
  requireWorkspaceContext,
  fetchTeacherClassesAndStudents,
  fetchTeacherSchedules,
} from "@/lib/auth/workspace-context";

export const metadata: Metadata = {
  title: "Jadwal Mengajar — Ruang Pintar",
  description: "Kelola hari, jam ke-berapa, dan waktu mengajar per kelas.",
};

export default async function JadwalSayaPage() {
  const { user } = await requireWorkspaceContext();
  const [{ classes }, schedules] = await Promise.all([
    fetchTeacherClassesAndStudents(user.id),
    fetchTeacherSchedules(user.id),
  ]);

  return (
    <ScheduleManager
      teacherId={user.id}
      classes={classes}
      initialSchedules={schedules}
    />
  );
}
