"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Save } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { revalidateWorkspaceRoutes } from "@/app/actions/workspace";
import { AVATAR_PRESETS, getAvatarPreset } from "@/lib/teacher/onboarding-wizard";

export interface ProfileSettingsFormProps {
  userId: string;
  email: string;
  initialName: string;
  initialAvatarId?: string | null;
  roleLabel: string;
  schoolLabel: string;
}

export function ProfileSettingsForm({
  userId,
  email,
  initialName,
  initialAvatarId,
  roleLabel,
  schoolLabel,
}: ProfileSettingsFormProps) {
  const router = useRouter();
  const [namaLengkap, setNamaLengkap] = React.useState(initialName);
  const [avatarId, setAvatarId] = React.useState(getAvatarPreset(initialAvatarId).id);
  const [isPending, setIsPending] = React.useState(false);
  const [saved, setSaved] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaved(false);

    if (namaLengkap.trim().length < 2) {
      setError("Nama lengkap minimal 2 karakter.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setIsPending(true);
    try {
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ nama_lengkap: namaLengkap.trim(), avatar_id: avatarId })
        .eq("id", userId);

      if (updateError) {
        setError(updateError.message || "Gagal memperbarui profil.");
        return;
      }

      setSaved(true);
      await revalidateWorkspaceRoutes();
      router.refresh();
    } finally {
      setIsPending(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="max-w-xl rounded-[24px] bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs space-y-4"
    >
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">
          Profil Saya
        </h1>
        <p className="text-[13px] text-slate-600 dark:text-slate-400 mt-0.5">
          Perbarui nama tampilan yang muncul di Teaching Command Center Anda.
        </p>
      </div>

      {saved && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-[13px] font-semibold text-emerald-800">
          <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
          <span>Profil berhasil diperbarui.</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[13px] font-semibold text-rose-800">
          {error}
        </div>
      )}

      <div className="space-y-4">
        <div>
          <span className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-2">
            Avatar Astronot
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {AVATAR_PRESETS.map((preset) => {
              const selected = preset.id === avatarId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setAvatarId(preset.id)}
                  className={`flex items-center gap-2.5 rounded-xl border p-2 text-left transition-all cursor-pointer ${
                    selected
                      ? `ring-2 ${preset.ringClass}`
                      : "border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${preset.bgGradient} text-base shadow-xs`}
                  >
                    {preset.symbol}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-semibold text-slate-900 dark:text-white leading-tight">
                      {preset.name}
                    </span>
                    <span className="block text-[13px] text-slate-600 dark:text-slate-400 leading-tight">
                      {preset.subtitle}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
            Nama Lengkap &amp; Gelar
          </label>
          <Input
            value={namaLengkap}
            onChange={(e) => setNamaLengkap(e.target.value)}
            required
            inputSize="default"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 border border-slate-200/70 dark:border-slate-700">
            <span className="text-slate-600 dark:text-slate-400 block">Email</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200 break-all">
              {email}
            </span>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 border border-slate-200/70 dark:border-slate-700">
            <span className="text-slate-600 dark:text-slate-400 block">Peran &amp; Sekolah</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {roleLabel} • {schoolLabel}
            </span>
          </div>
        </div>
      </div>

      <Button type="submit" variant="cobalt" isLoading={isPending} className="gap-2">
        <Save className="size-4" />
        <span>Simpan Perubahan</span>
      </Button>
    </form>
  );
}
