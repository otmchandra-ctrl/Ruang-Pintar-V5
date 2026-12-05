import type { Metadata } from "next";
import { ModulePlaceholderPage } from "@/components/shell/module-coming-soon";

export const metadata: Metadata = { title: "Pusat Bantuan — Ruang Pintar" };

export default function BantuanPage() {
  return (
    <ModulePlaceholderPage
      title="Pusat Bantuan Ruang Pintar"
      description="Butuh bantuan menyiapkan kelas atau akun sekolah? Hubungi tim Ruang Pintar melalui WhatsApp resmi di beranda atau email halo@ruangpintar.id."
      breadcrumbLabel="Pusat Bantuan"
      href="/bantuan"
    />
  );
}
