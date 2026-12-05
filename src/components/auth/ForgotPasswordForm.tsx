"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Mail, ShieldCheck } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { InputError } from "@/components/ui/input-error";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function ForgotPasswordForm() {
  const [isPending, setIsPending] = React.useState(false);
  const [isSubmitted, setIsSubmitted] = React.useState(false);
  const [email, setEmail] = React.useState("");
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage("Masukkan alamat email yang valid.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setErrorMessage("Layanan Supabase belum dikonfigurasi.");
      return;
    }

    setIsPending(true);
    try {
      const redirectUrl = new URL("/auth/callback", window.location.origin);
      redirectUrl.searchParams.set("next", "/atur-ulang-sandi");

      const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
        redirectTo: redirectUrl.toString(),
      });

      if (error) {
        setErrorMessage(error.message || "Gagal mengirim tautan pemulihan.");
        setIsPending(false);
        return;
      }

      setIsSubmitted(true);
      setIsPending(false);
    } catch {
      setErrorMessage("Tidak dapat terhubung ke server. Coba lagi.");
      setIsPending(false);
    }
  };

  if (isSubmitted) {
    return (
      <div className="flex flex-col gap-4 sm:gap-5 w-full">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 sm:p-5 flex flex-col gap-3">
          <div className="flex items-center gap-2.5 text-emerald-800 font-bold text-sm">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
            <span>Tautan Reset Terkirim!</span>
          </div>
          <p className="text-xs sm:text-[13px] text-emerald-700 leading-relaxed">
            Instruksi pemulihan kata sandi telah dikirim ke{" "}
            <strong className="font-semibold text-emerald-900">{email}</strong>. Silakan periksa
            kotak masuk atau folder spam Anda.
          </p>
        </div>

        <Link
          href="/masuk"
          className="h-11 sm:h-12 w-full flex items-center justify-center gap-2 rounded-xl bg-[#1E293B] hover:bg-[#26364B] text-white font-semibold text-sm shadow-md transition-all"
        >
          <span>Kembali ke Halaman Masuk</span>
        </Link>

        <button
          type="button"
          onClick={() => setIsSubmitted(false)}
          className="w-full text-center text-xs font-semibold text-slate-500 hover:text-slate-800 p-1 cursor-pointer"
        >
          Kirim ulang ke email lain
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 sm:gap-5 w-full" noValidate>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email" className="text-xs sm:text-sm font-semibold text-[#0F172A]">
          Email Akun
        </Label>
        <div className="relative">
          <Input
            id="email"
            name="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={isPending}
            isError={Boolean(errorMessage)}
            placeholder="nama@sekolah.sch.id"
            inputSize="lg"
            className="h-11 sm:h-12 text-[14px] sm:text-[15px] pl-10 shadow-xs"
          />
          <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
        <InputError message={errorMessage} />
        <p className="text-[11px] text-slate-500 mt-0.5">
          Tautan pemulihan kata sandi dikirim langsung melalui layanan Supabase Auth.
        </p>
      </div>

      <div className="flex flex-col gap-3 pt-1">
        <Button
          type="submit"
          size="lg"
          variant="primary"
          isLoading={isPending}
          disabled={isPending}
          className="h-11 sm:h-12 w-full rounded-xl bg-[#1E293B] hover:bg-[#26364B] text-white font-semibold text-[14px] sm:text-base shadow-md"
        >
          Kirim Tautan Reset
        </Button>

        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 flex items-start gap-2.5">
          <ShieldCheck className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />
          <p className="text-[11px] text-slate-600 leading-relaxed">
            Jika Anda mendaftar menggunakan Google, Anda tetap dapat langsung masuk melalui tombol{" "}
            <strong>Masuk dengan Google</strong> tanpa perlu mengatur ulang kata sandi.
          </p>
        </div>
      </div>
    </form>
  );
}
