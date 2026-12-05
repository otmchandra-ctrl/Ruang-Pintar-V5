import type { Metadata } from "next";
import { ModulePlaceholderPage } from "@/components/shell/module-coming-soon";

export const metadata: Metadata = { title: "Kalender Akademik — Ruang Pintar" };

export default function KalenderAkademikPage() {
  return (
    <ModulePlaceholderPage
      title="Kalender Akademik"
      description="Agenda akademik, jadwal PTS/PAS, dan hari libur sekolah akan tampil pada halaman ini setelah modul jadwal diaktifkan."
      breadcrumbLabel="Kalender Akademik"
      href="/kalender-akademik"
    />
  );
}
