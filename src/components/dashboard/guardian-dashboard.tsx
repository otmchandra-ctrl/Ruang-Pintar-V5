import { Mail, School, ShieldCheck, Users } from "lucide-react";
import type { ShellUser } from "@/components/shell/navigation";

export function GuardianDashboard({ user }: { user: ShellUser }) {
  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 py-4">
      <section className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200/80 dark:border-amber-800/60 px-3 py-1 text-[13px] font-semibold tracking-[0.04em] text-amber-800 dark:text-amber-300">
            <Users className="size-3.5" />
            <span>Portal Wali Murid</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Selamat datang, {user.nama_lengkap}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Akun Wali Murid Anda sudah terhubung dengan sistem Ruang Pintar.
          </p>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1.5">
          <div className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.04em] text-slate-600 dark:text-slate-400">
            <Mail className="size-4 text-blue-600" />
            <span>Email Terdaftar</span>
          </div>
          <p className="text-sm font-medium text-slate-900 dark:text-white break-all">
            {user.email}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1.5">
          <div className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.04em] text-slate-600 dark:text-slate-400">
            <School className="size-4 text-indigo-600" />
            <span>Sekolah Terhubung</span>
          </div>
          <p className="text-sm font-medium text-slate-900 dark:text-white">
            {user.school_name || "Belum terhubung ke sekolah"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1.5">
          <div className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.04em] text-slate-600 dark:text-slate-400">
            <ShieldCheck className="size-4 text-emerald-600" />
            <span>Keamanan Data</span>
          </div>
          <p className="text-sm font-medium text-slate-900 dark:text-white">
            Sesi Aktif Terlindungi RLS
          </p>
        </div>
      </section>
    </div>
  );
}
