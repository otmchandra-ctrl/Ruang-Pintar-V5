import {
  SuperAdminWorkspace,
  type SuperAdminSectionMode,
} from "@/components/admin/SuperAdminWorkspace";
import {
  fetchSuperAdminOverview,
  requireWorkspaceContext,
} from "@/lib/auth/workspace-context";

/**
 * Shared server-rendered view for Super Admin routes so auth, overview fetching,
 * and section mode wiring stay single-sourced across sub-pages.
 */
export async function SuperAdminRouteView({ mode }: { mode: SuperAdminSectionMode }) {
  const { user } = await requireWorkspaceContext();
  const { overview, authorized, schemaReady } = await fetchSuperAdminOverview();

  return (
    <SuperAdminWorkspace
      currentUserId={user.id}
      currentUserEmail={user.email}
      currentUserName={user.nama_lengkap}
      mode={mode}
      authorized={Boolean(user.is_super_admin) && authorized}
      schemaReady={schemaReady}
      overview={user.is_super_admin && authorized ? overview : null}
    />
  );
}
