import type { Metadata } from "next";
import { ProfileSettingsForm } from "@/components/auth/ProfileSettingsForm";
import { requireWorkspaceContext } from "@/lib/auth/workspace-context";

export const metadata: Metadata = {
  title: "Profil Saya — Ruang Pintar",
  description: "Pengaturan profil pengguna Ruang Pintar.",
};

export default async function ProfilPage() {
  const { user } = await requireWorkspaceContext();

  return (
    <div className="py-4">
      <ProfileSettingsForm
        userId={user.id}
        email={user.email}
        initialName={user.nama_lengkap}
        initialAvatarId={user.avatar_id}
        roleLabel={
          user.is_super_admin
            ? "Super Admin SaaS"
            : user.role === "TEACHER"
              ? "Guru Mandiri"
              : "Wali Murid"
        }
        schoolLabel={
          user.is_super_admin
            ? "Pemilik Platform Ruang Pintar"
            : user.school_name || "Ruang Kelas Mandiri"
        }
      />
    </div>
  );
}
