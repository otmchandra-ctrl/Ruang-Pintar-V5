import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { sanitizeRedirectPath } from "@/lib/auth/validation";
import { ensureProfileFromAuthUser } from "@/lib/auth/profile-service";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const nextPath = sanitizeRedirectPath(searchParams.get("next"), "/dashboard");

  if (!code) {
    return NextResponse.redirect(`${origin}/masuk?error=google_failed`);
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.redirect(`${origin}/masuk?error=supabase_unconfigured`);
  }

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    return NextResponse.redirect(`${origin}/masuk?error=google_failed`);
  }

  // Password recovery flow goes directly to reset password page.
  if (nextPath === "/atur-ulang-sandi") {
    return NextResponse.redirect(`${origin}/atur-ulang-sandi`);
  }

  const profile = await ensureProfileFromAuthUser(supabase, data.user);
  if (!profile) {
    return NextResponse.redirect(`${origin}/lengkapi-profil?auth=google_connected`);
  }

  const targetUrl = new URL(nextPath, origin);
  targetUrl.searchParams.set("auth", "google_success");
  return NextResponse.redirect(targetUrl.toString());
}
