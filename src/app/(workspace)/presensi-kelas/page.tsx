import type { Metadata } from "next";
import { ModulePlaceholderPage } from "@/components/shell/module-coming-soon";

export const metadata: Metadata = { title: "Presensi & Jurnal — Ruang Pintar" };

export default function PresensiKelasPage() {
  return (
    <ModulePlaceholderPage
      title="Presensi Kilat & Jurnal KBM"
      description="Modul presensi harian kelas, pemindaian Vision AI, dan jurnal mengajar guru akan segera dihubungkan ke data kelas yang Anda buat di Kelas Saya."
      breadcrumbLabel="Presensi & Jurnal"
      href="/presensi-kelas"
    />
  );
}
