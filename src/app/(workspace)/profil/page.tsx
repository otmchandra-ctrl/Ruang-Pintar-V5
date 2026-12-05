import { Suspense } from "react";
import type { Metadata } from "next";
import { ProfileSettingsForm } from "@/components/auth/ProfileSettingsForm";
import { WorkspaceContentSkeleton } from "@/components/shell/workspace-skeleton";
import { requireWorkspaceContext } from "@/lib/auth/workspace-context";

export const metadata: Metadata = {
  title: "Profil Saya — Ruang Pintar",
  description: "Pengaturan profil pengguna Ruang Pintar.",
};

async function ProfilContent() {
  const { user } = await requireWorkspaceContext();

  return (
    <div className="py-4">
      <ProfileSettingsForm
        userId={user.id}
        email={user.email}
        initialName={user.nama_lengkap}
        roleLabel={user.role === "TEACHER" ? "Guru Mandiri" : "Wali Murid"}
        schoolLabel={user.school_name || "Ruang Kelas Mandiri"}
      />
    </div>
  );
}

export default function ProfilPage() {
  return (
    <Suspense fallback={<WorkspaceContentSkeleton />}>
      <ProfilContent />
    </Suspense>
  );
}
