import type { Metadata } from "next";
import { ModulePlaceholderPage } from "@/components/shell/module-coming-soon";

export const metadata: Metadata = { title: "Pembelajaran & Tugas — Ruang Pintar" };

export default function SesiPembelajaranPage() {
  return (
    <ModulePlaceholderPage
      title="Sesi Pembelajaran & Tugas"
      description="Modul sesi pembelajaran kelas dan penugasan siswa sedang disiapkan di atas fondasi Kelas Saya."
      breadcrumbLabel="Pembelajaran & Tugas"
      href="/sesi-pembelajaran"
    />
  );
}
