"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  X,
  LayoutDashboard,
  Calendar,
  GraduationCap,
  FileCheck,
  BookOpen,
  UserCheck,
  UserSquare2,
  Megaphone,
  CalendarDays,
  PlayCircle,
  School,
  LogOut,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { getFilteredNavigation, type ShellRole } from "./navigation";

const ICON_MAP: Record<string, LucideIcon> = {
  LayoutDashboard,
  Calendar,
  GraduationCap,
  FileCheck,
  BookOpen,
  UserCheck,
  UserSquare2,
  Megaphone,
  CalendarDays,
  PlayCircle,
  School,
};

export interface MobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  userRole: ShellRole;
  isSuperAdmin?: boolean;
}

export function MobileDrawer({
  isOpen,
  onClose,
  userRole,
  isSuperAdmin = false,
}: MobileDrawerProps) {
  const pathname = usePathname();
  const navigationGroups = getFilteredNavigation(userRole);

  React.useEffect(() => {
    onClose();
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  React.useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    if (isOpen) {
      document.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 md:hidden flex"
      role="dialog"
      aria-modal="true"
      aria-label="Menu Navigasi Mobile"
    >
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm"
      />

      <div className="relative flex flex-col w-[290px] max-w-[85vw] bg-gradient-to-b from-[#1D4ED8] via-[#2563EB] to-[#1E40AF] text-white h-full shadow-2xl z-10">
        <div className="flex h-16 items-center justify-between px-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white shadow-sm p-1">
              <Image
                src="/brand/ruang-pintar-mark.png"
                alt="Logo Ruang Pintar"
                width={24}
                height={24}
                className="h-auto w-auto object-contain"
              />
            </div>
            <span className="text-sm font-bold text-white">Ruang Pintar</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Menu"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-blue-200 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-4 no-scrollbar">
          {navigationGroups.map((group) => (
            <div key={group.id} className="space-y-1">
              <h4 className="px-3 text-[10px] font-bold text-blue-200/75 uppercase tracking-wider mb-1">
                {group.title}
              </h4>
              <nav aria-label={group.title} className="space-y-0.5">
                {group.items.map((item) => {
                  const IconComponent = ICON_MAP[item.iconName] || LayoutDashboard;
                  const isActive =
                    pathname === item.href ||
                    (item.href !== "/dashboard" && pathname.startsWith(item.href));

                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      prefetch={true}
                      onClick={onClose}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                        isActive
                          ? "bg-white text-[#1D4ED8] shadow-sm"
                          : "text-blue-100 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <IconComponent className="h-4 w-4 shrink-0" />
                      <span>{item.title}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>

        <div className="p-3 border-t border-white/10 space-y-1.5">
          {isSuperAdmin && (
            <Link
              href="/super-admin"
              prefetch={true}
              onClick={onClose}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-colors ${
                pathname.startsWith("/super-admin")
                  ? "bg-white text-[#1D4ED8] shadow-sm"
                  : "bg-amber-400/20 text-amber-100 border border-amber-300/30 hover:bg-amber-400/30"
              }`}
            >
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Super Admin SaaS</span>
            </Link>
          )}
          <form action="/api/auth/logout" method="POST">
            <button
              type="submit"
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-blue-100 hover:bg-rose-500/20 hover:text-rose-200 cursor-pointer"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span>Keluar</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
