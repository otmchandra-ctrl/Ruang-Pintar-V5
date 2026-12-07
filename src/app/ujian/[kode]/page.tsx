import type { Metadata } from "next";
import {
  StudentExamPortal,
  type PublicCbtExamPortalInfo,
} from "@/components/cbt/StudentExamPortal";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Portal Ujian CBT — Ruang Pintar",
  description: "Halaman pengerjaan ujian CBT online Ruang Pintar untuk siswa.",
};

export default async function UjianPortalPage({
  params,
}: {
  params: Promise<{ kode: string }>;
}) {
  const { kode } = await params;
  const supabase = await createSupabaseServerClient();

  if (!supabase) {
    return <StudentExamPortal kodeUjian={kode} initialInfo={null} envConfigured={false} />;
  }

  const { data, error } = await supabase.rpc("get_cbt_exam_portal_info", {
    p_kode_ujian: kode,
  });

  const info =
    error || !data ? null : (data as PublicCbtExamPortalInfo);

  return <StudentExamPortal kodeUjian={kode} initialInfo={info} envConfigured={true} />;
}
