import { Suspense } from "react";
import { redirect } from "next/navigation";
import { buildCompatRedirectUrl } from "@/lib/auth/validation";

async function RegisterRedirect({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return redirect(buildCompatRedirectUrl("/daftar", params));
}

export default function LegacyRegisterPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={null}>
      <RegisterRedirect searchParams={searchParams} />
    </Suspense>
  );
}
