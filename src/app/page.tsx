import { Suspense } from "react";
import { ModernLandingView } from "@/components/ModernLandingView";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ensureProfileFromAuthUser } from "@/lib/auth/profile-service";

async function HomeWithSession() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return <ModernLandingView user={null} />;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return <ModernLandingView user={null} />;
  }

  const profile = await ensureProfileFromAuthUser(supabase, user);

  return (
    <ModernLandingView
      user={{
        id: user.id,
        nama:
          profile?.nama_lengkap ||
          (typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name) ||
          user.email ||
          "Pengguna",
        username: user.email || "",
        role: profile?.role || "TEACHER",
      }}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<ModernLandingView user={null} />}>
      <HomeWithSession />
    </Suspense>
  );
}
