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

const planNames: Record<string, string> = {
  trial: "Guru Starter (Trial 30 Hari)",
  pro: "Guru Pro Mandiri (Rp 15.000/bulan)",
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

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [rememberMe, setRememberMe] = React.useState(true);
  const [isPending, setIsPending] = React.useState(false);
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

      router.push(nextPath);
      router.refresh();
    } catch {
      setErrorMessage("Tidak dapat terhubung ke server. Periksa koneksi internet Anda.");
      setIsPending(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 w-full">
      {!supabaseReady && (
        <div
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50/90 p-3 text-xs text-amber-900"
        >
          <strong>Mode Persiapan:</strong> Variabel Supabase (<code>NEXT_PUBLIC_SUPABASE_URL</code>{" "}
          &amp; <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>) belum dipasang di environment.
        </div>
      )}

      {selectedPlanLabel && (
        <div className="rounded-xl border border-blue-200 bg-blue-50/90 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-[#2563EB]">
          Pilihan paket: {selectedPlanLabel}
        </div>
      )}

      {statusMessage && (
        <div
          role="status"
          className="rounded-[10px] border border-emerald-200 bg-emerald-50 p-3 text-xs sm:text-sm font-medium text-emerald-700"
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
        <span className="mx-3 shrink text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          atau dengan email
        </span>
        <div className="flex-grow border-t border-slate-200/90" />
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5 w-full" noValidate>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email" className="text-xs sm:text-sm font-semibold text-[#0F172A]">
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
          <Label htmlFor="password" className="text-xs sm:text-sm font-semibold text-[#0F172A]">
            Kata sandi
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
            className="text-xs sm:text-sm"
          />

          <TextLink href="/lupa-sandi" prefetch={false} className="text-xs sm:text-sm">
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

          <p className="text-center text-[11px] sm:text-xs text-[#64748B]">
            Akun Anda terlindungi oleh enkripsi Supabase Auth &amp; Google OAuth.
          </p>

          <div className="text-center pt-3 border-t border-slate-200/80">
            <p className="text-[12px] sm:text-[13px] text-slate-600">
              Baru di Ruang Pintar?{" "}
              <Link
                href={selectedPlanKey ? `/daftar?paket=${encodeURIComponent(selectedPlanKey)}` : "/daftar"}
                prefetch={false}
                className="text-[#2563EB] font-semibold hover:underline"
              >
                Coba Gratis 30 Hari (Daftar Mandiri)
              </Link>
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}
