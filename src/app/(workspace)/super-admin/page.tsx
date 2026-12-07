import type { Metadata } from "next";
import { SuperAdminWorkspace } from "@/components/admin/SuperAdminWorkspace";
import {
  fetchSuperAdminOverview,
  requireWorkspaceContext,
} from "@/lib/auth/workspace-context";

export const metadata: Metadata = {
  title: "Super Admin SaaS — Ruang Pintar",
  description:
    "Kokpit pemilik platform Ruang Pintar untuk manajemen sekolah, lisensi, dan langganan guru.",
};

export default async function SuperAdminPage() {
  const { user } = await requireWorkspaceContext();
  const { overview, authorized, schemaReady } = await fetchSuperAdminOverview();

  return (
    <SuperAdminWorkspace
      currentUserId={user.id}
      currentUserEmail={user.email}
      authorized={Boolean(user.is_super_admin) && authorized}
      schemaReady={schemaReady}
      overview={user.is_super_admin && authorized ? overview : null}
    />
  );
}
