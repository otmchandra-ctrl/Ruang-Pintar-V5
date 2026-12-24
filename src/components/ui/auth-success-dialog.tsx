"use client";

import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Check } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export type AuthSuccessKind =
  | "google_connected"
  | "google_success"
  | "register_success"
  | "login_success"
  | "profile_saved";

const AUTH_SUCCESS_EVENT = "rp:auth-success-dismissed";

const MESSAGE_BY_KIND: Record<
  AuthSuccessKind,
  { title: string; description: string; buttonLabel: string }
> = {
  google_connected: {
    title: "Akun Google Terhubung!",
    description:
      "Akun Google Anda berhasil diverifikasi. Silakan pilih peran dan lengkapi profil singkat untuk masuk ke ruang kerja.",
    buttonLabel: "Lanjutkan",
  },
  google_success: {
    title: "Berhasil Masuk dengan Google!",
    description:
      "Selamat datang di Ruang Pintar. Akun Anda sudah aktif dan siap digunakan.",
    buttonLabel: "Mulai Sekarang",
  },
  register_success: {
    title: "Pendaftaran Berhasil!",
    description:
      "Akun Ruang Pintar Anda sudah dibuat. Uji coba gratis 30 hari penuh kini aktif.",
    buttonLabel: "Mulai Mengajar",
  },
  login_success: {
    title: "Berhasil Masuk!",
    description:
      "Selamat datang kembali di Ruang Pintar. Ruang kerja Anda siap digunakan.",
    buttonLabel: "Lanjutkan",
  },
  profile_saved: {
    title: "Profil Berhasil Disimpan!",
    description:
      "Akun Google Anda sudah aktif dengan uji coba gratis 30 hari penuh.",
    buttonLabel: "Buka Ruang Kerja",
  },
};

export function isAuthSuccessKind(value: string | null): value is AuthSuccessKind {
  return Boolean(value && value in MESSAGE_BY_KIND);
}

export function hasPendingAuthSuccessDialogInUrl(): boolean {
  if (typeof window === "undefined") return false;
  const authParam = new URLSearchParams(window.location.search).get("auth");
  return isAuthSuccessKind(authParam);
}

export function AuthSuccessDialog() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const reduceMotion = useReducedMotion();

  const authParam = searchParams.get("auth");
  const activeKind = isAuthSuccessKind(authParam) ? authParam : null;
  const [dismissedForKey, setDismissedForKey] = React.useState<string | null>(null);

  const currentKey = activeKind ? `${pathname}:${activeKind}` : null;
  const isOpen = Boolean(activeKind && currentKey && dismissedForKey !== currentKey);

  const handleClose = React.useCallback(() => {
    if (currentKey) {
      setDismissedForKey(currentKey);
    }
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (url.searchParams.has("auth")) {
        url.searchParams.delete("auth");
        const cleanUrl = `${url.pathname}${url.search}${url.hash}`;
        window.history.replaceState({}, "", cleanUrl);
      }
      window.dispatchEvent(new CustomEvent(AUTH_SUCCESS_EVENT));
    }
  }, [currentKey]);

  React.useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter") {
        e.preventDefault();
        handleClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, handleClose]);

  const copy = activeKind ? MESSAGE_BY_KIND[activeKind] : null;

  return (
    <AnimatePresence>
      {isOpen && copy && (
        <motion.div
          key="auth-success-overlay"
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduceMotion ? undefined : { opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-success-title"
          onClick={handleClose}
        >
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, scale: 0.88, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, scale: 0.94, y: 8 }}
            transition={{ type: "spring", stiffness: 380, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-7 text-center shadow-2xl space-y-4"
          >
            {/* Lingkaran Ikon Centang Bergaya SweetAlert2 */}
            <div className="mx-auto relative flex size-20 items-center justify-center">
              <motion.div
                initial={reduceMotion ? false : { scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.06, type: "spring", stiffness: 320, damping: 20 }}
                className="size-20 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border-4 border-emerald-200 dark:border-emerald-800 flex items-center justify-center"
              >
                <motion.div
                  initial={reduceMotion ? false : { scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.14, type: "spring", stiffness: 420, damping: 22 }}
                  className="size-12 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-sm"
                >
                  <Check className="size-7 stroke-[3]" />
                </motion.div>
              </motion.div>
            </div>

            <div className="space-y-1.5">
              <h2
                id="auth-success-title"
                className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white"
              >
                {copy.title}
              </h2>
              <p className="text-sm sm:text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed">
                {copy.description}
              </p>
            </div>

            <button
              type="button"
              onClick={handleClose}
              autoFocus
              className="w-full min-h-[46px] rounded-full bg-[#2563EB] hover:bg-blue-700 active:scale-[0.98] text-white text-sm font-semibold shadow-sm transition-all cursor-pointer"
            >
              {copy.buttonLabel}
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
