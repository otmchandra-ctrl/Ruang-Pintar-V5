"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { ThemeProvider } from "./theme-provider";
import { WorkspaceToastProvider } from "@/components/ui/workspace-toast";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { MobileDrawer } from "./mobile-drawer";
import { MobileBottomNav } from "./mobile-bottom-nav";
import { AuthSuccessDialog } from "@/components/ui/auth-success-dialog";
import type { BreadcrumbItem, ShellUser } from "./navigation";

export interface AcademicShellProps {
  user: ShellUser;
  breadcrumbItems?: BreadcrumbItem[];
  children: React.ReactNode;
}

export function AcademicShell({
  user,
  breadcrumbItems,
  children,
}: AcademicShellProps) {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = React.useState(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = React.useState(false);
  const pathname = usePathname();
  const isTeacherWorkspace = user.role === "TEACHER";

  React.useEffect(() => {
    document.documentElement.classList.toggle("teacher-workspace", isTeacherWorkspace);
    return () => document.documentElement.classList.remove("teacher-workspace");
  }, [isTeacherWorkspace, pathname]);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setIsSidebarCollapsed((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <ThemeProvider>
      <WorkspaceToastProvider>
        <div
          className={`flex h-screen w-full overflow-hidden bg-[#F8FAFC] dark:bg-[#090D16] text-slate-900 dark:text-slate-100 transition-colors duration-200 ${
            isTeacherWorkspace ? "teacher-workspace" : ""
          }`}
        >
          <Sidebar user={user} isCollapsed={isSidebarCollapsed} />

          <MobileDrawer
            isOpen={isMobileDrawerOpen}
            onClose={() => setIsMobileDrawerOpen(false)}
            userRole={user.role}
            isSuperAdmin={Boolean(user.is_super_admin)}
          />

          <div className="flex flex-1 flex-col overflow-hidden relative rp-canvas-light dark:bg-[#090D16]">
            <Topbar
              user={user}
              breadcrumbItems={breadcrumbItems}
              onOpenMobileDrawer={() => setIsMobileDrawerOpen(true)}
              isSidebarCollapsed={isSidebarCollapsed}
              onToggleSidebar={() => setIsSidebarCollapsed((prev) => !prev)}
            />

            <main className="flex-1 overflow-y-auto overflow-x-hidden px-4 sm:px-6 lg:px-8 pb-24 md:pb-12 pt-2">
              <div className="w-full">{children}</div>
            </main>
          </div>

          <MobileBottomNav
            userRole={user.role}
            isSuperAdmin={Boolean(user.is_super_admin)}
            onOpenMenu={() => setIsMobileDrawerOpen(true)}
          />
          <React.Suspense fallback={null}>
            <AuthSuccessDialog />
          </React.Suspense>
        </div>
      </WorkspaceToastProvider>
    </ThemeProvider>
  );
}
