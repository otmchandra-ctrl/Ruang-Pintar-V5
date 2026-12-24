"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { RoleSchoolSelector } from "@/components/auth/RoleSchoolSelector";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  validateRegisterInput,
  type SchoolChoiceInput,
  type TeacherMode,
  type UserRole,
} from "@/lib/auth/validation";
import { saveOnboardingProfile } from "@/lib/auth/profile-service";

export interface CompleteProfileFormProps {
  defaultName: string;
  email: string;
  initialRole?: UserRole;
  initialTeacherMode?: TeacherMode;
}

export function CompleteProfileForm({
  defaultName,
  email,
  initialRole = "TEACHER",
  initialTeacherMode = "TRIAL",
}: CompleteProfileFormProps) {
  const router = useRouter();
  const [role, setRole] = React.useState<UserRole>(initialRole);
  const [teacherMode, setTeacherMode] = React.useState<TeacherMode>(initialTeacherMode);
  const [schoolChoice, setSchoolChoice] = React.useState<SchoolChoiceInput | null>(null);
  const [namaLengkap, setNamaLengkap] = React.useState(defaultName);
  const [isPending, setIsPending] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    const validation = validateRegisterInput({
      role,
      teacherMode,
      namaLengkap,
      email,
      requirePassword: false,
      schoolChoice,
    });

    if (!validation.valid) {
      setErrorMessage(validation.error);
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setErrorMessage("Layanan Supabase belum dikonfigurasi.");
      return;
    }

    setIsPending(true);
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        setErrorMessage("Sesi Anda telah berakhir. Silakan masuk ulang.");
        setIsPending(false);
        return;
      }

      const { error } = await saveOnboardingProfile(supabase, user, {
        namaLengkap,
        role,
        teacherMode,
        schoolChoice,
      });

      if (error) {
        setErrorMessage(error);
        setIsPending(false);
        return;
      }

      router.push("/dashboard?auth=profile_saved");
      router.refresh();
    } catch {
      setErrorMessage("Gagal menyimpan profil. Silakan coba lagi.");
      setIsPending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3.5 w-full" noValidate>
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 flex items-start gap-2.5">
        <CheckCircle2 className="size-4 text-emerald-600 shrink-0 mt-0.5" />
        <div className="text-[13px] text-emerald-900">
          <p className="font-bold">Akun Google Terhubung</p>
          <p className="text-emerald-800">{email}</p>
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/90 p-2.5 text-[13px] text-rose-800"
        >
          <AlertCircle className="size-4 shrink-0 text-rose-600 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      <RoleSchoolSelector
        role={role}
        onRoleChange={setRole}
        teacherMode={teacherMode}
        onTeacherModeChange={setTeacherMode}
        schoolChoice={schoolChoice}
        onSchoolChoiceChange={setSchoolChoice}
        disabled={isPending}
      />

      <div className="flex flex-col gap-1">
        <label htmlFor="nama_lengkap" className="text-[13px] font-semibold text-[#0F172A]">
          {role === "GUARDIAN" ? "Nama Lengkap Orang Tua / Wali" : "Nama Lengkap & Gelar"}
        </label>
        <Input
          id="nama_lengkap"
          name="nama_lengkap"
          type="text"
          required
          value={namaLengkap}
          onChange={(e) => setNamaLengkap(e.target.value)}
          disabled={isPending}
          inputSize="default"
          className="text-base sm:text-sm"
        />
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="h-11 w-full flex items-center justify-center gap-2 rounded-xl bg-[#1E293B] hover:bg-[#2B3B52] text-white font-semibold text-sm shadow-md transition-all cursor-pointer disabled:opacity-70"
      >
        {isPending ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            <span>Menyimpan Profil...</span>
          </>
        ) : (
          <>
            <span>Simpan &amp; Masuk ke Dashboard</span>
            <ArrowRight className="size-4" />
          </>
        )}
      </button>
    </form>
  );
}
