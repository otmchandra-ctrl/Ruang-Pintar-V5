import type { Metadata } from "next";
import { SuperAdminRouteView } from "@/components/admin/SuperAdminRouteView";

export const metadata: Metadata = {
  title: "Guru & Wali Murid — Dashboard Super Admin",
  description:
    "Kelola masa uji coba, paket langganan guru, dan daftar wali murid di Ruang Pintar.",
};

export default function SuperAdminUsersPage() {
  return <SuperAdminRouteView mode="PENGGUNA" />;
}
