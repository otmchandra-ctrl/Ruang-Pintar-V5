import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthLoginLayout } from "@/components/auth/AuthLoginLayout";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Daftar Akun — Ruang Pintar",
  description:
    "Daftar akun Ruang Pintar untuk guru mandiri dan wali murid dengan Google atau email.",
};

export default function DaftarPage() {
  const supabaseReady = isSupabaseConfigured();

  return (
    <AuthLoginLayout
      title="Daftar Akun Ruang Pintar"
      description="Buat akun baru dengan Google atau email untuk memulai administrasi dan pembelajaran terpadu."
      badge="Registrasi Cepat"
      backLink={{ href: "/masuk", label: "Kembali ke Masuk" }}
      topAction={{ href: "/masuk", label: "Masuk Akun" }}
      wideForm
    >
      <Suspense
        fallback={
          <div className="py-8 text-center text-sm text-slate-500">
            Memuat formulir pendaftaran...
          </div>
        }
      >
        <RegisterForm supabaseReady={supabaseReady} />
      </Suspense>
    </AuthLoginLayout>
  );
}
