"use client";

import * as React from "react";
import {
  Ban,
  Building2,
  CheckCircle2,
  Crown,
  GraduationCap,
  Pencil,
  Users,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getSchoolDetailInspectSummary,
  type SuperAdminSchoolItem,
  type SuperAdminTeacherItem,
} from "@/lib/admin/super-admin";

export interface SchoolInspectDrawerProps {
  school: SuperAdminSchoolItem | null;
  teachers: SuperAdminTeacherItem[];
  busySchoolId: string | null;
  onClose: () => void;
  onEditMeta: (school: SuperAdminSchoolItem) => void;
  onEditLicense: (school: SuperAdminSchoolItem) => void;
  onToggleStatus: (school: SuperAdminSchoolItem) => void;
  onEditTeacher: (teacher: SuperAdminTeacherItem) => void;
}

export function SchoolInspectDrawer({
  school,
  teachers,
  busySchoolId,
  onClose,
  onEditMeta,
  onEditLicense,
  onToggleStatus,
  onEditTeacher,
}: SchoolInspectDrawerProps) {
  if (!school) return null;

  const summary = getSchoolDetailInspectSummary(school, teachers);
  const isSuspended = school.subscription?.status === "SUSPENDED";
  const isBusy = busySchoolId === school.id;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Tinjau Sekolah ${school.nama}`}
      className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center sm:justify-end p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl h-auto max-h-[90vh] sm:h-full sm:max-h-[calc(100vh-2rem)] rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[13px] font-semibold tracking-[0.04em] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                <Building2 className="size-3" /> {school.jenjang}
              </span>
              <span
                className={`text-[13px] font-semibold tracking-[0.04em] px-2.5 py-0.5 rounded-full border ${
                  isSuspended
                    ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800"
                    : "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800"
                }`}
              >
                {summary.planLabel}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-white truncate">
              {school.nama}
            </h2>
            <p className="text-[13px] text-slate-600 dark:text-slate-400">
              NPSN: <span className="num">{school.npsn || "Belum diisi"}</span> • Lokasi: {school.lokasi || "Belum diisi"}
            </p>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            aria-label="Tutup Tinjauan Sekolah"
            className="min-h-[40px] min-w-[40px] rounded-xl"
          >
            <X className="size-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-3 gap-2.5 text-center rounded-2xl bg-slate-50 dark:bg-slate-950 p-3.5 border border-slate-200/70 dark:border-slate-800">
            <div>
              <span className="text-[13px] text-slate-600 dark:text-slate-400 block">Guru Terdaftar</span>
              <span className="num text-lg font-bold text-slate-900 dark:text-white">
                {school.teacher_count}
              </span>
            </div>
            <div>
              <span className="text-[13px] text-slate-600 dark:text-slate-400 block">Total Kelas</span>
              <span className="num text-lg font-bold text-slate-900 dark:text-white">
                {school.class_count}
              </span>
            </div>
            <div>
              <span className="text-[13px] text-slate-600 dark:text-slate-400 block">Total Siswa</span>
              <span className="num text-lg font-bold text-slate-900 dark:text-white">
                {school.student_count}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => {
                onClose();
                onEditLicense(school);
              }}
              className="rounded-xl min-h-[42px] text-[13px] bg-blue-600 hover:bg-blue-700 text-white"
            >
              <GraduationCap className="size-3.5 mr-1.5" /> Atur Paket Sekolah
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                onClose();
                onEditMeta(school);
              }}
              className="rounded-xl min-h-[42px] text-[13px]"
            >
              <Pencil className="size-3.5 mr-1.5" /> Edit Profil
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isBusy}
              onClick={() => onToggleStatus(school)}
              className={`rounded-xl min-h-[42px] text-[13px] ${
                isSuspended
                  ? "text-emerald-700 border-emerald-200"
                  : "text-rose-700 border-rose-200"
              }`}
            >
              {isSuspended ? (
                <>
                  <CheckCircle2 className="size-3.5 mr-1.5" /> Aktifkan Sekolah
                </>
              ) : (
                <>
                  <Ban className="size-3.5 mr-1.5" /> Tangguhkan
                </>
              )}
            </Button>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Users className="size-4 text-blue-600" />
                <span>Daftar Guru di Sekolah Ini ({summary.teachers.length})</span>
              </h3>
            </div>

            {summary.teachers.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-5 text-center text-[13px] text-slate-600 dark:text-slate-400">
                Belum ada akun guru yang terhubung ke sekolah ini. Guru dapat memilih sekolah ini saat mendaftar atau melengkapi profil.
              </div>
            ) : (
              <div className="space-y-2.5">
                {summary.teachers.map(({ teacher, effective }) => (
                  <div
                    key={teacher.id}
                    className="rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-sm text-slate-900 dark:text-white">
                          {teacher.nama_lengkap}
                        </span>
                        {teacher.is_school_owner && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 text-[13px] font-semibold tracking-[0.04em]">
                            <Crown className="size-2.5" /> Pendaftar Awal
                          </span>
                        )}
                        <span
                          className={`text-[13px] font-semibold tracking-[0.04em] px-2 py-0.5 rounded-full border ${effective.badgeClass}`}
                        >
                          {effective.label}
                        </span>
                      </div>
                      <p className="text-[13px] text-slate-600 dark:text-slate-400 truncate">
                        {teacher.email} • <span className="num">{teacher.class_count}</span> kelas / <span className="num">{teacher.student_count}</span> siswa
                      </p>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        onClose();
                        onEditTeacher(teacher);
                      }}
                      className="rounded-xl min-h-[38px] text-[13px] shrink-0"
                    >
                      Atur Paket
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
