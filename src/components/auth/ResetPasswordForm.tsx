"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { Button } from "@/components/ui/button";
import { InputError } from "@/components/ui/input-error";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { validatePasswordStrength } from "@/lib/auth/validation";

export function ResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [isPending, setIsPending] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    const check = validatePasswordStrength(password);
    if (!check.valid) {
      setErrorMessage(check.error);
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setErrorMessage("Layanan Supabase belum dikonfigurasi.");
      return;
    }

    setIsPending(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setErrorMessage(
          error.message || "Gagal memperbarui kata sandi. Pastikan tautan reset masih berlaku."
        );
        setIsPending(false);
        return;
      }

      router.push("/masuk?reset=success");
      router.refresh();
    } catch {
      setErrorMessage("Terjadi kesalahan saat menyimpan kata sandi baru.");
      setIsPending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 w-full" noValidate>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="password" className="text-[13px] sm:text-sm font-semibold text-[#0F172A]">
          Kata Sandi Baru
        </Label>
        <PasswordInput
          id="password"
          name="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={isPending}
          isError={Boolean(errorMessage)}
          placeholder="Minimal 8 karakter (huruf besar, kecil, angka, simbol)"
          inputSize="lg"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor="confirmPassword"
          className="text-[13px] sm:text-sm font-semibold text-[#0F172A]"
        >
          Konfirmasi Kata Sandi Baru
        </Label>
        <PasswordInput
          id="confirmPassword"
          name="confirmPassword"
          required
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          disabled={isPending}
          isError={Boolean(errorMessage)}
          placeholder="Ulangi kata sandi baru"
          inputSize="lg"
        />
        <InputError message={errorMessage} />
      </div>

      <Button
        type="submit"
        size="lg"
        variant="primary"
        isLoading={isPending}
        disabled={isPending}
        className="h-12 w-full rounded-xl bg-[#1E293B] hover:bg-[#26364B] text-white font-semibold"
      >
        Simpan Kata Sandi Baru
      </Button>
    </form>
  );
}
