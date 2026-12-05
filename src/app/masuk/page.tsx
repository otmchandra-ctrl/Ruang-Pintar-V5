import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthLoginLayout } from "@/components/auth/AuthLoginLayout";
import { LoginForm } from "@/components/auth/LoginForm";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Masuk — Ruang Pintar",
  description:
    "Masuk ke Ruang Pintar menggunakan akun Google atau email untuk mengakses ruang kerja sekolah Anda.",
};

export default function MasukPage() {
  const supabaseReady = isSupabaseConfigured();

  return (
    <AuthLoginLayout
      title="Masuk ke Ruang Pintar"
      description="Gunakan akun Google atau email sekolah Anda untuk mengakses dashboard, jadwal, dan aktivitas kelas."
      topAction={{ href: "/daftar?paket=trial", label: "Coba Gratis" }}
    >
      <Suspense
        fallback={
          <div className="py-8 text-center text-sm text-slate-500">
            Memuat formulir masuk...
          </div>
        }
      >
        <LoginForm supabaseReady={supabaseReady} />
      </Suspense>
    </AuthLoginLayout>
  );
}
