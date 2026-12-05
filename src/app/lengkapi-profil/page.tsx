import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthLoginLayout } from "@/components/auth/AuthLoginLayout";
import { CompleteProfileForm } from "@/components/auth/CompleteProfileForm";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ensureProfileFromAuthUser } from "@/lib/auth/profile-service";

export const metadata: Metadata = {
  title: "Lengkapi Profil — Ruang Pintar",
  description: "Pilih peran dan sekolah Anda untuk mulai menggunakan Ruang Pintar.",
};

async function CompleteProfileContent() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    redirect("/masuk");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/masuk");
  }

  const existingProfile = await ensureProfileFromAuthUser(supabase, user);
  if (existingProfile) {
    redirect("/dashboard");
  }

  const defaultName =
    (typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name.trim()) ||
    (typeof user.user_metadata?.name === "string" && user.user_metadata.name.trim()) ||
    user.email?.split("@")[0] ||
    "";

  return (
    <CompleteProfileForm
      defaultName={defaultName}
      email={user.email || ""}
    />
  );
}

export default function LengkapiProfilPage() {
  return (
    <AuthLoginLayout
      badge="Langkah Terakhir"
      title="Lengkapi Profil Anda"
      description="Akun Google Anda berhasil terhubung. Pilih peran dan sekolah untuk menyiapkan ruang kerja Anda."
      topAction={null}
      wideForm
    >
      <Suspense
        fallback={
          <div className="py-8 text-center text-sm text-slate-500">
            Menyiapkan profil Anda...
          </div>
        }
      >
        <CompleteProfileContent />
      </Suspense>
    </AuthLoginLayout>
  );
}
