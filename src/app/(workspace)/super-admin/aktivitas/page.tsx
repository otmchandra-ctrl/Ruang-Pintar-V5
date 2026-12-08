import type { Metadata } from "next";
import { SuperAdminRouteView } from "@/components/admin/SuperAdminRouteView";

export const metadata: Metadata = {
  title: "Catatan Aktivitas — Dashboard Super Admin",
  description:
    "Riwayat lengkap perubahan paket guru, paket sekolah, dan data sekolah oleh Super Admin.",
};

export default function SuperAdminActivityPage() {
  return <SuperAdminRouteView mode="LOG" />;
}
