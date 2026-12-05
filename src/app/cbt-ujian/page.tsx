import type { Metadata } from "next";
import { ModulePlaceholderPage } from "@/components/shell/module-coming-soon";

export const metadata: Metadata = { title: "CBT & Bank Soal — Ruang Pintar" };

export default function CbtUjianPage() {
  return (
    <ModulePlaceholderPage
      title="CBT Ujian Online & Bank Soal"
      description="Modul ujian CBT anti-curang dengan pengacakan soal dan koreksi nilai instan sedang disiapkan untuk tahap pengembangan berikutnya."
      breadcrumbLabel="CBT & Bank Soal"
      href="/cbt-ujian"
    />
  );
}
