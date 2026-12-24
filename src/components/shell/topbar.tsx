"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, PanelLeftClose, PanelLeft, Search, ChevronRight } from "lucide-react";
import { UserMenu } from "./user-menu";
import { ThemeSwitcher } from "./theme-switcher";
import type { BreadcrumbItem, ShellUser } from "./navigation";

export interface TopbarProps {
  user: ShellUser;
  breadcrumbItems?: BreadcrumbItem[];
  onOpenMobileDrawer: () => void;
  isSidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
}

const ROUTE_TITLES: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/kelas-saya": "Kelas Saya",
  "/data-siswa": "Data Siswa",
  "/materi": "Materi Pembelajaran",
  "/presensi-kelas": "Presensi & Jurnal",
  "/sesi-pembelajaran": "Pembelajaran & Tugas",
  "/penilaian": "Buku Nilai & Rapor",
  "/cbt-ujian": "CBT & Bank Soal",
  "/jadwal-saya": "Jadwal Mengajar",
  "/pengumuman": "Pesan & Pengumuman",
  "/kalender-akademik": "Kalender Akademik",
  "/profil": "Profil Saya",
  "/bantuan": "Pusat Bantuan",
  "/super-admin": "Dashboard",
  "/super-admin/sekolah": "Sekolah & Paket",
  "/super-admin/pengguna": "Guru & Wali Murid",
  "/super-admin/aktivitas": "Catatan Aktivitas",
};

function resolveBreadcrumbs(pathname: string, isSuperAdmin: boolean): BreadcrumbItem[] {
  const homeHref = isSuperAdmin ? "/super-admin" : "/dashboard";
  if (pathname === "/super-admin") {
    return [{ label: "Dashboard", href: "/super-admin", isCurrent: true }];
  }
  if (pathname === "/dashboard") {
    return [{ label: "Dashboard", href: "/dashboard", isCurrent: true }];
  }
  if (pathname.startsWith("/kelas-saya/")) {
    return [
      { label: "Dashboard", href: homeHref },
      { label: "Kelas Saya", href: "/kelas-saya" },
      { label: "Ruang Kelas", href: pathname, isCurrent: true },
    ];
  }
  const title = ROUTE_TITLES[pathname];
  if (!title) {
    return [{ label: "Dashboard", href: homeHref, isCurrent: true }];
  }
  return [
    { label: "Dashboard", href: homeHref },
    { label: title, href: pathname, isCurrent: true },
  ];
}

export function Topbar({
  user,
  breadcrumbItems,
  onOpenMobileDrawer,
  isSidebarCollapsed = false,
  onToggleSidebar,
}: TopbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const resolvedBreadcrumbs =
    breadcrumbItems ?? resolveBreadcrumbs(pathname, Boolean(user.is_super_admin));

  return (
    <header className="sticky top-0 z-40 flex h-20 w-full items-center justify-between bg-[#F8FAFC]/85 dark:bg-[#090D16]/85 backdrop-blur-xl px-4 sm:px-6 lg:px-8 border-b border-slate-200/50 dark:border-white/5 transition-colors duration-200">
      <div className="flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onOpenMobileDrawer}
          aria-label="Buka Menu Navigasi"
          className="md:hidden flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 rounded-full transition-colors cursor-pointer"
        >
          <Menu className="h-5 w-5" />
        </button>

        {onToggleSidebar && (
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label={isSidebarCollapsed ? "Perluas Sidebar" : "Ciutkan Sidebar"}
            title={isSidebarCollapsed ? "Perluas Sidebar (Ctrl+B)" : "Ciutkan Sidebar (Ctrl+B)"}
            className="hidden lg:flex h-10 w-10 items-center justify-center text-slate-400 hover:text-[#2563EB] hover:bg-slate-200/60 dark:hover:bg-slate-800 dark:hover:text-blue-400 rounded-xl transition-colors cursor-pointer flex-shrink-0"
          >
            {isSidebarCollapsed ? (
              <PanelLeft className="h-5 w-5" />
            ) : (
              <PanelLeftClose className="h-5 w-5" />
            )}
          </button>
        )}

        <div className="hidden md:flex items-center pl-1 max-w-sm lg:max-w-md xl:max-w-lg truncate">
          {resolvedBreadcrumbs.length > 1 ? (
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm">
              {resolvedBreadcrumbs.map((item, idx) => (
                <React.Fragment key={item.href}>
                  {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-slate-400" />}
                  {item.isCurrent ? (
                    <span className="font-bold text-slate-900 dark:text-slate-100">
                      {item.label}
                    </span>
                  ) : (
                    <Link
                      href={item.href}
                      className="font-medium text-slate-600 hover:text-blue-600 dark:text-slate-400"
                    >
                      {item.label}
                    </Link>
                  )}
                </React.Fragment>
              ))}
            </nav>
          ) : (
            <span className="text-base font-bold text-slate-800 dark:text-slate-100">
              {resolvedBreadcrumbs[0]?.label || "Dashboard"}
            </span>
          )}
        </div>
      </div>

      {user.role === "TEACHER" && !user.is_super_admin && (
        <div className="hidden lg:flex items-center flex-1 max-w-xs xl:max-w-sm mx-4">
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500 pointer-events-none" />
            <input
              type="search"
              placeholder="Cari kelas, siswa, atau materi..."
              aria-label="Cari kelas, siswa, atau materi"
              className="w-full pl-8.5 pr-3 py-1.5 rounded-xl bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200/60 dark:border-white/10 text-[13px] text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-all"
              onKeyDown={(e) => {
                if (e.key === "Enter" && e.currentTarget.value.trim()) {
                  router.push(`/kelas-saya?q=${encodeURIComponent(e.currentTarget.value.trim())}`);
                }
              }}
            />
          </div>
        </div>
      )}

      <div className="flex items-center gap-1.5 sm:gap-2">
        <ThemeSwitcher />
        <UserMenu user={user} />
      </div>
    </header>
  );
}
