"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Calendar,
  GraduationCap,
  FileCheck,
  BookOpen,
  UserCheck,
  UserSquare2,
  HelpCircle,
  Megaphone,
  School,
  PlayCircle,
  CalendarDays,
  User,
  LogOut,
  ArrowUpRight,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { getFilteredNavigation, type ShellUser } from "./navigation";

const ICON_MAP: Record<string, LucideIcon> = {
  LayoutDashboard,
  Calendar,
  GraduationCap,
  FileCheck,
  BookOpen,
  UserCheck,
  UserSquare2,
  Megaphone,
  School,
  PlayCircle,
  CalendarDays,
};

export interface SidebarProps {
  user: ShellUser;
  isCollapsed: boolean;
}

export function Sidebar({ user, isCollapsed }: SidebarProps) {
  const pathname = usePathname();
  const navigationGroups = getFilteredNavigation(user.role);
  const showUpgradeCard =
    !isCollapsed && user.role === "TEACHER" && user.teacher_mode === "TRIAL";

  return (
    <aside
      aria-label="Navigasi Utama"
      className={`hidden md:flex flex-col bg-gradient-to-b from-[#1D4ED8] via-[#2563EB] to-[#1E40AF] text-white transition-all duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] z-30 select-none flex-shrink-0 relative ${
        isCollapsed ? "w-18" : "w-18 xl:w-64"
      }`}
    >
      <div
        className={`flex h-16 items-center gap-3 flex-shrink-0 ${
          isCollapsed ? "justify-center px-0" : "justify-center xl:justify-start px-0 xl:px-5"
        }`}
      >
        <Link
          href="/dashboard"
          prefetch={true}
          className="flex items-center gap-3 overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded-xl"
          aria-label="Beranda Ruang Pintar"
        >
          <div
            className={`flex items-center justify-center bg-white shadow-[0_4px_12px_rgba(0,0,0,0.12)] p-1.5 flex-shrink-0 ${
              isCollapsed ? "h-10 w-10 rounded-full" : "h-9.5 w-9.5 rounded-full xl:rounded-xl"
            }`}
          >
            <Image
              src="/brand/ruang-pintar-mark.png"
              alt="Logo Ruang Pintar"
              width={28}
              height={28}
              priority
              className="size-full object-contain"
            />
          </div>
          {!isCollapsed && (
            <div className="hidden xl:flex flex-col overflow-hidden">
              <span className="text-base font-bold text-white tracking-tight leading-tight truncate">
                Ruang Pintar
              </span>
              <span className="text-[11px] text-blue-200/90 font-medium tracking-wide leading-tight truncate">
                Academic Learning Platform
              </span>
            </div>
          )}
        </Link>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden pt-1 pb-4 space-y-3 no-scrollbar">
        {navigationGroups.map((group) => (
          <div key={group.id} className="space-y-0.5">
            {!isCollapsed && (
              <h4 className="hidden xl:block px-5 text-[10px] font-bold text-blue-200/75 uppercase tracking-wider mb-1 truncate">
                {group.title}
              </h4>
            )}
            <nav aria-label={group.title} className="space-y-0.5">
              {group.items.map((item) => {
                const IconComponent = ICON_MAP[item.iconName] || LayoutDashboard;
                const isActive =
                  pathname === item.href ||
                  (item.href !== "/dashboard" && pathname.startsWith(item.href));

                return (
                  <div key={item.id} className="relative group">
                    <Link
                      href={item.href}
                      prefetch={true}
                      className={`flex items-center transition-all duration-150 min-h-[41px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
                        isActive
                          ? isCollapsed
                            ? "ml-3 mr-0 pl-0 pr-0 justify-center bg-[#F8FAFC] dark:bg-[#090D16] text-[#2563EB] dark:text-blue-400 font-bold rounded-l-2xl relative z-10 shadow-[-2px_0_10px_rgba(0,0,0,0.03)]"
                            : "ml-3 xl:ml-3.5 mr-0 pl-0 xl:pl-3.5 pr-0 xl:pr-3.5 justify-center xl:justify-start bg-[#F8FAFC] dark:bg-[#090D16] text-[#0F172A] dark:text-white font-bold rounded-l-2xl relative z-10 shadow-[-2px_0_10px_rgba(0,0,0,0.03)] gap-0 xl:gap-3"
                          : isCollapsed
                            ? "mx-3 p-2.5 justify-center rounded-xl text-blue-100/90 hover:bg-white/10 hover:text-white font-medium"
                            : "mx-3 xl:mx-3.5 px-0 xl:px-3.5 py-2 justify-center xl:justify-start rounded-xl text-blue-100/90 hover:bg-white/10 hover:text-white font-medium gap-0 xl:gap-3"
                      }`}
                      aria-current={isActive ? "page" : undefined}
                    >
                      {isActive && (
                        <>
                          <span
                            aria-hidden="true"
                            className="absolute -top-5 right-0 w-5 h-5 bg-transparent pointer-events-none rounded-br-2xl shadow-[8px_8px_0_0_#F8FAFC] dark:shadow-[8px_8px_0_0_#090D16]"
                          />
                          <span
                            aria-hidden="true"
                            className="absolute -bottom-5 right-0 w-5 h-5 bg-transparent pointer-events-none rounded-tr-2xl shadow-[8px_-8px_0_0_#F8FAFC] dark:shadow-[8px_-8px_0_0_#090D16]"
                          />
                        </>
                      )}

                      <IconComponent
                        className={`h-5 w-5 flex-shrink-0 transition-colors ${
                          isActive ? "text-[#2563EB]" : "text-blue-200/90 group-hover:text-white"
                        }`}
                      />
                      {!isCollapsed && (
                        <span className="hidden xl:inline truncate flex-1 text-xs sm:text-[13px]">
                          {item.title}
                        </span>
                      )}
                    </Link>

                    <div className="absolute left-full top-1/2 -translate-y-1/2 ml-3 hidden group-hover:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium whitespace-nowrap shadow-xl z-50 pointer-events-none">
                      <span>{item.title}</span>
                    </div>
                  </div>
                );
              })}
            </nav>
          </div>
        ))}

        {showUpgradeCard && (
          <div className="hidden xl:flex mx-3.5 my-2 p-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 shadow-[0_8px_20px_rgba(0,0,0,0.06)] flex-col gap-2">
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-lg bg-white/20 flex items-center justify-center flex-shrink-0 text-white">
                <GraduationCap className="h-3.5 w-3.5" />
              </div>
              <div className="flex flex-col overflow-hidden">
                <span className="text-[11px] font-bold text-white leading-tight">
                  Masa Uji Coba
                </span>
                <span className="text-[10px] text-blue-100/85 leading-tight truncate">
                  {user.is_trial_active
                    ? `Sisa trial ${user.trial_days_remaining} hari`
                    : "Aktifkan Guru Pro"}
                </span>
              </div>
            </div>
            <Link
              href="/#biaya"
              className="w-full py-1.5 rounded-lg bg-white text-[#2563EB] hover:bg-blue-50 text-[11px] font-bold shadow-sm transition-all text-center flex items-center justify-center gap-1"
            >
              <ArrowUpRight className="h-3.5 w-3.5" />
              <span>Lihat Paket Pro</span>
            </Link>
          </div>
        )}
      </div>

      <div className="p-2 border-t border-white/10 flex flex-col gap-0.5 flex-shrink-0">
        {user.is_super_admin && (
          <Link
            href="/super-admin"
            prefetch={true}
            aria-label="Super Admin SaaS"
            title="Super Admin SaaS"
            className={`flex items-center gap-3 rounded-xl text-xs font-bold transition-colors min-h-[36px] ${
              pathname.startsWith("/super-admin")
                ? "bg-white text-[#1D4ED8] shadow-sm"
                : "bg-amber-400/20 text-amber-100 hover:bg-amber-400/30 hover:text-white border border-amber-300/30"
            } ${
              isCollapsed
                ? "justify-center p-1.5"
                : "justify-center xl:justify-start p-1.5 xl:px-3 xl:py-1.5"
            }`}
          >
            <ShieldCheck className="h-4 w-4 flex-shrink-0" />
            {!isCollapsed && (
              <span className="hidden xl:inline truncate flex-1">Super Admin SaaS</span>
            )}
          </Link>
        )}

        <Link
          href="/profil"
          prefetch={true}
          aria-label="Profil Saya"
          title="Profil Saya"
          className={`flex items-center gap-3 rounded-xl text-xs font-medium text-blue-100/90 hover:bg-white/10 hover:text-white transition-colors min-h-[36px] ${
            isCollapsed
              ? "justify-center p-1.5"
              : "justify-center xl:justify-start p-1.5 xl:px-3 xl:py-1.5"
          }`}
        >
          <User className="h-4 w-4 text-blue-200/90 flex-shrink-0" />
          {!isCollapsed && <span className="hidden xl:inline truncate flex-1">Profil Saya</span>}
        </Link>

        <Link
          href="/bantuan"
          prefetch={true}
          aria-label="Pusat Bantuan"
          title="Pusat Bantuan"
          className={`flex items-center gap-3 rounded-xl text-xs font-medium text-blue-100/85 hover:bg-white/10 hover:text-white transition-colors min-h-[36px] ${
            isCollapsed
              ? "justify-center p-1.5"
              : "justify-center xl:justify-start p-1.5 xl:px-3 xl:py-1.5"
          }`}
        >
          <HelpCircle className="h-4 w-4 text-blue-200/90 flex-shrink-0" />
          {!isCollapsed && (
            <span className="hidden xl:inline truncate flex-1">Pusat Bantuan</span>
          )}
        </Link>

        <form action="/api/auth/logout" method="POST" className="w-full">
          <button
            type="submit"
            aria-label="Keluar"
            title="Keluar"
            className={`flex items-center gap-3 rounded-xl text-xs font-medium text-blue-100/80 hover:bg-rose-500/20 hover:text-rose-200 transition-colors min-h-[36px] cursor-pointer text-left w-full ${
              isCollapsed
                ? "justify-center p-1.5"
                : "justify-center xl:justify-start p-1.5 xl:px-3 xl:py-1.5"
            }`}
          >
            <LogOut className="h-4 w-4 text-blue-200/80 flex-shrink-0" />
            {!isCollapsed && <span className="hidden xl:inline truncate flex-1">Keluar</span>}
          </button>
        </form>
      </div>
    </aside>
  );
}
