import type { Metadata } from "next";
import { ModulePlaceholderPage } from "@/components/shell/module-coming-soon";

export const metadata: Metadata = { title: "Buku Nilai & Rapor — Ruang Pintar" };

export default function PenilaianPage() {
  return (
    <ModulePlaceholderPage
      title="Buku Nilai & Leger Kurikulum Merdeka"
      description="Modul penilaian formatif, sumatif, dan rekap leger rapor otomatis akan terhubung langsung dengan daftar kelas dan siswa Anda."
      breadcrumbLabel="Buku Nilai & Rapor"
      href="/penilaian"
    />
  );
}
