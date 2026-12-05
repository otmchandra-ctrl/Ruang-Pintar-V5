"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, Mail } from "lucide-react";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { GoogleAuthButton } from "@/components/auth/GoogleAuthButton";
import { RoleSchoolSelector } from "@/components/auth/RoleSchoolSelector";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  validateRegisterInput,
  type SchoolChoiceInput,
  type TeacherMode,
  type UserRole,
} from "@/lib/auth/validation";
import { saveOnboardingProfile } from "@/lib/auth/profile-service";

export interface RegisterFormProps {
  supabaseReady: boolean;
}

export function RegisterForm({ supabaseReady }: RegisterFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRole: UserRole =
    searchParams.get("role") === "guardian" ? "GUARDIAN" : "TEACHER";

  const [role, setRole] = React.useState<UserRole>(initialRole);
  const [teacherMode, setTeacherMode] = React.useState<TeacherMode>("TRIAL");
  const [schoolChoice, setSchoolChoice] = React.useState<SchoolChoiceInput | null>(null);
  const [namaLengkap, setNamaLengkap] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [isPending, setIsPending] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(
    searchParams.get("error") === "google_failed"
      ? "Pendaftaran dengan Google gagal atau dibatalkan. Silakan coba lagi."
      : null
  );
  const [verificationEmailSent, setVerificationEmailSent] = React.useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    const validation = validateRegisterInput({
      role,
      teacherMode,
      namaLengkap,
      email,
      password,
      confirmPassword,
      requirePassword: true,
      schoolChoice,
    });

    if (!validation.valid) {
      setErrorMessage(validation.error);
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setErrorMessage(
        "Layanan Supabase belum dikonfigurasi. Lengkapi variabel lingkungan terlebih dahulu."
      );
      return;
    }

    setIsPending(true);
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const callbackUrl = new URL("/auth/callback", window.location.origin);
      callbackUrl.searchParams.set("next", "/dashboard");

      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          emailRedirectTo: callbackUrl.toString(),
          data: {
            full_name: namaLengkap.trim(),
            onboarding_role: role,
            onboarding_teacher_mode: role === "TEACHER" ? teacherMode : null,
            onboarding_nama_lengkap: namaLengkap.trim(),
            onboarding_school_id: schoolChoice?.schoolId || null,
            onboarding_new_school_name: schoolChoice?.newSchoolName || null,
            onboarding_new_school_jenjang: schoolChoice?.jenjang || null,
            onboarding_new_school_npsn: schoolChoice?.npsn || null,
          },
        },
      });

      if (error) {
        setErrorMessage(
          error.message.includes("already registered")
            ? "Email ini sudah terdaftar. Silakan masuk atau gunakan Google Login."
            : error.message || "Pendaftaran gagal. Periksa kembali data Anda."
        );
        setIsPending(false);
        return;
      }

      if (data.session && data.user) {
        const { error: profileError } = await saveOnboardingProfile(supabase, data.user, {
          namaLengkap,
          role,
          teacherMode,
          schoolChoice,
        });

        if (profileError) {
          setErrorMessage(profileError);
          setIsPending(false);
          return;
        }

        router.push("/dashboard");
        router.refresh();
        return;
      }

      setVerificationEmailSent(normalizedEmail);
      setIsPending(false);
    } catch {
      setErrorMessage("Terjadi kesalahan saat memproses pendaftaran. Coba lagi.");
      setIsPending(false);
    }
  };

  if (verificationEmailSent) {
    return (
      <div className="flex flex-col gap-4 w-full">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/90 p-4 flex flex-col gap-2.5">
          <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
            <CheckCircle2 className="size-5 text-emerald-600 shrink-0" />
            <span>Pendaftaran Hampir Selesai!</span>
          </div>
          <p className="text-xs sm:text-[13px] text-emerald-800 leading-relaxed">
            Kami telah mengirimkan tautan verifikasi ke{" "}
            <strong className="font-semibold text-emerald-950">{verificationEmailSent}</strong>.
            Klik tautan di email tersebut untuk langsung masuk ke dashboard Ruang Pintar.
          </p>
        </div>

        <Link
          href="/masuk"
          className="h-11 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E293B] hover:bg-[#2B3B52] text-white font-semibold text-sm shadow-sm transition-all"
        >
          <Mail className="size-4" />
          <span>Kembali ke Halaman Masuk</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 w-full">
      {!supabaseReady && (
        <div
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50/90 p-2.5 text-xs text-amber-900"
        >
          <strong>Mode Persiapan:</strong> Variabel Supabase belum dipasang di environment.
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/90 p-2.5 text-xs text-rose-800 shadow-2xs"
        >
          <AlertCircle className="size-4 shrink-0 text-rose-600 mt-0.5" />
          <span className="leading-snug">{errorMessage}</span>
        </div>
      )}

      <GoogleAuthButton
        label="Daftar Cepat dengan Google"
        nextPath="/dashboard"
        disabled={isPending}
        onError={(msg) => setErrorMessage(msg)}
      />

      <div className="relative flex items-center py-0.5">
        <div className="flex-grow border-t border-slate-200/90" />
        <span className="mx-3 shrink text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">
          atau daftar manual
        </span>
        <div className="flex-grow border-t border-slate-200/90" />
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-2.5 sm:gap-3 w-full" noValidate>
        <RoleSchoolSelector
          role={role}
          onRoleChange={setRole}
          teacherMode={teacherMode}
          onTeacherModeChange={setTeacherMode}
          schoolChoice={schoolChoice}
          onSchoolChoiceChange={setSchoolChoice}
          disabled={isPending}
        />

        <div className="flex flex-col gap-1">
          <label
            htmlFor="nama_lengkap"
            className="text-xs font-semibold text-[#0F172A] select-none"
          >
            {role === "GUARDIAN" ? "Nama Lengkap Orang Tua / Wali" : "Nama Lengkap & Gelar"}
          </label>
          <Input
            id="nama_lengkap"
            name="nama_lengkap"
            type="text"
            required
            value={namaLengkap}
            onChange={(e) => setNamaLengkap(e.target.value)}
            disabled={isPending}
            placeholder={
              role === "GUARDIAN" ? "cth: Hendra Setiawan" : "cth: Drs. Budi Setiawan, M.Pd"
            }
            inputSize="sm"
            className="h-9.5 text-xs sm:text-[13.5px] shadow-2xs"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="email" className="text-xs font-semibold text-[#0F172A] select-none">
            Email Akun
          </label>
          <Input
            id="email"
            name="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={isPending}
            placeholder="nama@email.com"
            inputSize="sm"
            className="h-9.5 text-xs sm:text-[13.5px] shadow-2xs"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5">
          <div className="flex flex-col gap-1">
            <label htmlFor="password" className="text-xs font-semibold text-[#0F172A] select-none">
              Kata Sandi
            </label>
            <PasswordInput
              id="password"
              name="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isPending}
              placeholder="Min. 8 karakter"
              inputSize="sm"
              className="h-9.5 text-xs sm:text-[13.5px] shadow-2xs"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="confirmPassword"
              className="text-xs font-semibold text-[#0F172A] select-none"
            >
              Konfirmasi Sandi
            </label>
            <PasswordInput
              id="confirmPassword"
              name="confirmPassword"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={isPending}
              placeholder="Ulangi sandi"
              inputSize="sm"
              className="h-9.5 text-xs sm:text-[13.5px] shadow-2xs"
            />
          </div>
        </div>

        <div className="flex flex-col gap-2 pt-1">
          <button
            type="submit"
            disabled={isPending}
            className="h-10.5 w-full flex items-center justify-center gap-2 rounded-xl bg-[#1E293B] hover:bg-[#2B3B52] active:scale-[0.99] text-white font-semibold text-xs sm:text-sm shadow-md shadow-slate-900/10 focus:outline-none focus:ring-3 focus:ring-slate-900/20 disabled:opacity-70 disabled:cursor-not-allowed transition-all cursor-pointer"
          >
            {isPending ? (
              <>
                <Loader2 className="size-4 animate-spin text-white" />
                <span>Memproses Pendaftaran...</span>
              </>
            ) : (
              <>
                <span>
                  {role === "GUARDIAN"
                    ? "Daftar Akun Wali Murid"
                    : teacherMode === "TRIAL"
                      ? "Mulai Coba Gratis 30 Hari"
                      : "Daftar & Terhubung ke Sekolah"}
                </span>
                <ArrowRight className="size-4" />
              </>
            )}
          </button>

          <div className="text-center text-xs text-slate-500 py-0.5">
            Sudah memiliki akun?{" "}
            <Link
              href="/masuk"
              className="font-bold text-[#2563EB] hover:text-[#1D4ED8] hover:underline"
            >
              Masuk di sini
            </Link>
          </div>
        </div>
      </form>
    </div>
  );
}
