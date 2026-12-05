import type { Metadata } from "next";
import { AuthLoginLayout } from "@/components/auth/AuthLoginLayout";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export const metadata: Metadata = {
  title: "Atur Ulang Kata Sandi — Ruang Pintar",
  description: "Buat kata sandi baru untuk akun Ruang Pintar Anda.",
};

export default function AturUlangSandiPage() {
  return (
    <AuthLoginLayout
      badge="Keamanan Akun"
      title="Buat Kata Sandi Baru"
      description="Masukkan kata sandi baru yang kuat untuk mengamankan akun Ruang Pintar Anda."
      backLink={{ href: "/masuk", label: "Kembali ke Halaman Masuk" }}
      topAction={null}
    >
      <ResetPasswordForm />
    </AuthLoginLayout>
  );
}
