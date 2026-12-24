import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { STUDENT_SESSION_COOKIE_NAME } from "@/lib/student/portal";

export async function POST() {
  const cookieStore = await cookies();
  const token = cookieStore.get(STUDENT_SESSION_COOKIE_NAME)?.value || "";

  if (token) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      try {
        await supabase.rpc("student_logout_portal", { p_session_token: token });
      } catch {
        // Non-blocking: cookie still cleared below
      }
    }
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(STUDENT_SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });

  return response;
}
