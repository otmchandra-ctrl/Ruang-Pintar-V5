import type { Metadata } from "next";
import { ModulePlaceholderPage } from "@/components/shell/module-coming-soon";

export const metadata: Metadata = { title: "Materi Pembelajaran — Ruang Pintar" };

export default function MateriPage() {
  return (
    <ModulePlaceholderPage
      title="Materi & Perangkat Ajar"
      description="Modul pengelolaan silabus, bahan ajar, dan modul Kurikulum Merdeka sedang disiapkan untuk tahap rilis berikutnya. Anda sudah dapat menyiapkan daftar kelas dan siswa di Kelas Saya."
      breadcrumbLabel="Materi Pembelajaran"
      href="/materi"
    />
  );
}
