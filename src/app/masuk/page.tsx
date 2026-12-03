import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginPreviewForm } from "@/components/LoginPreviewForm";

export const metadata: Metadata = {
  title: "Masuk Pratinjau - Ruang Pintar",
  description:
    "Halaman pratinjau masuk untuk guru mencoba alur Ruang Pintar tahap awal.",
};

export default function MasukPage() {
  return (
    <main className="flex min-h-[100dvh] flex-1 items-center justify-center bg-[#F8FAFC] px-4 py-12">
      <Suspense
        fallback={
          <div className="w-full max-w-md rounded-2xl border border-slate-200/90 bg-white p-8 text-base text-[#475569]">
            Memuat formulir pratinjau...
          </div>
        }
      >
        <LoginPreviewForm />
      </Suspense>
    </main>
  );
}
