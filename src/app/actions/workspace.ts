"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Invalidates cached workspace route payloads after authenticated profile,
 * class, or student mutations so prefetched client routes stay up to date.
 */
export async function revalidateWorkspaceRoutes(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return;

  revalidatePath("/dashboard");
  revalidatePath("/kelas-saya");
  revalidatePath("/data-siswa");
  revalidatePath("/profil");
}
