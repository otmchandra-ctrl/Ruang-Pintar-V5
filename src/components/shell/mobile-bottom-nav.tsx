"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Calendar,
  UserCheck,
  School,
  Menu,
  Megaphone,
  ShieldCheck,
  User,
  type LucideIcon,
} from "lucide-react";
import type { ShellRole } from "./navigation";

interface MobileNavItem {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
}

export function MobileBottomNav({
  userRole,
  isSuperAdmin = false,
  onOpenMenu,
}: {
  userRole: ShellRole;
  isSuperAdmin?: boolean;
  onOpenMenu: () => void;
}) {
  const pathname = usePathname();
  const items: MobileNavItem[] = isSuperAdmin
    ? [
        { id: "super-admin", label: "Super Admin", href: "/super-admin", icon: ShieldCheck },
        { id: "profile", label: "Profil", href: "/profil", icon: User },
      ]
    : userRole === "TEACHER"
      ? [
          { id: "home", label: "Beranda", href: "/dashboard", icon: LayoutDashboard },
          { id: "classes", label: "Kelas", href: "/kelas-saya", icon: School },
          { id: "attendance", label: "Presensi", href: "/presensi-kelas", icon: UserCheck },
          { id: "schedule", label: "Jadwal", href: "/jadwal-saya", icon: Calendar },
        ]
      : [
          { id: "home", label: "Beranda", href: "/dashboard", icon: LayoutDashboard },
          { id: "announcements", label: "Info", href: "/pengumuman", icon: Megaphone },
        ];

  return (
    <nav
      aria-label="Navigasi Bawah Mobile"
      className="fixed bottom-0 left-0 right-0 z-30 flex md:hidden items-center justify-around bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border-t border-slate-200/80 dark:border-blue-500/20 px-1.5 py-1.5 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]"
      style={{ paddingBottom: "max(0.45rem, env(safe-area-inset-bottom))" }}
    >
      {items.map((item) => {
        const Icon = item.icon;
        const isActive =
          item.href === "/dashboard"
            ? pathname === "/dashboard"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.id}
            href={item.href}
            prefetch={true}
            aria-current={isActive ? "page" : undefined}
            className={`flex flex-1 flex-col items-center justify-center py-1 px-1 rounded-xl min-h-[48px] transition-colors ${
              isActive
                ? "text-[#2563EB] dark:text-blue-400 font-bold"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-800"
            }`}
          >
            <Icon className="h-5 w-5" />
            <span className="text-[13px] mt-0.5">{item.label}</span>
          </Link>
        );
      })}

      <button
        type="button"
        onClick={onOpenMenu}
        className="flex flex-1 flex-col items-center justify-center py-1 px-1 rounded-xl min-h-[48px] text-slate-600 dark:text-slate-400 hover:text-slate-800 cursor-pointer"
      >
        <Menu className="h-5 w-5" />
        <span className="text-[13px] mt-0.5">Menu</span>
      </button>
    </nav>
  );
}
