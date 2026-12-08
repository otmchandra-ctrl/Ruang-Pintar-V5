import type { Metadata } from "next";
import { SuperAdminRouteView } from "@/components/admin/SuperAdminRouteView";

export const metadata: Metadata = {
  title: "Dashboard Super Admin — Ruang Pintar",
  description:
    "Halaman pemilik platform Ruang Pintar untuk mengelola sekolah, paket berlangganan, dan akun guru.",
};

export default function SuperAdminPage() {
  return <SuperAdminRouteView mode="DASHBOARD" />;
}
