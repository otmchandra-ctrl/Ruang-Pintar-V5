import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  STUDENT_SESSION_COOKIE_NAME,
  type StudentPortalDashboardData,
} from "@/lib/student/portal";
import { StudentPortalDashboard } from "@/components/student/StudentPortalDashboard";

export const metadata: Metadata = {
  title: "Portal Siswa — Ruang Pintar",
  description: "Pantau persentase kehadiran, jadwal kelas, dan ujian aktif Anda di Ruang Pintar.",
};

export default async function StudentPortalPage() {
  const supabase = await createSupabaseServerClient();

  if (!supabase) {
    return (
      <main className="min-h-[100dvh] flex items-center justify-center bg-[#F8FAFC] p-6">
        <div className="max-w-md rounded-3xl bg-white border border-slate-200 p-6 text-center space-y-3 shadow-xs">
          <h1 className="text-lg font-bold text-slate-900">Portal Siswa Belum Terhubung</h1>
          <p className="text-[13px] text-slate-600">
            Variabel lingkungan Supabase belum dikonfigurasi pada server ini.
          </p>
          <Link
            href="/masuk?peran=siswa"
            className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-blue-600 text-white text-[13px] font-semibold"
          >
            Kembali ke Halaman Masuk
          </Link>
        </div>
      </main>
    );
  }

  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(STUDENT_SESSION_COOKIE_NAME)?.value || "";

  if (!sessionToken) {
    redirect("/masuk?peran=siswa");
  }

  const { data, error } = await supabase.rpc("student_get_portal_dashboard", {
    p_session_token: sessionToken,
  });

  if (error || !data) {
    redirect("/masuk?peran=siswa");
  }

  const payload = data as StudentPortalDashboardData;
  if (!payload.ok || !payload.student || !payload.classInfo) {
    redirect("/masuk?peran=siswa");
  }

  return <StudentPortalDashboard data={payload} />;
}
