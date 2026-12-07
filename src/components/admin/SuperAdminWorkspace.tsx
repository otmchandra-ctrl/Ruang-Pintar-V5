"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  Building2,
  Coins,
  Download,
  GitMerge,
  GraduationCap,
  History,
  Pencil,
  School,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useWorkspaceToast } from "@/components/ui/workspace-toast";
import {
  superAdminEditSchoolAction,
  superAdminExtendTrialAction,
  superAdminMergeSchoolsAction,
  superAdminUpdateSchoolPlanAction,
  superAdminUpdateTeacherPlanAction,
} from "@/app/actions/workspace";
import {
  SCHOOL_PLAN_PRESETS,
  TEACHER_PLAN_PRESETS,
  buildSuperAdminTeachersCsv,
  calculateSchoolBillingSummary,
  computeSaasOverviewMetrics,
  formatRupiah,
  resolveEffectiveTeacherPlan,
  type EffectiveTeacherPlanCode,
  type SchoolJenjang,
  type SchoolPlanTier,
  type SubscriptionStatus,
  type SuperAdminOverviewPayload,
  type SuperAdminSchoolItem,
  type SuperAdminTeacherItem,
  type TeacherPlanTier,
} from "@/lib/admin/super-admin";

type SuperAdminTab = "RINGKASAN" | "GURU" | "SEKOLAH" | "LOG";

export interface SuperAdminWorkspaceProps {
  currentUserId: string;
  currentUserEmail: string;
  authorized: boolean;
  schemaReady: boolean;
  overview: SuperAdminOverviewPayload | null;
}

const ACTION_LABELS: Record<string, string> = {
  EXTEND_TRIAL: "Perpanjang Masa Uji Coba",
  UPDATE_TEACHER_PLAN: "Ubah Paket Guru",
  UPDATE_SCHOOL_LICENSE: "Atur Lisensi Sekolah",
  EDIT_SCHOOL: "Perbarui Data Sekolah",
  MERGE_SCHOOL: "Gabungkan Sekolah Duplikat",
};

function formatJakartaTimestamp(iso: string): string {
  try {
    return (
      new Intl.DateTimeFormat("id-ID", {
        timeZone: "Asia/Jakarta",
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(new Date(iso)) + " WIB"
    );
  } catch {
    return iso;
  }
}

export function SuperAdminWorkspace({
  currentUserId,
  currentUserEmail,
  authorized,
  schemaReady,
  overview,
}: SuperAdminWorkspaceProps) {
  const router = useRouter();
  const toast = useWorkspaceToast();

  const [activeTab, setActiveTab] = React.useState<SuperAdminTab>("RINGKASAN");

  // Teacher Filters & Modal
  const [teacherSearch, setTeacherSearch] = React.useState<string>("");
  const [teacherFilter, setTeacherFilter] = React.useState<"ALL" | EffectiveTeacherPlanCode>("ALL");
  const [busyTeacherId, setBusyTeacherId] = React.useState<string | null>(null);
  const [editingTeacher, setEditingTeacher] = React.useState<SuperAdminTeacherItem | null>(null);
  const [tPlanTier, setTPlanTier] = React.useState<TeacherPlanTier>("GURU_PRO");
  const [tStatus, setTStatus] = React.useState<SubscriptionStatus>("ACTIVE");
  const [tPrice, setTPrice] = React.useState<number>(15000);
  const [tDurationDays, setTDurationDays] = React.useState<number>(30);
  const [tNotes, setTNotes] = React.useState<string>("");

  // School Filters & Modals
  const [schoolSearch, setSchoolSearch] = React.useState<string>("");
  const [editingSchoolMeta, setEditingSchoolMeta] = React.useState<SuperAdminSchoolItem | null>(null);
  const [sNama, setSNama] = React.useState<string>("");
  const [sJenjang, setSJenjang] = React.useState<SchoolJenjang>("SMA");
  const [sNpsn, setSNpsn] = React.useState<string>("");
  const [sLokasi, setSLokasi] = React.useState<string>("");
  const [isSavingSchoolMeta, setIsSavingSchoolMeta] = React.useState<boolean>(false);

  const [licensingSchool, setLicensingSchool] = React.useState<SuperAdminSchoolItem | null>(null);
  const [sPlanTier, setSPlanTier] = React.useState<SchoolPlanTier>("SCHOOL_PREMIUM");
  const [sPlanStatus, setSPlanStatus] = React.useState<SubscriptionStatus>("ACTIVE");
  const [sSeatLimit, setSSeatLimit] = React.useState<number>(100);
  const [sPricePerStudent, setSPricePerStudent] = React.useState<number>(15000);
  const [sIncentivePerStudent, setSIncentivePerStudent] = React.useState<number>(3000);
  const [sDurationDays, setSDurationDays] = React.useState<number>(30);
  const [sPlanNotes, setSPlanNotes] = React.useState<string>("");
  const [isSavingSchoolPlan, setIsSavingSchoolPlan] = React.useState<boolean>(false);

  const [mergeModalOpen, setMergeModalOpen] = React.useState<boolean>(false);
  const [mergeSourceId, setMergeSourceId] = React.useState<string>("");
  const [mergeTargetId, setMergeTargetId] = React.useState<string>("");
  const [isMerging, setIsMerging] = React.useState<boolean>(false);

  if (!schemaReady) {
    return (
      <div className="max-w-3xl mx-auto py-8">
        <div className="rounded-3xl border border-amber-200 bg-amber-50 dark:bg-amber-950/40 dark:border-amber-800 p-6 flex items-start gap-3">
          <AlertTriangle className="size-6 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1.5 text-sm text-amber-950 dark:text-amber-100">
            <h1 className="font-display text-lg font-bold">Skema Super Admin Belum Diaktifkan</h1>
            <p>
              Jalankan file migrasi{" "}
              <code className="font-mono px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900">
                supabase/migrations/0012_super_admin_saas.sql
              </code>{" "}
              di SQL Editor Supabase, lalu daftarkan user ID pemilik platform ke tabel{" "}
              <code className="font-mono px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900">
                public.platform_admins
              </code>
              .
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!authorized || !overview) {
    return (
      <div className="max-w-2xl mx-auto py-10">
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/60 p-6 sm:p-8 shadow-xs space-y-4">
          <div className="size-12 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center">
            <ShieldAlert className="size-6" />
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Akses Terbatas Pemilik Platform
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Halaman <strong>Super Admin SaaS</strong> hanya dapat dibuka oleh akun pemilik yang terdaftar di{" "}
              <code className="font-mono text-xs">public.platform_admins</code>.
            </p>
          </div>
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 space-y-2 text-xs">
            <p className="font-semibold text-slate-700 dark:text-slate-300">
              Jika Anda adalah pemilik platform, jalankan perintah ini sekali di SQL Editor Supabase:
            </p>
            <pre className="font-mono text-[11px] text-slate-800 dark:text-slate-200 overflow-x-auto whitespace-pre-wrap break-all">
{`insert into public.platform_admins (user_id, email, catatan)
values ('${currentUserId}', '${currentUserEmail}', 'Pemilik Ruang Pintar')
on conflict (user_id) do nothing;`}
            </pre>
          </div>
        </div>
      </div>
    );
  }

  const sanitizedOverview: SuperAdminOverviewPayload = {
    ...overview,
    teachers: overview.teachers.filter((t) => t.id !== currentUserId),
  };

  const metrics = computeSaasOverviewMetrics(sanitizedOverview);
  const schoolSubMap = new Map(sanitizedOverview.schools.map((s) => [s.id, s.subscription]));

  const filteredTeachers = sanitizedOverview.teachers.filter((teacher) => {
    const schoolSub = teacher.school_id ? schoolSubMap.get(teacher.school_id) ?? null : null;
    const effective = resolveEffectiveTeacherPlan({
      teacherMode: teacher.teacher_mode,
      trialEndsAt: teacher.trial_ends_at,
      teacherSub: teacher.subscription,
      schoolSub,
    });

    if (teacherFilter !== "ALL" && effective.code !== teacherFilter) return false;
    const q = teacherSearch.trim().toLowerCase();
    if (q) {
      const hay = `${teacher.nama_lengkap} ${teacher.email} ${teacher.school_nama ?? ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const filteredSchools = sanitizedOverview.schools.filter((school) => {
    const q = schoolSearch.trim().toLowerCase();
    if (!q) return true;
    const hay = `${school.nama} ${school.jenjang} ${school.npsn ?? ""} ${school.lokasi ?? ""}`.toLowerCase();
    return hay.includes(q);
  });

  // --- Handlers ---
  const handleQuickExtendTrial = async (teacher: SuperAdminTeacherItem, days: number) => {
    setBusyTeacherId(teacher.id);
    const res = await superAdminExtendTrialAction({
      teacherId: teacher.id,
      days,
      currentTrialEndsAt: teacher.trial_ends_at,
    });
    setBusyTeacherId(null);
    if (!res.ok) {
      toast.error("Gagal memperpanjang trial", res.error ?? undefined);
      return;
    }
    toast.success(`Trial diperpanjang +${days} hari`, teacher.nama_lengkap);
    router.refresh();
  };

  const handleQuickTeacherPlan = async (
    teacher: SuperAdminTeacherItem,
    planTier: TeacherPlanTier,
    monthlyPrice: number,
    status: SubscriptionStatus = "ACTIVE"
  ) => {
    setBusyTeacherId(teacher.id);
    const res = await superAdminUpdateTeacherPlanAction({
      teacherId: teacher.id,
      planTier,
      status,
      monthlyPrice,
      durationDays: 30,
      notes: `Diubah cepat dari Super Admin (${planTier})`,
    });
    setBusyTeacherId(null);
    if (!res.ok) {
      toast.error("Gagal mengubah paket guru", res.error ?? undefined);
      return;
    }
    toast.success("Paket guru diperbarui", teacher.nama_lengkap);
    router.refresh();
  };

  const handleOpenTeacherModal = (teacher: SuperAdminTeacherItem) => {
    setEditingTeacher(teacher);
    const currentTier = teacher.subscription?.plan_tier ?? "GURU_PRO";
    setTPlanTier(currentTier === "TRIAL" || currentTier === "SCHOOL_SPONSORED" ? "GURU_PRO" : currentTier);
    setTStatus(teacher.subscription?.status ?? "ACTIVE");
    setTPrice(teacher.subscription?.monthly_price ?? 15000);
    setTDurationDays(30);
    setTNotes(teacher.subscription?.notes ?? "");
  };

  const handleSaveTeacherModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTeacher) return;
    setBusyTeacherId(editingTeacher.id);
    const res = await superAdminUpdateTeacherPlanAction({
      teacherId: editingTeacher.id,
      planTier: tPlanTier,
      status: tStatus,
      monthlyPrice: Number(tPrice) || 0,
      durationDays: Number(tDurationDays) || 30,
      notes: tNotes,
    });
    setBusyTeacherId(null);
    if (!res.ok) {
      toast.error("Gagal menyimpan paket guru", res.error ?? undefined);
      return;
    }
    toast.success("Paket guru tersimpan", editingTeacher.nama_lengkap);
    setEditingTeacher(null);
    router.refresh();
  };

  const handleOpenEditSchoolMeta = (school: SuperAdminSchoolItem) => {
    setEditingSchoolMeta(school);
    setSNama(school.nama);
    setSJenjang(school.jenjang);
    setSNpsn(school.npsn ?? "");
    setSLokasi(school.lokasi ?? "");
  };

  const handleSaveSchoolMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSchoolMeta) return;
    setIsSavingSchoolMeta(true);
    const res = await superAdminEditSchoolAction({
      schoolId: editingSchoolMeta.id,
      nama: sNama,
      jenjang: sJenjang,
      npsn: sNpsn,
      lokasi: sLokasi,
    });
    setIsSavingSchoolMeta(false);
    if (!res.ok) {
      toast.error("Gagal memperbarui sekolah", res.error ?? undefined);
      return;
    }
    toast.success("Data sekolah diperbarui", sNama);
    setEditingSchoolMeta(null);
    router.refresh();
  };

  const handleOpenSchoolLicense = (school: SuperAdminSchoolItem) => {
    setLicensingSchool(school);
    const sub = school.subscription;
    setSPlanTier(sub?.plan_tier ?? "SCHOOL_PREMIUM");
    setSPlanStatus(sub?.status ?? "ACTIVE");
    setSSeatLimit(sub?.seat_limit ?? Math.max(50, school.student_count || 100));
    setSPricePerStudent(sub?.price_per_student ?? 15000);
    setSIncentivePerStudent(sub?.teacher_incentive_per_student ?? 3000);
    setSDurationDays(30);
    setSPlanNotes(sub?.notes ?? "");
  };

  const handleSaveSchoolLicense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!licensingSchool) return;
    setIsSavingSchoolPlan(true);
    const res = await superAdminUpdateSchoolPlanAction({
      schoolId: licensingSchool.id,
      planTier: sPlanTier,
      status: sPlanStatus,
      seatLimit: Number(sSeatLimit) || null,
      pricePerStudent: sPlanTier === "FREE" ? 0 : Number(sPricePerStudent) || 0,
      teacherIncentivePerStudent:
        sPlanTier === "FREE" ? 0 : Number(sIncentivePerStudent) || 0,
      durationDays: Number(sDurationDays) || 30,
      notes: sPlanNotes,
    });
    setIsSavingSchoolPlan(false);
    if (!res.ok) {
      toast.error("Gagal menyimpan lisensi sekolah", res.error ?? undefined);
      return;
    }
    toast.success("Lisensi sekolah diperbarui", licensingSchool.nama);
    setLicensingSchool(null);
    router.refresh();
  };

  const handleMergeSchools = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsMerging(true);
    const res = await superAdminMergeSchoolsAction({
      sourceSchoolId: mergeSourceId,
      targetSchoolId: mergeTargetId,
    });
    setIsMerging(false);
    if (!res.ok) {
      toast.error("Gagal menggabungkan sekolah", res.error ?? undefined);
      return;
    }
    toast.success("Sekolah duplikat berhasil digabungkan");
    setMergeModalOpen(false);
    setMergeSourceId("");
    setMergeTargetId("");
    router.refresh();
  };

  const handleExportTeachersCsv = () => {
    const csv = buildSuperAdminTeachersCsv(sanitizedOverview.teachers, sanitizedOverview.schools);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "laporan-guru-saas-ruang-pintar.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("CSV Laporan Guru diunduh");
  };

  const previewBilling = calculateSchoolBillingSummary({
    planTier: sPlanTier,
    seatCount: sSeatLimit,
    pricePerStudent: sPricePerStudent,
    teacherIncentivePerStudent: sIncentivePerStudent,
  });

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-3 py-1 rounded-full mb-2">
            <ShieldCheck className="size-3.5" /> Kokpit Pemilik Platform SaaS
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Super Admin Ruang Pintar
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Pantau pertumbuhan pengguna, kelola lisensi sekolah, perpanjang masa uji coba, dan aktifkan paket guru.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={handleExportTeachersCsv}
          className="rounded-xl min-h-[44px] text-xs font-semibold shrink-0"
        >
          <Download className="size-4 mr-1.5" /> Ekspor Data Guru (.CSV)
        </Button>
      </div>

      {/* 4 Mobile-First Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1.5 rounded-2xl bg-slate-100/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800">
        {(
          [
            { id: "RINGKASAN", label: "Ringkasan SaaS", count: null },
            { id: "GURU", label: "Manajemen Guru", count: sanitizedOverview.teachers.length },
            { id: "SEKOLAH", label: "Sekolah & Lisensi", count: sanitizedOverview.schools.length },
            { id: "LOG", label: "Log Aktivitas", count: sanitizedOverview.audit_logs.length },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center justify-center gap-1.5 ${
                active
                  ? "bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-300 shadow-xs border border-slate-200/70 dark:border-slate-700"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <span className="truncate">{tab.label}</span>
              {tab.count !== null && (
                <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-800">
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ===================== TAB 1: RINGKASAN SAAS ===================== */}
      {activeTab === "RINGKASAN" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-1">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Sekolah Terdaftar</span>
                <Building2 className="size-4 text-blue-600" />
              </div>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                {metrics.totalSchools}
              </p>
              <p className="text-xs text-slate-500">
                <strong className="text-indigo-600 dark:text-indigo-400">
                  {metrics.licensedSchoolsCount}
                </strong>{" "}
                berlisensi sekolah aktif
              </p>
            </div>

            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-1">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Guru & Akun Pro</span>
                <UserCheck className="size-4 text-emerald-600" />
              </div>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                {metrics.totalTeachers}
              </p>
              <p className="text-xs text-slate-500">
                <strong className="text-emerald-600">{metrics.paidTeachersCount}</strong> Pro/AI •{" "}
                <strong className="text-indigo-600">{metrics.schoolSponsoredTeachersCount}</strong>{" "}
                Sekolah • <strong className="text-sky-600">{metrics.trialActiveCount}</strong> Trial
              </p>
            </div>

            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-1">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Total Siswa & Kelas</span>
                <Users className="size-4 text-sky-600" />
              </div>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                {metrics.totalStudents}
              </p>
              <p className="text-xs text-slate-500">
                {metrics.totalClasses} kelas • {metrics.totalGuardians} wali murid
              </p>
            </div>

            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-1">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Aktivitas Hari Ini</span>
                <Activity className="size-4 text-violet-600" />
              </div>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                {metrics.sessionsToday}
              </p>
              <p className="text-xs text-slate-500">
                Jurnal KBM hari ini • {metrics.activeCbtExams} CBT aktif
              </p>
            </div>

            <div className="rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white p-4 sm:p-5 space-y-1 shadow-md">
              <div className="flex items-center justify-between text-xs font-semibold text-blue-100">
                <span>Estimasi Pendapatan / Bln</span>
                <TrendingUp className="size-4 text-blue-200" />
              </div>
              <p className="font-mono text-xl sm:text-2xl font-bold">
                {formatRupiah(metrics.estimatedTotalMrr)}
              </p>
              <p className="text-[11px] text-blue-100/90">
                Guru: {formatRupiah(metrics.estimatedTeacherMrr)} • Sekolah:{" "}
                {formatRupiah(metrics.estimatedSchoolMrr)}
              </p>
            </div>

            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-900/70 p-4 sm:p-5 space-y-1">
              <div className="flex items-center justify-between text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                <span>Alokasi Insentif Guru</span>
                <Coins className="size-4 text-emerald-600" />
              </div>
              <p className="font-mono text-xl sm:text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                {formatRupiah(metrics.totalTeacherIncentivePool)}
              </p>
              <p className="text-[11px] text-slate-500">
                Dana kembali ke sekolah (Rp 3.000/siswa) untuk soal & koreksi
              </p>
            </div>
          </div>

          {/* Expiring / Expired Trials Follow-Up */}
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Perlu Tindak Lanjut (Trial Hampir Habis / Kedaluwarsa)
                </h2>
                <p className="text-xs text-slate-500">
                  Guru dengan masa uji coba ≤ 5 hari atau sudah berakhir agar mudah dihubungi dan diaktifkan.
                </p>
              </div>
              <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                {metrics.expiringSoonTeachers.length} akun
              </span>
            </div>

            {metrics.expiringSoonTeachers.length === 0 ? (
              <p className="text-sm text-slate-500 py-3">
                Semua akun guru masih memiliki masa uji coba aman atau sudah berstatus berbayar.
              </p>
            ) : (
              <div className="space-y-2.5">
                {metrics.expiringSoonTeachers.slice(0, 8).map(({ teacher, effective }) => (
                  <div
                    key={teacher.id}
                    className="rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-slate-900 dark:text-white">
                          {teacher.nama_lengkap}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${effective.badgeClass}`}
                        >
                          {effective.label}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 truncate">
                        {teacher.email} • {teacher.school_nama ?? "Guru Mandiri"} •{" "}
                        {teacher.class_count} kelas / {teacher.student_count} siswa
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busyTeacherId === teacher.id}
                        onClick={() => handleQuickExtendTrial(teacher, 30)}
                        className="rounded-xl text-xs min-h-[38px]"
                      >
                        +30 Hari Trial
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        disabled={busyTeacherId === teacher.id}
                        onClick={() => handleQuickTeacherPlan(teacher, "GURU_PRO", 15000)}
                        className="rounded-xl text-xs min-h-[38px] bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        Aktifkan Pro (15rb)
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================== TAB 2: MANAJEMEN GURU ===================== */}
      {activeTab === "GURU" && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3.5 flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={teacherSearch}
                onChange={(e) => setTeacherSearch(e.target.value)}
                placeholder="Cari nama guru, email, atau sekolah..."
                className="pl-9 h-10 rounded-xl"
              />
            </div>
            <select
              value={teacherFilter}
              onChange={(e) =>
                setTeacherFilter(e.target.value as "ALL" | EffectiveTeacherPlanCode)
              }
              className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              <option value="ALL">Semua Status Paket</option>
              <option value="TRIAL_ACTIVE">Trial Aktif</option>
              <option value="TRIAL_EXPIRED">Trial Habis</option>
              <option value="GURU_PRO">Guru Pro</option>
              <option value="GURU_AI">Guru Pintar AI</option>
              <option value="SCHOOL_SPONSORED">Lisensi Sekolah</option>
              <option value="FREE_LIMITED">Gratis Terbatas</option>
              <option value="SUSPENDED">Dinonaktifkan</option>
            </select>
          </div>

          <div className="space-y-3">
            {filteredTeachers.map((teacher) => {
              const schoolSub = teacher.school_id
                ? schoolSubMap.get(teacher.school_id) ?? null
                : null;
              const effective = resolveEffectiveTeacherPlan({
                teacherMode: teacher.teacher_mode,
                trialEndsAt: teacher.trial_ends_at,
                teacherSub: teacher.subscription,
                schoolSub,
              });
              const isBusy = busyTeacherId === teacher.id;

              return (
                <div
                  key={teacher.id}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-slate-900 dark:text-white">
                        {teacher.nama_lengkap}
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${effective.badgeClass}`}
                      >
                        {effective.label}
                      </span>
                      {effective.monthlyPrice > 0 && (
                        <span className="font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                          {formatRupiah(effective.monthlyPrice)}/bln
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 truncate">
                      {teacher.email} • {teacher.school_nama ?? "Guru Mandiri"} •{" "}
                      <span className="font-mono">
                        {teacher.class_count} kelas / {teacher.student_count} siswa
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={isBusy}
                      onClick={() => handleQuickExtendTrial(teacher, 30)}
                      className="rounded-xl text-xs min-h-[38px]"
                    >
                      +30 Hr Trial
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={isBusy}
                      onClick={() => handleQuickTeacherPlan(teacher, "GURU_PRO", 15000)}
                      className="rounded-xl text-xs min-h-[38px] text-emerald-700 border-emerald-200"
                    >
                      Pro 15rb
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={isBusy}
                      onClick={() => handleQuickTeacherPlan(teacher, "GURU_AI", 35000)}
                      className="rounded-xl text-xs min-h-[38px] text-violet-700 border-violet-200"
                    >
                      <Sparkles className="size-3.5 mr-1" /> AI 35rb
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => handleOpenTeacherModal(teacher)}
                      className="rounded-xl text-xs min-h-[38px] bg-slate-900 hover:bg-black text-white dark:bg-slate-800"
                    >
                      Atur Detail
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ===================== TAB 3: SEKOLAH & LISENSI ===================== */}
      {activeTab === "SEKOLAH" && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3.5 flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={schoolSearch}
                onChange={(e) => setSchoolSearch(e.target.value)}
                placeholder="Cari nama sekolah, NPSN, atau lokasi..."
                className="pl-9 h-10 rounded-xl"
              />
            </div>
            {sanitizedOverview.schools.length >= 2 && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setMergeSourceId(sanitizedOverview.schools[sanitizedOverview.schools.length - 1]?.id ?? "");
                  setMergeTargetId(sanitizedOverview.schools[0]?.id ?? "");
                  setMergeModalOpen(true);
                }}
                className="rounded-xl min-h-[40px] text-xs font-semibold shrink-0"
              >
                <GitMerge className="size-4 mr-1.5" /> Gabungkan Sekolah Duplikat
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredSchools.map((school) => {
              const sub = school.subscription;
              const isLicensed = sub && sub.plan_tier !== "FREE" && sub.status === "ACTIVE";
              const seats = sub?.seat_limit && sub.seat_limit > 0 ? sub.seat_limit : school.student_count;
              const billing = sub
                ? calculateSchoolBillingSummary({
                    planTier: sub.plan_tier,
                    seatCount: seats,
                    pricePerStudent: sub.price_per_student,
                    teacherIncentivePerStudent: sub.teacher_incentive_per_student,
                  })
                : null;

              return (
                <div
                  key={school.id}
                  className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            {school.jenjang}
                          </span>
                          <span
                            className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                              isLicensed
                                ? "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800"
                                : "bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700"
                            }`}
                          >
                            {sub?.plan_tier === "SCHOOL_PREMIUM"
                              ? "Sekolah Penuh + Insentif Guru"
                              : sub?.plan_tier === "SCHOOL_REGULAR"
                                ? "Sekolah Hemat"
                                : "Gratis / Belum Berlisensi"}
                          </span>
                        </div>
                        <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                          {school.nama}
                        </h3>
                        <p className="text-xs text-slate-500">
                          NPSN: {school.npsn || "—"} • Lokasi: {school.lokasi || "—"}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center rounded-2xl bg-slate-50 dark:bg-slate-950 p-3 border border-slate-200/70 dark:border-slate-800">
                      <div>
                        <span className="text-[11px] text-slate-500 block">Guru</span>
                        <span className="font-mono text-base font-bold">{school.teacher_count}</span>
                      </div>
                      <div>
                        <span className="text-[11px] text-slate-500 block">Kelas</span>
                        <span className="font-mono text-base font-bold">{school.class_count}</span>
                      </div>
                      <div>
                        <span className="text-[11px] text-slate-500 block">Siswa</span>
                        <span className="font-mono text-base font-bold">{school.student_count}</span>
                      </div>
                    </div>

                    {isLicensed && billing && (
                      <div className="rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-900 p-3 text-xs space-y-1">
                        <div className="flex justify-between">
                          <span className="text-slate-600 dark:text-slate-300">
                            Tagihan ({seats} kursi × {formatRupiah(sub!.price_per_student)}):
                          </span>
                          <strong className="font-mono text-indigo-700 dark:text-indigo-300">
                            {formatRupiah(billing.grossMonthly)}/bln
                          </strong>
                        </div>
                        {billing.teacherIncentivePool > 0 && (
                          <div className="flex justify-between">
                            <span className="text-slate-600 dark:text-slate-300">
                              Dana Insentif Guru ({formatRupiah(sub!.teacher_incentive_per_student)}/siswa):
                            </span>
                            <strong className="font-mono text-emerald-700 dark:text-emerald-300">
                              {formatRupiah(billing.teacherIncentivePool)}/bln
                            </strong>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenEditSchoolMeta(school)}
                      className="rounded-xl min-h-[40px] text-xs"
                    >
                      <Pencil className="size-3.5 mr-1.5" /> Edit Profil Sekolah
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => handleOpenSchoolLicense(school)}
                      className="rounded-xl min-h-[40px] text-xs bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      <GraduationCap className="size-3.5 mr-1.5" /> Atur Lisensi Sekolah
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ===================== TAB 4: LOG AKTIVITAS ===================== */}
      {activeTab === "LOG" && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-3">
          <div className="flex items-center gap-2">
            <History className="size-5 text-blue-600" />
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Riwayat Aktivitas Super Admin
            </h2>
          </div>

          {sanitizedOverview.audit_logs.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">
              Belum ada aktivitas perubahan paket atau data sekolah yang tercatat.
            </p>
          ) : (
            <div className="space-y-2.5">
              {sanitizedOverview.audit_logs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {ACTION_LABELS[log.action] ?? log.action}
                      </span>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {log.target_type}
                      </span>
                    </div>
                    <p className="font-mono text-[11px] text-slate-500 break-all">
                      {JSON.stringify(log.detail)}
                    </p>
                  </div>
                  <span className="font-mono text-xs text-slate-500 shrink-0">
                    {formatJakartaTimestamp(log.created_at)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal Atur Paket Guru */}
      {editingTeacher && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveTeacherModal}
            className="max-w-md w-full rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-slate-900 dark:text-white">
                  Atur Paket Guru
                </h3>
                <p className="text-xs text-slate-500">{editingTeacher.nama_lengkap}</p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setEditingTeacher(null)}
              >
                <X className="size-4" />
              </Button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Pilihan Paket
                </label>
                <select
                  value={tPlanTier}
                  onChange={(e) => {
                    const next = e.target.value as TeacherPlanTier;
                    setTPlanTier(next);
                    const preset = TEACHER_PLAN_PRESETS.find((p) => p.tier === next);
                    if (preset) setTPrice(preset.defaultPrice);
                  }}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  {TEACHER_PLAN_PRESETS.map((p) => (
                    <option key={p.tier} value={p.tier}>
                      {p.label} ({formatRupiah(p.defaultPrice)}/bln)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Status Akun
                  </label>
                  <select
                    value={tStatus}
                    onChange={(e) => setTStatus(e.target.value as SubscriptionStatus)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    <option value="ACTIVE">Aktif</option>
                    <option value="EXPIRED">Kedaluwarsa</option>
                    <option value="SUSPENDED">Dinonaktifkan</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Durasi (Hari)
                  </label>
                  <Input
                    type="number"
                    min={1}
                    max={730}
                    value={tDurationDays}
                    onChange={(e) => setTDurationDays(Number(e.target.value))}
                    className="h-10 rounded-xl font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Harga Bulanan (Rp)
                </label>
                <Input
                  type="number"
                  min={0}
                  value={tPrice}
                  onChange={(e) => setTPrice(Number(e.target.value))}
                  className="h-10 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Catatan Pembayaran / Promo
                </label>
                <Input
                  value={tNotes}
                  onChange={(e) => setTNotes(e.target.value)}
                  placeholder="Contoh: Transfer BCA 07/12/2026"
                  className="h-10 rounded-xl"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingTeacher(null)}
                className="rounded-xl"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={busyTeacherId === editingTeacher.id}
                className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white"
              >
                Simpan Paket
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Edit Profil Sekolah */}
      {editingSchoolMeta && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveSchoolMeta}
            className="max-w-md w-full rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-slate-900 dark:text-white">
                Edit Profil Sekolah
              </h3>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setEditingSchoolMeta(null)}
              >
                <X className="size-4" />
              </Button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Nama Sekolah *
                </label>
                <Input
                  value={sNama}
                  onChange={(e) => setSNama(e.target.value)}
                  className="h-10 rounded-xl"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Jenjang
                  </label>
                  <select
                    value={sJenjang}
                    onChange={(e) => setSJenjang(e.target.value as SchoolJenjang)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    {(["SD", "SMP", "SMA", "SMK", "UMUM"] as const).map((j) => (
                      <option key={j} value={j}>
                        {j}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    NPSN (Opsional)
                  </label>
                  <Input
                    value={sNpsn}
                    onChange={(e) => setSNpsn(e.target.value)}
                    className="h-10 rounded-xl font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Kota / Lokasi (Opsional)
                </label>
                <Input
                  value={sLokasi}
                  onChange={(e) => setSLokasi(e.target.value)}
                  className="h-10 rounded-xl"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingSchoolMeta(null)}
                className="rounded-xl"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={isSavingSchoolMeta}
                className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white"
              >
                {isSavingSchoolMeta ? "Menyimpan..." : "Simpan Data Sekolah"}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Atur Lisensi Sekolah */}
      {licensingSchool && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveSchoolLicense}
            className="max-w-lg w-full rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-slate-900 dark:text-white">
                  Atur Lisensi Sekolah
                </h3>
                <p className="text-xs text-slate-500">{licensingSchool.nama}</p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setLicensingSchool(null)}
              >
                <X className="size-4" />
              </Button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Paket Lisensi Sekolah
                </label>
                <select
                  value={sPlanTier}
                  onChange={(e) => {
                    const next = e.target.value as SchoolPlanTier;
                    setSPlanTier(next);
                    const preset = SCHOOL_PLAN_PRESETS.find((p) => p.tier === next);
                    if (preset) {
                      setSPricePerStudent(preset.defaultPricePerStudent);
                      setSIncentivePerStudent(preset.defaultIncentivePerStudent);
                    }
                  }}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  {SCHOOL_PLAN_PRESETS.map((p) => (
                    <option key={p.tier} value={p.tier}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Kuota Siswa / Kursi
                  </label>
                  <Input
                    type="number"
                    min={1}
                    value={sSeatLimit}
                    onChange={(e) => setSSeatLimit(Number(e.target.value))}
                    className="h-10 rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Masa Aktif (Hari)
                  </label>
                  <Input
                    type="number"
                    min={1}
                    max={1095}
                    value={sDurationDays}
                    onChange={(e) => setSDurationDays(Number(e.target.value))}
                    className="h-10 rounded-xl font-mono"
                  />
                </div>
              </div>

              {sPlanTier !== "FREE" && (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Tarif / Siswa / Bln (Rp)
                    </label>
                    <Input
                      type="number"
                      min={0}
                      value={sPricePerStudent}
                      onChange={(e) => setSPricePerStudent(Number(e.target.value))}
                      className="h-10 rounded-xl font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Insentif Guru / Siswa (Rp)
                    </label>
                    <Input
                      type="number"
                      min={0}
                      value={sIncentivePerStudent}
                      onChange={(e) => setSIncentivePerStudent(Number(e.target.value))}
                      className="h-10 rounded-xl font-mono"
                    />
                  </div>
                </div>
              )}

              <div className="rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3.5 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Tagihan Sekolah / Bln:</span>
                  <strong className="font-mono text-slate-900 dark:text-white">
                    {formatRupiah(previewBilling.grossMonthly)}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Alokasi Insentif Soal & Koreksi Guru:</span>
                  <strong className="font-mono text-emerald-600">
                    {formatRupiah(previewBilling.teacherIncentivePool)}
                  </strong>
                </div>
                <div className="flex justify-between border-t border-slate-200 dark:border-slate-800 pt-1">
                  <span className="text-slate-500">Pendapatan Bersih Platform:</span>
                  <strong className="font-mono text-blue-600">
                    {formatRupiah(previewBilling.netPlatformRevenue)}
                  </strong>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Status Lisensi
                  </label>
                  <select
                    value={sPlanStatus}
                    onChange={(e) => setSPlanStatus(e.target.value as SubscriptionStatus)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    <option value="ACTIVE">Aktif</option>
                    <option value="EXPIRED">Kedaluwarsa</option>
                    <option value="SUSPENDED">Ditangguhkan</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Catatan / MOU
                  </label>
                  <Input
                    value={sPlanNotes}
                    onChange={(e) => setSPlanNotes(e.target.value)}
                    placeholder="No. Invoice / PIC sekolah"
                    className="h-10 rounded-xl"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => setLicensingSchool(null)}
                className="rounded-xl"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={isSavingSchoolPlan}
                className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white"
              >
                {isSavingSchoolPlan ? "Menyimpan..." : "Simpan Lisensi Sekolah"}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Gabungkan Sekolah Duplikat */}
      {mergeModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleMergeSchools}
            className="max-w-md w-full rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <School className="size-5 text-blue-600" />
                <h3 className="font-display font-bold text-slate-900 dark:text-white">
                  Gabungkan Sekolah Duplikat
                </h3>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setMergeModalOpen(false)}
              >
                <X className="size-4" />
              </Button>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Seluruh guru, wali murid, dan kelas dari <strong>Sekolah Asal</strong> akan dipindahkan ke{" "}
              <strong>Sekolah Tujuan</strong>, lalu entri sekolah asal yang duplikat dihapus.
            </p>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Sekolah Asal (Duplikat, akan dihapus)
                </label>
                <select
                  value={mergeSourceId}
                  onChange={(e) => setMergeSourceId(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  {sanitizedOverview.schools.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nama} ({s.jenjang}) — {s.teacher_count} guru
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Sekolah Tujuan (Dipertahankan)
                </label>
                <select
                  value={mergeTargetId}
                  onChange={(e) => setMergeTargetId(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  {sanitizedOverview.schools.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nama} ({s.jenjang}) — {s.teacher_count} guru
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => setMergeModalOpen(false)}
                className="rounded-xl"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={isMerging || !mergeSourceId || !mergeTargetId || mergeSourceId === mergeTargetId}
                className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white"
              >
                {isMerging ? "Menggabungkan..." : "Gabungkan Sekarang"}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
