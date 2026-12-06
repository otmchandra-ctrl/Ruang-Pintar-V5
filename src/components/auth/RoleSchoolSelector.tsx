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
        <span className="text-[10.5px] font-bold text-slate-700 uppercase tracking-wider select-none">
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
            className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              role === "TEACHER"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <GraduationCap className="h-3.5 w-3.5 text-[#2563EB]" />
            <span>Guru Mandiri</span>
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              onRoleChange("GUARDIAN");
              onSchoolChoiceChange(null);
            }}
            className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              role === "GUARDIAN"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Users className="h-3.5 w-3.5 text-amber-600" />
            <span>Wali Murid</span>
          </button>
        </div>
      </div>

      {role === "TEACHER" && (
        <div className="flex items-center justify-between text-[11px] px-2.5 py-1.5 rounded-lg bg-blue-50/75 border border-blue-100/90">
          <span className="font-semibold text-blue-900">
            {teacherMode === "TRIAL"
              ? "Coba Gratis 30 Hari (Otomatis)"
              : "Gabung / Daftarkan Sekolah"}
          </span>
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              const nextMode = teacherMode === "TRIAL" ? "JOIN" : "TRIAL";
              onTeacherModeChange(nextMode);
              onSchoolChoiceChange(null);
            }}
            className="font-bold text-[#2563EB] hover:underline cursor-pointer"
          >
            {teacherMode === "TRIAL" ? "Gabung Sekolah?" : "Kembali ke Coba Mandiri"}
          </button>
        </div>
      )}

      {(role === "GUARDIAN" || (role === "TEACHER" && teacherMode === "JOIN")) && (
        <div className="rounded-xl border border-slate-200 bg-white/80 p-3 shadow-2xs">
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
