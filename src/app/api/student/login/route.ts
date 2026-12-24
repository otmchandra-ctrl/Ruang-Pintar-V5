import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  normalizeStudentIdentifier,
  STUDENT_SESSION_COOKIE_NAME,
} from "@/lib/student/portal";

const FOURTEEN_DAYS_SECONDS = 60 * 60 * 24 * 14;

export async function POST(request: Request) {
  let body: { identifier?: string; password?: string; classCode?: string } = {};
  try {
    body = (await request.json()) as {
      identifier?: string;
      password?: string;
      classCode?: string;
    };
  } catch {
    return NextResponse.json(
      { ok: false, error: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  const identifier = normalizeStudentIdentifier(body.identifier || "");
  const password = typeof body.password === "string" ? body.password : "";
  const classCode = typeof body.classCode === "string" ? body.classCode.trim() : "";

  if (identifier.length < 2 || password.length < 1) {
    return NextResponse.json(
      { ok: false, error: "Masukkan Kode Siswa atau NISN serta kata sandi Anda." },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { ok: false, error: "Layanan Supabase belum dikonfigurasi." },
      { status: 503 }
    );
  }

  const sessionToken = crypto.randomBytes(32).toString("hex");

  const { data, error } = await supabase.rpc("student_login_portal", {
    p_identifier: identifier,
    p_password: password,
    p_class_code: classCode || null,
    p_session_token: sessionToken,
  });

  if (error || !data) {
    return NextResponse.json(
      {
        ok: false,
        error:
          error?.message ||
          "Tidak dapat memverifikasi akun siswa. Pastikan migrasi portal siswa sudah aktif.",
      },
      { status: 500 }
    );
  }

  const res = data as {
    ok?: boolean;
    code?: string;
    error?: string;
    kode_siswa?: string;
    nama_lengkap?: string;
  };

  if (!res.ok) {
    return NextResponse.json(
      {
        ok: false,
        code: res.code ?? null,
        error: res.error || "Kode siswa/NISN atau kata sandi tidak sesuai.",
      },
      { status: 401 }
    );
  }

  const response = NextResponse.json({
    ok: true,
    student: {
      kode_siswa: res.kode_siswa || "",
      nama_lengkap: res.nama_lengkap || "Siswa",
    },
  });

  response.cookies.set(STUDENT_SESSION_COOKIE_NAME, sessionToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: FOURTEEN_DAYS_SECONDS,
  });

  return response;
}
