"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { User, Power, KeyRound, ChevronDown, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { ShellUser } from "./navigation";
import { getAvatarPreset } from "@/lib/teacher/onboarding-wizard";

const emptySubscribe = () => () => {};

export function UserMenu({ user }: { user: ShellUser }) {
  const isMounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [isOpen, setIsOpen] = React.useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  React.useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
        setIsLogoutModalOpen(false);
      }
    }
    if (isOpen || isLogoutModalOpen) {
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isLogoutModalOpen]);

  const roleMeta = user.is_super_admin
    ? { label: "Super Admin", variant: "warning" as const }
    : user.role === "TEACHER"
      ? { label: "Guru", variant: "cobalt" as const }
      : { label: "Wali Murid", variant: "warning" as const };

  const initials =
    user.nama_lengkap
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((n) => n[0])
      .join("")
      .toUpperCase() || user.email.slice(0, 2).toUpperCase();

  const avatar = getAvatarPreset(user.avatar_id);

  return (
    <div className="relative shrink-0" ref={menuRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="true"
        aria-label="Menu Pengguna"
        className="flex items-center gap-2 sm:gap-2.5 min-h-[44px] p-1 sm:p-1.5 sm:pl-2 sm:pr-2.5 rounded-2xl hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
      >
        <div
          title={avatar.name}
          className={`flex h-8 w-8 sm:h-8.5 sm:w-8.5 items-center justify-center rounded-full bg-gradient-to-br ${avatar.bgGradient} text-white text-sm shadow-xs overflow-hidden shrink-0 ring-1 ring-slate-200 dark:ring-slate-700`}
        >
          {user.avatar_id ? (
            <span aria-hidden="true">{avatar.symbol}</span>
          ) : (
            <span className="text-[13px] font-bold">{initials}</span>
          )}
        </div>
        <div className="hidden sm:flex flex-col text-left">
          <span className="text-[13px] font-semibold text-slate-800 dark:text-slate-200 leading-tight max-w-[140px] truncate">
            {user.nama_lengkap}
          </span>
          <span className="text-[13px] text-slate-600 dark:text-slate-400 font-normal leading-tight">
            {roleMeta.label}
          </span>
        </div>
        <ChevronDown
          className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-160 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-64 max-w-[calc(100vw-1.5rem)] origin-top-right rounded-2xl bg-white dark:bg-[#131C31] p-1.5 shadow-[0_24px_60px_rgba(2,6,23,0.4)] border border-slate-200 dark:border-slate-700/80 z-50">
          <div className="p-3 border-b border-slate-100 dark:border-slate-800 mb-1 flex items-center gap-2.5">
            <div
              className={`size-10 rounded-full bg-gradient-to-br ${avatar.bgGradient} text-white text-base flex items-center justify-center shrink-0 ring-1 ring-slate-200 dark:ring-slate-700`}
            >
              {user.avatar_id ? (
                <span aria-hidden="true">{avatar.symbol}</span>
              ) : (
                <span className="text-[13px] font-bold">{initials}</span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between mb-0.5">
                <span className="text-[13px] font-normal text-slate-600 dark:text-slate-400">Akun Aktif</span>
                <Badge variant={roleMeta.variant}>{roleMeta.label}</Badge>
              </div>
              <p className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                {user.nama_lengkap}
              </p>
              <p className="text-[13px] text-slate-600 dark:text-slate-400 truncate">
                {user.email}
              </p>
            </div>
          </div>

          <div className="space-y-0.5">
            <Link
              href="/profil"
              onClick={() => setIsOpen(false)}
              className="w-full flex items-center gap-2.5 p-2 rounded-xl text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300 group cursor-pointer"
            >
              <div className="h-7 w-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400">
                <User className="h-4 w-4" />
              </div>
              <span className="text-[13px] font-semibold">Profil Saya</span>
            </Link>

            <Link
              href="/atur-ulang-sandi"
              onClick={() => setIsOpen(false)}
              className="w-full flex items-center gap-2.5 p-2 rounded-xl text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300 group cursor-pointer"
            >
              <div className="h-7 w-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400">
                <KeyRound className="h-4 w-4" />
              </div>
              <span className="text-[13px] font-semibold">Atur Kata Sandi</span>
            </Link>

            <div className="border-t border-slate-100 dark:border-slate-800 my-1 pt-1" />

            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                setIsLogoutModalOpen(true);
              }}
              className="w-full flex items-center gap-2.5 p-2 rounded-xl text-left transition-colors hover:bg-red-50 dark:hover:bg-red-950/40 text-red-600 dark:text-red-400 cursor-pointer"
            >
              <div className="h-7 w-7 rounded-lg bg-red-50 dark:bg-red-950/50 flex items-center justify-center text-red-500">
                <Power className="h-4 w-4" />
              </div>
              <span className="text-[13px] font-semibold">Keluar dari Akun</span>
            </button>
          </div>
        </div>
      )}

      {isMounted &&
        isLogoutModalOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md"
            onClick={() => setIsLogoutModalOpen(false)}
          >
            <div
              className="relative w-full max-w-md rounded-3xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl p-6 sm:p-7 shadow-2xl border border-white/60 dark:border-slate-800 text-center flex flex-col items-center"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setIsLogoutModalOpen(false)}
                aria-label="Tutup Dialog"
                className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
              </button>

              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 border border-red-100/80 dark:border-red-900/50 shadow-xs mb-4">
                <Power className="h-6 w-6" />
              </div>

              <h3
                id="logout-modal-title"
                className="text-lg font-semibold text-slate-900 dark:text-white mb-1.5"
              >
                Konfirmasi Keluar
              </h3>
              <p className="text-[13px] text-slate-600 dark:text-slate-400 leading-normal mb-5 max-w-xs">
                Apakah Anda yakin ingin keluar dari sesi akun Ruang Pintar?
              </p>

              <div className="flex items-center gap-3 w-full">
                <button
                  type="button"
                  onClick={() => setIsLogoutModalOpen(false)}
                  className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-[13px] font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <form action="/api/auth/logout" method="POST" className="flex-1">
                  <button
                    type="submit"
                    className="w-full py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-[13px] font-semibold shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Power className="h-4 w-4" />
                    Ya, Keluar
                  </button>
                </form>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
