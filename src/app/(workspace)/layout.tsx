import { Suspense, type ReactNode } from "react";
import { AcademicShell } from "@/components/shell/academic-shell";
import { WorkspaceShellSkeleton } from "@/components/shell/workspace-skeleton";
import { requireWorkspaceContext } from "@/lib/auth/workspace-context";

async function WorkspaceLayoutInner({ children }: { children: ReactNode }) {
  const { user } = await requireWorkspaceContext();
  return <AcademicShell user={user}>{children}</AcademicShell>;
}

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<WorkspaceShellSkeleton />}>
      <WorkspaceLayoutInner>{children}</WorkspaceLayoutInner>
    </Suspense>
  );
}
