import { Suspense } from "react";
import type { Metadata } from "next";
import { AcademicShell } from "@/components/shell/academic-shell";
import { ProfileSettingsForm } from "@/components/auth/ProfileSettingsForm";
import { requireWorkspaceContext } from "@/lib/auth/workspace-context";

export const metadata: Metadata = {
  title: "Profil Saya — Ruang Pintar",
  description: "Pengaturan profil pengguna Ruang Pintar.",
};

async function ProfilContent() {
  const { user } = await requireWorkspaceContext();

  return (
    <AcademicShell
      user={user}
      breadcrumbItems={[
        { label: "Dashboard", href: "/dashboard" },
        { label: "Profil Saya", href: "/profil", isCurrent: true },
      ]}
    >
      <div className="py-4">
        <ProfileSettingsForm
          userId={user.id}
          email={user.email}
          initialName={user.nama_lengkap}
          roleLabel={user.role === "TEACHER" ? "Guru Mandiri" : "Wali Murid"}
          schoolLabel={user.school_name || "Ruang Kelas Mandiri"}
        />
      </div>
    </AcademicShell>
  );
}

export default function ProfilPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center bg-[#F8FAFC] text-sm text-slate-600">
          Memuat profil...
        </div>
      }
    >
      <ProfilContent />
    </Suspense>
  );
}
