import type { ReactNode } from "react";
import { AcademicShell } from "@/components/shell/academic-shell";
import { requireWorkspaceContext } from "@/lib/auth/workspace-context";

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  const { user } = await requireWorkspaceContext();
  return <AcademicShell user={user}>{children}</AcademicShell>;
}
