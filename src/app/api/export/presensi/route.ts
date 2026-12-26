import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ensureProfileFromAuthUser } from "@/lib/auth/profile-service";
import {
  fetchTeacherAttendanceData,
  fetchTeacherClassesAndStudents,
} from "@/lib/auth/workspace-context";
import { exportAttendanceRecapToExcel } from "@/lib/teacher/attendance-excel";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Layanan autentikasi belum dikonfigurasi." },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Sesi Anda telah berakhir. Silakan masuk kembali." },
      { status: 401 }
    );
  }

  const rawClassId = request.nextUrl.searchParams.get("classId")?.trim() || null;

  const [profile, { classes, students }, { sessions, records }] =
    await Promise.all([
      ensureProfileFromAuthUser(supabase, user),
      fetchTeacherClassesAndStudents(user.id),
      fetchTeacherAttendanceData(user.id),
    ]);

  if (classes.length === 0) {
    return NextResponse.json(
      { error: "Belum ada data kelas untuk diekspor ke Excel." },
      { status: 404 }
    );
  }

  if (rawClassId && rawClassId !== "ALL" && !classes.some((c) => c.id === rawClassId)) {
    return NextResponse.json(
      { error: "Kelas tidak ditemukan atau Anda tidak memiliki akses." },
      { status: 404 }
    );
  }

  const result = await exportAttendanceRecapToExcel({
    classes,
    students,
    sessions,
    records,
    teacherName: profile?.nama_lengkap || null,
    targetClassId: rawClassId,
  });

  return new NextResponse(new Uint8Array(result.buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${result.filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
