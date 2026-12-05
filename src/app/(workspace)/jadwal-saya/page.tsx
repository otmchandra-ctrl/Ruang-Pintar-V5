import type { Metadata } from "next";
import { ModulePlaceholderPage } from "@/components/shell/module-coming-soon";

export const metadata: Metadata = { title: "Jadwal Mengajar — Ruang Pintar" };

export default function JadwalSayaPage() {
  return (
    <ModulePlaceholderPage
      title="Jadwal Mengajar Guru"
      description="Pengaturan jadwal jam pelajaran mingguan guru dan pengingat sesi KBM akan dihubungkan ke daftar kelas Anda."
      breadcrumbLabel="Jadwal Mengajar"
      href="/jadwal-saya"
    />
  );
}
