"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Checkbox } from "@/components/ui/checkbox";
import { TextLink } from "@/components/ui/text-link";
import { Button } from "@/components/ui/button";
import { InputError } from "@/components/ui/input-error";
import { GoogleAuthButton } from "@/components/auth/GoogleAuthButton";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { sanitizeRedirectPath } from "@/lib/auth/validation";
import { normalizeStudentIdentifier } from "@/lib/student/portal";

const planNames: Record<string, string> = {
  trial: "Guru Starter (Trial 30 Hari)",
  pro: "Guru Pro Mandiri (Rp 20.000/bulan)",
  sekolah: "Lisensi Sekolah Terpadu",
};

export interface LoginFormProps {
  supabaseReady: boolean;
}

export function LoginForm({ supabaseReady }: LoginFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedPlanKey = searchParams.get("paket") ?? "";
  const selectedPlanLabel = planNames[selectedPlanKey];
  const nextPath = sanitizeRedirectPath(searchParams.get("next"), "/dashboard");
  const resetSuccess = searchParams.get("reset") === "success";
  const oauthError = searchParams.get("error");
  const initialMode =
    searchParams.get("peran") === "siswa" || searchParams.get("role") === "student"
      ? "STUDENT"
      : "STAFF";

  const [loginMode, setLoginMode] = React.useState<"STAFF" | "STUDENT">(initialMode);
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [rememberMe, setRememberMe] = React.useState(true);
  const [isPending, setIsPending] = React.useState(false);

  // Student login fields
  const [studentIdentifier, setStudentIdentifier] = React.useState("");
  const [studentPassword, setStudentPassword] = React.useState("");
  const [studentClassCode, setStudentClassCode] = React.useState("");
  const [showClassCodeInput, setShowClassCodeInput] = React.useState(false);
  const [studentError, setStudentError] = React.useState<string | null>(null);
  const [isStudentPending, setIsStudentPending] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(() => {
    if (oauthError === "google_failed") {
      return "Masuk dengan Google gagal atau dibatalkan. Silakan coba lagi atau gunakan email.";
    }
    return null;
  });

  const statusMessage = resetSuccess
    ? "Kata sandi Anda berhasil diperbarui. Silakan masuk dengan kata sandi baru."
    : null;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      setErrorMessage("Masukkan email dan kata sandi Anda.");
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
      const { error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error) {
        setErrorMessage(
          error.message.includes("Email not confirmed")
            ? "Email Anda belum diverifikasi. Cek kotak masuk atau folder spam email Anda."
            : "Email atau kata sandi tidak sesuai."
        );
        setPassword("");
        setIsPending(false);
        return;
      }

      const target = new URL(nextPath, window.location.origin);
      target.searchParams.set("auth", "login_success");
      router.push(`${target.pathname}${target.search}${target.hash}`);
      router.refresh();
    } catch {
      setErrorMessage("Tidak dapat terhubung ke server. Periksa koneksi internet Anda.");
      setIsPending(false);
    }
  };

  const handleStudentSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStudentError(null);

    const trimmedIdentifier = normalizeStudentIdentifier(studentIdentifier);
    if (trimmedIdentifier.length < 2 || !studentPassword) {
      setStudentError("Masukkan Kode Siswa atau NISN serta kata sandi dari guru Anda.");
      return;
    }

    setIsStudentPending(true);
    try {
      const response = await fetch("/api/student/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: trimmedIdentifier,
          password: studentPassword,
          classCode: studentClassCode.trim() || undefined,
        }),
      });

      const payload = (await response.json()) as {
        ok?: boolean;
        code?: string | null;
        error?: string;
      };

      if (!response.ok || !payload.ok) {
        if (payload.code === "AMBIGUOUS_NISN") {
          setShowClassCodeInput(true);
        }
        setStudentError(
          payload.error || "Kode siswa/NISN atau kata sandi tidak sesuai."
        );
        setStudentPassword("");
        setIsStudentPending(false);
        return;
      }

      router.push("/portal-siswa");
      router.refresh();
    } catch {
      setStudentError("Tidak dapat terhubung ke server. Periksa koneksi internet Anda.");
      setIsStudentPending(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 w-full">
      <div
        role="tablist"
        aria-label="Pilih jenis akun masuk"
        className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100/90 p-1 border border-slate-200/80"
      >
        <button
          type="button"
          role="tab"
          aria-selected={loginMode === "STAFF"}
          onClick={() => setLoginMode("STAFF")}
          className={`h-9 rounded-lg text-[13px] font-semibold transition-all cursor-pointer ${
            loginMode === "STAFF"
              ? "bg-white text-[#0F172A] shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Guru &amp; Wali
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={loginMode === "STUDENT"}
          onClick={() => setLoginMode("STUDENT")}
          className={`h-9 rounded-lg text-[13px] font-semibold transition-all cursor-pointer ${
            loginMode === "STUDENT"
              ? "bg-white text-[#0F172A] shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Siswa
        </button>
      </div>

      {!supabaseReady && (
        <div
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50/90 p-3 text-[13px] text-amber-900"
        >
          <strong>Mode Persiapan:</strong> Variabel Supabase (<code>NEXT_PUBLIC_SUPABASE_URL</code>{" "}
          &amp; <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>) belum dipasang di environment.
        </div>
      )}

      {loginMode === "STUDENT" ? (
        <form onSubmit={handleStudentSubmit} className="flex flex-col gap-3.5 w-full" noValidate>
          <div className="rounded-xl border border-blue-200/80 bg-blue-50/80 px-3.5 py-2.5 text-[13px] text-slate-700">
            Masuk menggunakan <strong>Kode Siswa</strong> atau <strong>NISN</strong> beserta kata sandi yang diberikan oleh guru kelas Anda (tanpa perlu akun email).
          </div>

          <div className="flex flex-col gap-1.5">
            <Label
              htmlFor="student-identifier"
              className="text-[13px] sm:text-sm font-semibold text-[#0F172A]"
            >
              Kode Siswa atau NISN
            </Label>
            <Input
              id="student-identifier"
              name="identifier"
              type="text"
              autoComplete="username"
              required
              value={studentIdentifier}
              onChange={(e) => setStudentIdentifier(e.target.value)}
              disabled={isStudentPending}
              isError={Boolean(studentError)}
              placeholder="Contoh: S-4K8M2P atau 0081112223"
              inputSize="lg"
              className="h-11 sm:h-12 text-[14px] sm:text-[15px] shadow-xs num"
            />
          </div>

          {showClassCodeInput ? (
            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor="student-class-code"
                className="text-[13px] sm:text-sm font-semibold text-[#0F172A]"
              >
                Kode Kelas (Opsional)
              </Label>
              <Input
                id="student-class-code"
                name="classCode"
                type="text"
                value={studentClassCode}
                onChange={(e) => setStudentClassCode(e.target.value)}
                disabled={isStudentPending}
                placeholder="Contoh: XIPA1-4K8M"
                inputSize="lg"
                className="h-11 text-[14px] shadow-xs num"
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowClassCodeInput(true)}
              className="self-start text-[13px] font-medium text-[#2563EB] hover:underline cursor-pointer"
            >
              + Sertakan Kode Kelas (jika perlu)
            </button>
          )}

          <div className="flex flex-col gap-1.5">
            <Label
              htmlFor="student-password"
              className="text-[13px] sm:text-sm font-semibold text-[#0F172A]"
            >
              Kata Sandi Siswa
            </Label>
            <PasswordInput
              id="student-password"
              name="studentPassword"
              autoComplete="current-password"
              required
              value={studentPassword}
              onChange={(e) => setStudentPassword(e.target.value)}
              disabled={isStudentPending}
              isError={Boolean(studentError)}
              placeholder="Masukkan kata sandi dari guru"
              inputSize="lg"
              className="h-11 sm:h-12 text-[14px] sm:text-[15px] shadow-xs"
            />
            <InputError message={studentError} />
          </div>

          <div className="flex flex-col gap-2.5 pt-1">
            <Button
              type="submit"
              size="lg"
              variant="primary"
              isLoading={isStudentPending}
              disabled={isStudentPending}
              className="h-12 w-full rounded-xl bg-[#1E293B] hover:bg-[#26364B] active:scale-[0.99] text-white font-semibold shadow-[0_8px_22px_rgba(15,23,42,0.16)] text-[15px] sm:text-base transition-all"
            >
              Masuk ke Portal Siswa
            </Button>

            <p className="text-center text-[13px] text-[#475569]">
              Lupa kata sandi siswa? Hubungi guru kelas Anda untuk mengatur ulang sandi di Tab Siswa.
            </p>
          </div>
        </form>
      ) : (
        <>
          {selectedPlanLabel && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/90 px-3.5 py-2.5 text-[13px] sm:text-sm font-semibold text-[#2563EB]">
              Pilihan paket: {selectedPlanLabel}
            </div>
          )}

          {statusMessage && (
            <div
              role="status"
              className="rounded-[10px] border border-emerald-200 bg-emerald-50 p-3 text-[13px] sm:text-sm font-medium text-emerald-700"
            >
              {statusMessage}
            </div>
          )}

          <GoogleAuthButton
            label="Masuk dengan Google"
            nextPath={nextPath}
            disabled={isPending}
            onError={(msg) => setErrorMessage(msg)}
          />

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-slate-200/90" />
            <span className="mx-3 shrink text-[13px] font-semibold uppercase tracking-[0.04em] text-slate-600">
              atau dengan email
            </span>
            <div className="flex-grow border-t border-slate-200/90" />
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3.5 w-full" noValidate>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="email" className="text-[13px] sm:text-sm font-semibold text-[#0F172A]">
                Email Akun
              </Label>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isPending}
                isError={Boolean(errorMessage)}
                placeholder="nama@sekolah.sch.id"
                inputSize="lg"
                className="h-11 sm:h-12 text-[14px] sm:text-[15px] shadow-xs"
              />
              <InputError message={errorMessage} />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="password" className="text-[13px] sm:text-sm font-semibold text-[#0F172A]">
                Kata Sandi
              </Label>
              <PasswordInput
                id="password"
                name="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isPending}
                isError={Boolean(errorMessage)}
                placeholder="Masukkan kata sandi"
                inputSize="lg"
                className="h-11 sm:h-12 text-[14px] sm:text-[15px] shadow-xs"
              />
            </div>

            <div className="flex items-center justify-between min-h-[36px] sm:min-h-10">
              <Checkbox
                id="remember"
                name="remember"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                label="Ingat saya"
                disabled={isPending}
                className="text-[13px] sm:text-sm"
              />

              <TextLink href="/lupa-sandi" prefetch={false} className="text-[13px] sm:text-sm">
                Lupa kata sandi?
              </TextLink>
            </div>

            <div className="flex flex-col gap-2.5 pt-0.5">
              <Button
                type="submit"
                size="lg"
                variant="primary"
                isLoading={isPending}
                disabled={isPending}
                className="h-12 w-full rounded-xl bg-[#1E293B] hover:bg-[#26364B] active:scale-[0.99] text-white font-semibold shadow-[0_8px_22px_rgba(15,23,42,0.16)] text-[15px] sm:text-base transition-all"
              >
                Masuk
              </Button>

              <p className="text-center text-[13px] text-[#475569]">
                Akun dan data kelas Anda terlindungi sistem masuk terenkripsi.
              </p>

              <div className="text-center pt-3 border-t border-slate-200/80">
                <p className="text-[13px] text-slate-600">
                  Baru di Ruang Pintar?{" "}
                  <Link
                    href={selectedPlanKey ? `/daftar?paket=${encodeURIComponent(selectedPlanKey)}` : "/daftar"}
                    prefetch={false}
                    className="text-[#2563EB] font-semibold hover:underline whitespace-nowrap"
                  >
                    Daftar Gratis 30 Hari
                  </Link>
                </p>
              </div>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
