import type { Metadata } from "next";
import { AuthLoginLayout } from "@/components/auth/AuthLoginLayout";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Lupa Kata Sandi — Ruang Pintar",
  description: "Pemulihan kata sandi akun Ruang Pintar melalui email.",
};

export default function LupaSandiPage() {
  return (
    <AuthLoginLayout
      badge="Pemulihan Akun"
      title="Lupa Kata Sandi?"
      description="Masukkan email akun Anda. Kami akan mengirimkan tautan untuk mengatur ulang kata sandi."
      backLink={{ href: "/masuk", label: "Kembali ke Halaman Masuk" }}
      topAction={{ href: "/daftar", label: "Daftar Akun" }}
    >
      <ForgotPasswordForm />
    </AuthLoginLayout>
  );
}
