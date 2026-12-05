import type { Metadata } from "next";
import { ModulePlaceholderPage } from "@/components/shell/module-coming-soon";

export const metadata: Metadata = { title: "Pesan & Pengumuman — Ruang Pintar" };

export default function PengumumanPage() {
  return (
    <ModulePlaceholderPage
      title="Pesan & Pengumuman Sekolah"
      description="Pusat pengumuman resmi sekolah dan siaran informasi wali murid akan hadir pada tahap berikutnya."
      breadcrumbLabel="Pengumuman"
      href="/pengumuman"
    />
  );
}
