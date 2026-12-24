"use client";

import * as React from "react";
import { GraduationCap, Users } from "lucide-react";
import { SchoolDiscovery } from "@/components/auth/SchoolDiscovery";
import type {
  SchoolChoiceInput,
  TeacherMode,
  UserRole,
} from "@/lib/auth/validation";

export interface RoleSchoolSelectorProps {
  role: UserRole;
  onRoleChange: (role: UserRole) => void;
  teacherMode: TeacherMode;
  onTeacherModeChange: (mode: TeacherMode) => void;
  schoolChoice: SchoolChoiceInput | null;
  onSchoolChoiceChange: (choice: SchoolChoiceInput | null) => void;
  disabled?: boolean;
}

export function RoleSchoolSelector({
  role,
  onRoleChange,
  teacherMode,
  onTeacherModeChange,
  schoolChoice,
  onSchoolChoiceChange,
  disabled = false,
}: RoleSchoolSelectorProps) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-col gap-1">
        <span className="text-[13px] font-semibold text-slate-700 uppercase tracking-[0.04em] select-none">
          Daftar Sebagai
        </span>
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200/80">
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              onRoleChange("TEACHER");
              onTeacherModeChange("TRIAL");
              onSchoolChoiceChange(null);
            }}
            className={`min-h-[44px] py-2.5 px-3 rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              role === "TEACHER"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <GraduationCap className="h-4 w-4 text-[#2563EB]" />
            <span>Saya Guru</span>
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              onRoleChange("GUARDIAN");
              onSchoolChoiceChange(null);
            }}
            className={`min-h-[44px] py-2.5 px-3 rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              role === "GUARDIAN"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Users className="h-4 w-4 text-amber-600" />
            <span>Wali Murid</span>
          </button>
        </div>
      </div>

      {role === "TEACHER" && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] px-1">
          <span className="text-slate-600">
            {teacherMode === "TRIAL"
              ? "Otomatis gratis 30 hari penuh — isi nama sekolah setelah masuk."
              : "Gabung ke profil sekolah yang sudah terdaftar."}
          </span>
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              const nextMode = teacherMode === "TRIAL" ? "JOIN" : "TRIAL";
              onTeacherModeChange(nextMode);
              onSchoolChoiceChange(null);
            }}
            className="text-[13px] font-semibold text-[#2563EB] hover:underline cursor-pointer whitespace-nowrap"
          >
            {teacherMode === "TRIAL"
              ? "Sekolah sudah terdaftar? Cari sekolah"
              : "Kembali ke Coba Gratis 30 Hari"}
          </button>
        </div>
      )}

      {(role === "GUARDIAN" || (role === "TEACHER" && teacherMode === "JOIN")) && (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
          <SchoolDiscovery
            key={`${role}-${role === "TEACHER" ? teacherMode : "guardian"}`}
            selectedChoice={schoolChoice}
            onSelect={onSchoolChoiceChange}
          />
        </div>
      )}
    </div>
  );
}
