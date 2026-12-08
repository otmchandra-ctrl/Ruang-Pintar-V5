import type { Metadata } from "next";
import { SuperAdminRouteView } from "@/components/admin/SuperAdminRouteView";

export const metadata: Metadata = {
  title: "Sekolah & Paket — Dashboard Super Admin",
  description:
    "Kelola daftar sekolah, tinjau guru di sekolah, dan atur paket berlangganan sekolah.",
};

export default function SuperAdminSchoolsPage() {
  return <SuperAdminRouteView mode="SEKOLAH" />;
}
