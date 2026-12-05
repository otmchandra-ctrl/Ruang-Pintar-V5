import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import {
  ArrowLeft,
  CalendarClock,
  GraduationCap,
  Mail,
  School,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ensureProfileFromAuthUser } from "@/lib/auth/profile-service";
import { calculateTrialStatus } from "@/lib/auth/onboarding";
import { SignOutButton } from "@/components/auth/SignOutButton";

export const metadata: Metadata = {
  title: "Dashboard — Ruang Pintar",
  description: "Ringkasan akun, sekolah, dan masa coba Ruang Pintar Anda.",
};

async function DashboardContent() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    redirect("/masuk");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/masuk");
  }

  const profile = await ensureProfileFromAuthUser(supabase, user);
  if (!profile) {
    redirect("/lengkapi-profil");
  }

  const isTeacher = profile.role === "TEACHER";
  const trialStatus = calculateTrialStatus(profile.trial_ends_at);
  const schoolDisplay = profile.school
    ? `${profile.school.nama} (${profile.school.jenjang})`
    : profile.teacher_mode === "TRIAL"
      ? "Ruang Kelas Mandiri (Trial 30 Hari)"
      : "Belum terhubung ke sekolah";

  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC] text-[#0F172A]">
      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <Image
              src="/brand/ruang-pintar-mark.png"
              alt="Logo Ruang Pintar"
              width={36}
              height={36}
              className="size-9 object-contain"
            />
            <div>
              <p className="font-display text-lg font-bold leading-none text-slate-900">
                Ruang Pintar<span className="text-blue-600">.</span>
              </p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Workspace Awal
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <ArrowLeft className="size-4" />
              <span>Beranda</span>
            </Link>
            <SignOutButton className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-black px-3.5 py-2 text-xs sm:text-sm font-semibold text-white transition-colors cursor-pointer" />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 space-y-6">
        <section className="rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 border border-blue-200/80 px-3 py-1 text-xs font-bold text-blue-700">
                {isTeacher ? (
                  <GraduationCap className="size-3.5" />
                ) : (
                  <Users className="size-3.5" />
                )}
                <span>{isTeacher ? "Akun Guru Mandiri" : "Akun Wali Murid"}</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                Selamat datang, {profile.nama_lengkap}
              </h1>
              <p className="text-sm sm:text-base text-slate-600">
                Autentikasi Supabase dan profil akun Anda sudah aktif dan tersimpan di database.
              </p>
            </div>

            {isTeacher && profile.teacher_mode === "TRIAL" && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-left sm:text-right shrink-0">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  Status Paket
                </p>
                <p className="mt-1 font-display text-xl font-bold text-emerald-950">
                  {trialStatus.isActive
                    ? `Trial Aktif — ${trialStatus.daysRemaining} Hari Tersisa`
                    : "Masa Trial Berakhir"}
                </p>
                <p className="text-xs text-emerald-800">Coba Gratis 30 Hari</p>
              </div>
            )}
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              <Mail className="size-4 text-blue-600" />
              <span>Email Terdaftar</span>
            </div>
            <p className="text-base font-semibold text-slate-900 break-all">{profile.email}</p>
            <p className="text-xs text-slate-500">Terhubung ke Supabase Auth</p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              <School className="size-4 text-indigo-600" />
              <span>Sekolah / Ruang Kerja</span>
            </div>
            <p className="text-base font-semibold text-slate-900">{schoolDisplay}</p>
            {profile.school?.npsn && (
              <p className="text-xs text-slate-500">NPSN: {profile.school.npsn}</p>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              <ShieldCheck className="size-4 text-emerald-600" />
              <span>Keamanan &amp; Sesi</span>
            </div>
            <p className="text-base font-semibold text-slate-900">Sesi Aktif Terlindungi</p>
            <p className="text-xs text-slate-500">Row Level Security (RLS) aktif pada profil</p>
          </div>
        </section>

        <section className="rounded-2xl border border-blue-200/80 bg-blue-50/70 p-5 sm:p-6 flex items-start gap-3.5">
          <div className="size-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
            <Sparkles className="size-5" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900">
              Tahap Berikutnya: Modul Akademik &amp; Kelas
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              Fondasi autentikasi (Email + Google OAuth), profil pengguna, dan sekolah di Supabase
              sudah siap. Fitur presensi Vision AI, buku leger nilai Kurikulum Merdeka, dan CBT
              ujian siap dibangun pada tahap berikutnya di atas workspace ini.
            </p>
            {isTeacher && profile.trial_ends_at && (
              <p className="inline-flex items-center gap-1.5 pt-1 text-xs font-semibold text-blue-800">
                <CalendarClock className="size-3.5" />
                <span>
                  Masa coba berlaku hingga{" "}
                  {new Date(profile.trial_ends_at).toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </span>
              </p>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center bg-[#F8FAFC] text-sm text-slate-600">
          Memuat dashboard Ruang Pintar...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
