import { Suspense } from "react";
import { redirect } from "next/navigation";
import { buildCompatRedirectUrl } from "@/lib/auth/validation";

async function LoginRedirect({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return redirect(buildCompatRedirectUrl("/masuk", params));
}

export default function LegacyLoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={null}>
      <LoginRedirect searchParams={searchParams} />
    </Suspense>
  );
}
