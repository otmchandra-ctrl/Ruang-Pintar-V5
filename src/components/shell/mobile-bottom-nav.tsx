"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Calendar,
  UserCheck,
  School,
  User,
  Megaphone,
  ShieldCheck,
  Users,
  Activity,
  type LucideIcon,
} from "lucide-react";
import type { ShellRole } from "./navigation";
import {
  getMobileNavActiveIndex,
  getTeacherMobileNavItems,
} from "@/lib/teacher/mobile-shell";

const ICON_MAP: Record<string, LucideIcon> = {
  home: LayoutDashboard,
  schedule: Calendar,
  attendance: UserCheck,
  classes: School,
  profile: User,
  announcements: Megaphone,
  "super-admin": ShieldCheck,
  schools: School,
  users: Users,
  activity: Activity,
};

export function MobileBottomNav({
  userRole,
  isSuperAdmin = false,
}: {
  userRole: ShellRole;
  isSuperAdmin?: boolean;
  onOpenMenu?: () => void;
}) {
  const pathname = usePathname();
  const items = React.useMemo(
    () => getTeacherMobileNavItems(userRole, isSuperAdmin),
    [userRole, isSuperAdmin]
  );

  const activeIndex = getMobileNavActiveIndex(pathname, items);
  const count = Math.max(items.length, 1);
  const stepPct = 100 / count;
  const centerPct = activeIndex * stepPct + stepPct / 2;

  return (
    <nav
      aria-label="Navigasi Bawah Mobile"
      className="fixed bottom-0 left-0 right-0 z-30 md:hidden pointer-events-none select-none"
    >
      <div className="relative w-full pointer-events-auto drop-shadow-[0_-6px_18px_rgba(15,23,42,0.08)] dark:drop-shadow-[0_-6px_20px_rgba(0,0,0,0.45)]">
        {/* Sliding Curved-Notch Background Layer */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 bottom-0 flex items-stretch pointer-events-none overflow-hidden"
        >
          {/* Left Wing */}
          <div
            className="bg-white dark:bg-[#10182B] border-t border-slate-200/80 dark:border-slate-700/70 rounded-tl-2xl transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] shrink-0"
            style={{ width: `max(0px, calc(${centerPct}% - 34px))` }}
          />

          {/* Sliding 68px Curved Basin Cutout */}
          <div className="w-[68px] shrink-0 relative">
            <svg
              viewBox="0 0 68 64"
              preserveAspectRatio="none"
              className="w-full h-full block"
            >
              <path
                d="M 0,0 C 12,0 16,26 34,26 C 52,26 56,0 68,0 L 68,64 L 0,64 Z"
                fill="currentColor"
                className="text-white dark:text-[#10182B]"
              />
              <path
                d="M 0,0.5 C 12,0.5 16,26 34,26 C 52,26 56,0.5 68,0.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
                className="text-slate-200/80 dark:text-slate-700/70"
              />
            </svg>
          </div>

          {/* Right Wing */}
          <div className="flex-1 bg-white dark:bg-[#10182B] border-t border-slate-200/80 dark:border-slate-700/70 rounded-tr-2xl" />
        </div>

        {/* Interactive Tab Slots */}
        <div
          className="relative grid items-end px-1 pt-2"
          style={{
            gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))`,
            paddingBottom: "max(0.55rem, env(safe-area-inset-bottom))",
          }}
        >
          {items.map((item, idx) => {
            const Icon = ICON_MAP[item.id] ?? LayoutDashboard;
            const isActive = idx === activeIndex;

            return (
              <Link
                key={item.id}
                href={item.href}
                prefetch={true}
                aria-current={isActive ? "page" : undefined}
                className="flex flex-col items-center justify-end min-h-[52px] pb-0.5 relative cursor-pointer group"
              >
                {isActive ? (
                  <>
                    {/* Floating Circular Medallion in Blue & White */}
                    <span className="-mt-7 mb-1 w-12 h-12 rounded-full bg-white dark:bg-[#16233E] border-[3px] border-[#2563EB] dark:border-blue-500 text-[#2563EB] dark:text-blue-400 shadow-[0_8px_18px_rgba(37,99,235,0.28)] dark:shadow-[0_8px_22px_rgba(37,99,235,0.45)] flex items-center justify-center transition-transform duration-300 scale-100">
                      <Icon className="w-5 h-5" strokeWidth={2.2} />
                    </span>
                    <span className="text-[12px] font-bold text-[#1D57B5] dark:text-blue-400 leading-tight">
                      {item.label}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="w-9 h-7 flex items-center justify-center text-slate-500 dark:text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-200 transition-colors">
                      <Icon className="w-5 h-5" strokeWidth={1.8} />
                    </span>
                    <span className="text-[12px] font-medium text-slate-500 dark:text-slate-400 leading-tight">
                      {item.label}
                    </span>
                  </>
                )}
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
