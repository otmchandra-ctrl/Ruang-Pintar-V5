"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Ban,
  CheckCircle2,
  Download,
  Eye,
  GitMerge,
  GraduationCap,
  History,
  Pencil,
  Plus,
  School,
  Search,
  ShieldAlert,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useWorkspaceToast } from "@/components/ui/workspace-toast";
import { OverviewDashboardSection } from "./OverviewDashboardSection";
import { SchoolInspectDrawer } from "./SchoolInspectDrawer";
import {
  superAdminCreateSchoolAction,
  superAdminEditSchoolAction,
  superAdminExtendTrialAction,
  superAdminMergeSchoolsAction,
  superAdminToggleSchoolStatusAction,
  superAdminUpdateSchoolPlanAction,
  superAdminUpdateTeacherPlanAction,
} from "@/app/actions/workspace";
import {
  GURU_PRO_MONTHLY_PRICE,
  SCHOOL_PLAN_PRESETS,
  TEACHER_PLAN_PRESETS,
  buildSuperAdminTeachersCsv,
  calculateSchoolBillingSummary,
  canDeleteOrMergeSchool,
  computePlatformAttendanceSummary,
  computeSaasOverviewMetrics,
  formatAuditLogSummary,
  formatRupiah,
  getSchoolsNeedingAttention,
  resolveEffectiveTeacherPlan,
  resolveSchoolPlanLabel,
  type EffectiveTeacherPlanCode,
  type SchoolJenjang,
  type SchoolPlanTier,
  type SubscriptionStatus,
  type SuperAdminAuditLogItem,
  type SuperAdminOverviewPayload,
  type SuperAdminSchoolItem,
  type SuperAdminTeacherItem,
  type TeacherPlanTier,
} from "@/lib/admin/super-admin";

export type SuperAdminSectionMode = "DASHBOARD" | "SEKOLAH" | "PENGGUNA" | "LOG";
type UserDirectoryRoleTab = "TEACHER" | "GUARDIAN";

export interface SuperAdminWorkspaceProps {
  currentUserId: string;
  currentUserEmail: string;
  currentUserName?: string;
  mode?: SuperAdminSectionMode;
  authorized: boolean;
  schemaReady: boolean;
  overview: SuperAdminOverviewPayload | null;
}

const ACTION_LABELS: Record<string, string> = {
  EXTEND_TRIAL: "Perpanjang Masa Uji Coba",
  UPDATE_TEACHER_PLAN: "Ubah Paket Guru",
  UPDATE_SCHOOL_LICENSE: "Atur Lisensi Sekolah",
  CREATE_SCHOOL: "Daftarkan Sekolah Baru",
  EDIT_SCHOOL: "Perbarui Data Sekolah",
  TOGGLE_SCHOOL_STATUS: "Status Operasional Sekolah",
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
  currentUserName,
  mode = "DASHBOARD",
  authorized,
  schemaReady,
  overview,
}: SuperAdminWorkspaceProps) {
  const router = useRouter();
  const toast = useWorkspaceToast();

  // User directory state (Guru + Wali Murid)
  const [userRoleTab, setUserRoleTab] = React.useState<UserDirectoryRoleTab>("TEACHER");
  const [teacherSearch, setTeacherSearch] = React.useState<string>("");
  const [teacherFilter, setTeacherFilter] = React.useState<"ALL" | EffectiveTeacherPlanCode>("ALL");
  const [guardianSearch, setGuardianSearch] = React.useState<string>("");
  const [busyTeacherId, setBusyTeacherId] = React.useState<string | null>(null);
  const [editingTeacher, setEditingTeacher] = React.useState<SuperAdminTeacherItem | null>(null);
  const [tPlanTier, setTPlanTier] = React.useState<TeacherPlanTier>("GURU_PRO");
  const [tStatus, setTStatus] = React.useState<SubscriptionStatus>("ACTIVE");
  const [tPrice, setTPrice] = React.useState<number>(GURU_PRO_MONTHLY_PRICE);
  const [tDurationDays, setTDurationDays] = React.useState<number>(30);
  const [tNotes, setTNotes] = React.useState<string>("");

  // School directory state
  const [schoolSearch, setSchoolSearch] = React.useState<string>("");
  const [busySchoolId, setBusySchoolId] = React.useState<string | null>(null);

  const [createSchoolOpen, setCreateSchoolOpen] = React.useState<boolean>(false);
  const [cNama, setCNama] = React.useState<string>("");
  const [cJenjang, setCJenjang] = React.useState<SchoolJenjang>("SMA");
  const [cNpsn, setCNpsn] = React.useState<string>("");
  const [cLokasi, setCLokasi] = React.useState<string>("");
  const [cPlanTier, setCPlanTier] = React.useState<SchoolPlanTier>("FREE");
  const [cSeatLimit, setCSeatLimit] = React.useState<number>(100);
  const [cPricePerStudent, setCPricePerStudent] = React.useState<number>(15000);
  const [cIncentivePerStudent, setCIncentivePerStudent] = React.useState<number>(3000);
  const [isCreatingSchool, setIsCreatingSchool] = React.useState<boolean>(false);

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

  // Audit Log state
  const [logActionFilter, setLogActionFilter] = React.useState<string>("ALL");
  const [selectedLog, setSelectedLog] = React.useState<SuperAdminAuditLogItem | null>(null);
  const [inspectingSchool, setInspectingSchool] = React.useState<SuperAdminSchoolItem | null>(null);

  // Escape key dismissal for all modals
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setEditingTeacher(null);
      setCreateSchoolOpen(false);
      setEditingSchoolMeta(null);
      setLicensingSchool(null);
      setMergeModalOpen(false);
      setSelectedLog(null);
      setInspectingSchool(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  if (!schemaReady) {
    return (
      <div className="max-w-3xl mx-auto py-8">
        <div className="rounded-3xl border border-amber-200 bg-amber-50 dark:bg-amber-950/40 dark:border-amber-800 p-6 flex items-start gap-3">
          <ShieldAlert className="size-6 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1.5 text-sm text-amber-950 dark:text-amber-100">
            <h1 className="text-lg font-bold">Pengaturan Database Super Admin Belum Aktif</h1>
            <p>
              Jalankan file migrasi{" "}
              <code className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900">
                supabase/migrations/0012_super_admin_saas.sql
              </code>{" "}
              dan{" "}
              <code className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900">
                0013_super_admin_analytics_and_controls.sql
              </code>{" "}
              di SQL Editor Supabase, lalu daftarkan akun pemilik platform.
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
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              Akses Khusus Pemilik Platform
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Halaman <strong>Dashboard Super Admin</strong> hanya dapat dibuka oleh akun pemilik yang terdaftar di{" "}
              <code className="text-[13px]">public.platform_admins</code>.
            </p>
          </div>
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 space-y-2 text-[13px]">
            <p className="font-semibold text-slate-700 dark:text-slate-300">
              Jika Anda adalah pemilik platform, jalankan perintah ini sekali di SQL Editor Supabase:
            </p>
            <pre className="text-[13px] text-slate-800 dark:text-slate-200 overflow-x-auto whitespace-pre-wrap break-all">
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
  const attendanceMetrics = computePlatformAttendanceSummary(sanitizedOverview.attendance_summary);
  const attentionSchools = getSchoolsNeedingAttention(sanitizedOverview.schools);
  const guardians = sanitizedOverview.guardians ?? [];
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

  const filteredGuardians = guardians.filter((g) => {
    const q = guardianSearch.trim().toLowerCase();
    if (!q) return true;
    return `${g.nama_lengkap} ${g.email} ${g.school_nama ?? ""}`.toLowerCase().includes(q);
  });

  const filteredSchools = sanitizedOverview.schools.filter((school) => {
    const q = schoolSearch.trim().toLowerCase();
    if (!q) return true;
    const hay = `${school.nama} ${school.jenjang} ${school.npsn ?? ""} ${school.lokasi ?? ""}`.toLowerCase();
    return hay.includes(q);
  });

  const mergeEligibleSources = sanitizedOverview.schools.filter(
    (s) => canDeleteOrMergeSchool(s).allowed
  );

  const filteredLogs = sanitizedOverview.audit_logs.filter((log) => {
    if (logActionFilter === "ALL") return true;
    return log.action === logActionFilter;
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
    setTPlanTier(currentTier === "FREE_LIMITED" ? "FREE_LIMITED" : "GURU_PRO");
    setTStatus(teacher.subscription?.status ?? "ACTIVE");
    setTPrice(teacher.subscription?.monthly_price || GURU_PRO_MONTHLY_PRICE);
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

  const handleCreateSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreatingSchool(true);
    const res = await superAdminCreateSchoolAction({
      nama: cNama,
      jenjang: cJenjang,
      npsn: cNpsn,
      lokasi: cLokasi,
      planTier: cPlanTier,
      seatLimit: Number(cSeatLimit) || 100,
      pricePerStudent: cPlanTier === "FREE" ? 0 : Number(cPricePerStudent) || 0,
      teacherIncentivePerStudent: cPlanTier === "FREE" ? 0 : Number(cIncentivePerStudent) || 0,
      durationDays: 365,
    });
    setIsCreatingSchool(false);
    if (!res.ok) {
      toast.error("Gagal mendaftarkan sekolah", res.error ?? undefined);
      return;
    }
    toast.success("Sekolah baru terdaftar", cNama);
    setCNama("");
    setCNpsn("");
    setCLokasi("");
    setCPlanTier("FREE");
    setCreateSchoolOpen(false);
    router.refresh();
  };

  const handleToggleSchoolStatus = async (school: SuperAdminSchoolItem) => {
    const currentStatus = school.subscription?.status ?? "ACTIVE";
    const nextStatus = currentStatus === "SUSPENDED" ? "ACTIVE" : "SUSPENDED";
    setBusySchoolId(school.id);
    const res = await superAdminToggleSchoolStatusAction({
      schoolId: school.id,
      nextStatus,
      currentPlanTier: school.subscription?.plan_tier ?? "FREE",
      currentPricePerStudent: school.subscription?.price_per_student ?? 0,
      currentIncentivePerStudent: school.subscription?.teacher_incentive_per_student ?? 0,
      currentSeatLimit: school.subscription?.seat_limit ?? null,
    });
    setBusySchoolId(null);
    if (!res.ok) {
      toast.error("Gagal mengubah status sekolah", res.error ?? undefined);
      return;
    }
    toast.success(
      nextStatus === "SUSPENDED" ? "Sekolah ditangguhkan" : "Sekolah diaktifkan kembali",
      school.nama
    );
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
    <div className="space-y-5 pb-12 max-w-7xl mx-auto w-full">
      {/* ===================== MODE 1: DASHBOARD UTAMA (GAYA 8/4 V4) ===================== */}
      {mode === "DASHBOARD" && (
        <OverviewDashboardSection
          currentUserName={currentUserName ?? "Super Admin"}
          metrics={metrics}
          schools={sanitizedOverview.schools}
          attentionSchools={attentionSchools}
          auditLogs={sanitizedOverview.audit_logs}
          userTrafficDays={sanitizedOverview.user_traffic_days}
          activeUsersToday={sanitizedOverview.counts.active_users_today ?? 0}
          activeUsers30d={sanitizedOverview.counts.active_users_30d ?? 0}
          totalSessionsCount={sanitizedOverview.counts.total_sessions ?? metrics.sessionsToday}
          totalCbtExamsCount={sanitizedOverview.counts.total_cbt_exams ?? metrics.activeCbtExams}
          attendanceMetrics={attendanceMetrics}
          busyTeacherId={busyTeacherId}
          busySchoolId={busySchoolId}
          actionLabels={ACTION_LABELS}
          formatTimestamp={formatJakartaTimestamp}
          onExtendTrial={handleQuickExtendTrial}
          onActivateTeacherPro={(teacher) =>
            handleQuickTeacherPlan(teacher, "GURU_PRO", GURU_PRO_MONTHLY_PRICE)
          }
          onToggleSchoolStatus={handleToggleSchoolStatus}
          onOpenSchoolLicense={handleOpenSchoolLicense}
          onEditSchoolMeta={handleOpenEditSchoolMeta}
          onInspectSchool={(school) => setInspectingSchool(school)}
          onOpenCreateSchool={() => setCreateSchoolOpen(true)}
          onSelectLog={(log) => setSelectedLog(log)}
        />
      )}

      {/* ===================== MODE 2: GURU & WALI MURID ===================== */}
      {mode === "PENGGUNA" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                Guru & Wali Murid
              </h1>
              <p className="text-[13px] sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                Kelola masa uji coba, aktivasi paket guru, dan daftar akun wali murid.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={handleExportTeachersCsv}
              className="rounded-xl min-h-[42px] text-[13px] font-semibold shrink-0 self-start sm:self-auto"
            >
              <Download className="size-4 mr-1.5" /> Unduh Data Guru (.CSV)
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setUserRoleTab("TEACHER")}
              className={`min-h-[40px] px-4 rounded-xl text-[13px] font-semibold border transition-colors ${
                userRoleTab === "TEACHER"
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800"
              }`}
            >
              Guru & Pengajar (<span className="num">{sanitizedOverview.teachers.length}</span>)
            </button>
            <button
              type="button"
              onClick={() => setUserRoleTab("GUARDIAN")}
              className={`min-h-[40px] px-4 rounded-xl text-[13px] font-semibold border transition-colors ${
                userRoleTab === "GUARDIAN"
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800"
              }`}
            >
              Wali Murid (<span className="num">{guardians.length}</span>)
            </button>
          </div>

          {userRoleTab === "TEACHER" ? (
            <>
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3.5 flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="size-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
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
                  <option value="TRIAL_ACTIVE">Uji Coba Aktif</option>
                  <option value="TRIAL_EXPIRED">Uji Coba Habis</option>
                  <option value="GURU_PRO">Guru Pro (20rb)</option>
                  <option value="SCHOOL_SPONSORED">Paket Sekolah</option>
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
                          {teacher.is_school_owner && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 text-[13px] font-semibold tracking-[0.04em]">
                              Pendaftar Awal
                            </span>
                          )}
                          <span
                            className={`text-[13px] font-semibold tracking-[0.04em] px-2.5 py-0.5 rounded-full border ${effective.badgeClass}`}
                          >
                            {effective.label}
                          </span>
                          {effective.monthlyPrice > 0 && (
                            <span className="num text-[13px] font-bold text-emerald-700 dark:text-emerald-300">
                              {formatRupiah(effective.monthlyPrice)}/bln
                            </span>
                          )}
                        </div>
                        <p className="text-[13px] text-slate-600 dark:text-slate-400 break-all sm:truncate">
                          {teacher.email} • {teacher.school_nama ?? "Guru Mandiri"} •{" "}
                          <span>
                            <span className="num">{teacher.class_count}</span> kelas / <span className="num">{teacher.student_count}</span> siswa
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
                          className="rounded-xl text-[13px] min-h-[38px]"
                        >
                          +30 Hr Uji Coba
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={isBusy}
                          onClick={() =>
                            handleQuickTeacherPlan(teacher, "GURU_PRO", GURU_PRO_MONTHLY_PRICE)
                          }
                          className="rounded-xl text-[13px] min-h-[38px] text-emerald-700 border-emerald-200 font-semibold"
                        >
                          Aktifkan Pro (20rb)
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => handleOpenTeacherModal(teacher)}
                          className="rounded-xl text-[13px] min-h-[38px] bg-slate-900 hover:bg-black text-white dark:bg-slate-800"
                        >
                          Atur Detail
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3.5">
                <div className="relative">
                  <Search className="size-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    value={guardianSearch}
                    onChange={(e) => setGuardianSearch(e.target.value)}
                    placeholder="Cari nama wali murid, email, atau sekolah..."
                    className="pl-9 h-10 rounded-xl"
                  />
                </div>
              </div>
              {filteredGuardians.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-600 dark:text-slate-400">
                  Belum ada akun Wali Murid yang terdaftar.
                </div>
              ) : (
                filteredGuardians.map((g) => (
                  <div
                    key={g.id}
                    className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <span className="font-semibold text-sm text-slate-900 dark:text-white block">
                        {g.nama_lengkap}
                      </span>
                      <span className="text-[13px] text-slate-600 dark:text-slate-400 break-all block">{g.email}</span>
                    </div>
                    <span className="text-[13px] font-semibold tracking-[0.04em] text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 px-3 py-1 rounded-full self-start sm:self-center">
                      {g.school_nama ? `${g.school_nama} (${g.school_jenjang ?? "-"})` : "Belum terhubung sekolah"}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* ===================== MODE 3: SEKOLAH & PAKET ===================== */}
      {mode === "SEKOLAH" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                Sekolah & Paket
              </h1>
              <p className="text-[13px] sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                Daftarkan sekolah baru, tinjau daftar guru di dalamnya, atau atur paket berlangganan sekolah.
              </p>
            </div>
          </div>
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3.5 flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="size-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={schoolSearch}
                onChange={(e) => setSchoolSearch(e.target.value)}
                placeholder="Cari nama sekolah, NPSN, atau lokasi..."
                className="pl-9 h-10 rounded-xl"
              />
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <Button
                type="button"
                onClick={() => setCreateSchoolOpen(true)}
                className="rounded-xl min-h-[40px] text-[13px] font-semibold bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Plus className="size-4 mr-1.5" /> Tambah Sekolah
              </Button>
              {sanitizedOverview.schools.length >= 2 && mergeEligibleSources.length >= 1 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const defaultSource = mergeEligibleSources[0]?.id ?? "";
                    const defaultTarget =
                      sanitizedOverview.schools.find((s) => s.id !== defaultSource)?.id ?? "";
                    setMergeSourceId(defaultSource);
                    setMergeTargetId(defaultTarget);
                    setMergeModalOpen(true);
                  }}
                  className="rounded-xl min-h-[40px] text-[13px] font-semibold"
                >
                  <GitMerge className="size-4 mr-1.5" /> Gabungkan Sekolah Duplikat
                </Button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredSchools.map((school) => {
              const sub = school.subscription;
              const isSuspended = sub?.status === "SUSPENDED";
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
                          <span className="text-[13px] font-semibold tracking-[0.04em] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            {school.jenjang}
                          </span>
                          <span
                            className={`text-[13px] font-semibold tracking-[0.04em] px-2.5 py-0.5 rounded-full border ${
                              isSuspended
                                ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800"
                                : isLicensed
                                  ? "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800"
                                  : "bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700"
                            }`}
                          >
                            {resolveSchoolPlanLabel(sub)}
                          </span>
                        </div>
                        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                          {school.nama}
                        </h3>
                        <p className="text-[13px] text-slate-600 dark:text-slate-400">
                          NPSN: <span className="num">{school.npsn || "—"}</span> • Lokasi: {school.lokasi || "—"}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center rounded-2xl bg-slate-50 dark:bg-slate-950 p-3 border border-slate-200/70 dark:border-slate-800">
                      <div>
                        <span className="text-[13px] text-slate-600 dark:text-slate-400 block">Guru</span>
                        <span className="num text-base font-bold">{school.teacher_count}</span>
                      </div>
                      <div>
                        <span className="text-[13px] text-slate-600 dark:text-slate-400 block">Kelas</span>
                        <span className="num text-base font-bold">{school.class_count}</span>
                      </div>
                      <div>
                        <span className="text-[13px] text-slate-600 dark:text-slate-400 block">Siswa</span>
                        <span className="num text-base font-bold">{school.student_count}</span>
                      </div>
                    </div>

                    {isLicensed && billing && (
                      <div className="rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-900 p-3 text-[13px] space-y-1">
                        <div className="flex justify-between">
                          <span className="text-slate-600 dark:text-slate-300">
                            Tagihan ({seats} siswa × {formatRupiah(sub!.price_per_student)}):
                          </span>
                          <strong className="num text-indigo-700 dark:text-indigo-300">
                            {formatRupiah(billing.grossMonthly)}/bln
                          </strong>
                        </div>
                        {billing.teacherIncentivePool > 0 && (
                          <div className="flex justify-between">
                            <span className="text-slate-600 dark:text-slate-300">
                              Dana Insentif Guru ({formatRupiah(sub!.teacher_incentive_per_student)}/siswa):
                            </span>
                            <strong className="num text-emerald-700 dark:text-emerald-300">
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
                      onClick={() => setInspectingSchool(school)}
                      className="rounded-xl min-h-[40px] text-[13px]"
                    >
                      <Eye className="size-3.5 mr-1.5" /> Tinjau Isi
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenEditSchoolMeta(school)}
                      className="rounded-xl min-h-[40px] text-[13px]"
                    >
                      <Pencil className="size-3.5 mr-1.5" /> Edit Profil
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => handleOpenSchoolLicense(school)}
                      className="rounded-xl min-h-[40px] text-[13px] bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      <GraduationCap className="size-3.5 mr-1.5" /> Atur Paket
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busySchoolId === school.id}
                      onClick={() => handleToggleSchoolStatus(school)}
                      className={`rounded-xl min-h-[40px] text-[13px] ${
                        isSuspended
                          ? "text-emerald-700 border-emerald-200"
                          : "text-rose-700 border-rose-200"
                      }`}
                    >
                      {isSuspended ? (
                        <>
                          <CheckCircle2 className="size-3.5 mr-1" /> Aktifkan
                        </>
                      ) : (
                        <>
                          <Ban className="size-3.5 mr-1" /> Tangguhkan
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ===================== MODE 4: CATATAN AKTIVITAS ===================== */}
      {mode === "LOG" && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <History className="size-5 text-blue-600" />
              <h1 className="text-lg font-bold text-slate-900 dark:text-white">
                Catatan Aktivitas Super Admin
              </h1>
            </div>

            <select
              value={logActionFilter}
              onChange={(e) => setLogActionFilter(e.target.value)}
              className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-[13px] font-semibold"
            >
              <option value="ALL">Semua Jenis Aksi</option>
              <option value="CREATE_SCHOOL">Daftarkan Sekolah</option>
              <option value="UPDATE_SCHOOL_LICENSE">Lisensi Sekolah</option>
              <option value="UPDATE_TEACHER_PLAN">Paket Guru</option>
              <option value="EXTEND_TRIAL">Perpanjang Trial</option>
              <option value="TOGGLE_SCHOOL_STATUS">Status Sekolah</option>
              <option value="MERGE_SCHOOL">Gabung Sekolah</option>
            </select>
          </div>

          {filteredLogs.length === 0 ? (
            <p className="text-sm text-slate-600 dark:text-slate-400 py-4">
              Belum ada aktivitas perubahan paket atau data sekolah yang tercatat.
            </p>
          ) : (
            <div className="space-y-2.5">
              {filteredLogs.map((log) => (
                <button
                  key={log.id}
                  type="button"
                  onClick={() => setSelectedLog(log)}
                  className="w-full text-left rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[13px] font-semibold text-slate-900 dark:text-white">
                        {ACTION_LABELS[log.action] ?? log.action}
                      </span>
                      <span className="text-[13px] font-medium px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {log.target_type === "SCHOOL" ? "Sekolah" : "Guru"}
                      </span>
                    </div>
                    <p className="text-[13px] text-slate-600 dark:text-slate-400">
                      {formatAuditLogSummary(log)}
                    </p>
                  </div>
                  <span className="num text-[13px] text-slate-600 dark:text-slate-400 shrink-0">
                    {formatJakartaTimestamp(log.created_at)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal Detail Audit Log */}
      {selectedLog && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedLog(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-md w-full rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-900 dark:text-white">
                Detail Aktivitas Audit
              </h3>
              <Button type="button" variant="ghost" size="sm" onClick={() => setSelectedLog(null)}>
                <X className="size-4" />
              </Button>
            </div>
            <div className="space-y-2 text-[13px]">
              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-400">Aksi</span>
                <strong className="text-slate-900 dark:text-white font-semibold">
                  {ACTION_LABELS[selectedLog.action] ?? selectedLog.action}
                </strong>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-400">Bagian</span>
                <strong className="text-slate-900 dark:text-white font-semibold">
                  {selectedLog.target_type === "SCHOOL" ? "Sekolah" : "Guru"}
                </strong>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-400">Waktu</span>
                <strong className="num text-slate-900 dark:text-white">
                  {formatJakartaTimestamp(selectedLog.created_at)}
                </strong>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-950 p-3 border border-slate-200/70 dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-400 block mb-1">Ringkasan:</span>
                <p className="text-slate-900 dark:text-slate-100 font-medium">
                  {formatAuditLogSummary(selectedLog)}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Tambah Sekolah Mitra Baru */}
      {createSchoolOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setCreateSchoolOpen(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreateSchool}
            className="max-w-lg w-full rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-900 dark:text-white">
                Daftarkan Sekolah Mitra Baru
              </h3>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setCreateSchoolOpen(false)}
              >
                <X className="size-4" />
              </Button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Nama Sekolah *
                </label>
                <Input
                  value={cNama}
                  onChange={(e) => setCNama(e.target.value)}
                  placeholder="Contoh: SMK Negeri 1 Bekasi"
                  className="h-10 rounded-xl"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Jenjang
                  </label>
                  <select
                    value={cJenjang}
                    onChange={(e) => setCJenjang(e.target.value as SchoolJenjang)}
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
                  <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    NPSN (Opsional)
                  </label>
                  <Input
                    value={cNpsn}
                    onChange={(e) => setCNpsn(e.target.value)}
                    placeholder="8 digit NPSN"
                    className="h-10 rounded-xl num"
                  />
                </div>
              </div>
              <div>
                <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Kota / Lokasi (Opsional)
                </label>
                <Input
                  value={cLokasi}
                  onChange={(e) => setCLokasi(e.target.value)}
                  placeholder="Contoh: Bekasi, Jawa Barat"
                  className="h-10 rounded-xl"
                />
              </div>
              <div>
                <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Paket Lisensi Awal
                </label>
                <select
                  value={cPlanTier}
                  onChange={(e) => {
                    const next = e.target.value as SchoolPlanTier;
                    setCPlanTier(next);
                    const preset = SCHOOL_PLAN_PRESETS.find((p) => p.tier === next);
                    if (preset) {
                      setCPricePerStudent(preset.defaultPricePerStudent);
                      setCIncentivePerStudent(preset.defaultIncentivePerStudent);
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
              {cPlanTier !== "FREE" && (
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Kuota Siswa
                    </label>
                    <Input
                      type="number"
                      min={1}
                      value={cSeatLimit}
                      onChange={(e) => setCSeatLimit(Number(e.target.value))}
                      className="h-10 rounded-xl num"
                    />
                  </div>
                  <div>
                    <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Tarif / Siswa
                    </label>
                    <Input
                      type="number"
                      min={0}
                      value={cPricePerStudent}
                      onChange={(e) => setCPricePerStudent(Number(e.target.value))}
                      className="h-10 rounded-xl num"
                    />
                  </div>
                  <div>
                    <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Insentif Guru
                    </label>
                    <Input
                      type="number"
                      min={0}
                      value={cIncentivePerStudent}
                      onChange={(e) => setCIncentivePerStudent(Number(e.target.value))}
                      className="h-10 rounded-xl num"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateSchoolOpen(false)}
                className="rounded-xl"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={isCreatingSchool}
                className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white"
              >
                {isCreatingSchool ? "Mendaftarkan..." : "Daftarkan Sekolah"}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Atur Paket Guru */}
      {editingTeacher && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingTeacher(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveTeacherModal}
            className="max-w-md w-full rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  Atur Paket Guru
                </h3>
                <p className="text-[13px] text-slate-600 dark:text-slate-400">{editingTeacher.nama_lengkap}</p>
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
                <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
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
                  <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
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
                  <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Durasi (Hari)
                  </label>
                  <Input
                    type="number"
                    min={1}
                    max={730}
                    value={tDurationDays}
                    onChange={(e) => setTDurationDays(Number(e.target.value))}
                    className="h-10 rounded-xl num"
                  />
                </div>
              </div>

              <div>
                <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Harga Bulanan (Rp)
                </label>
                <Input
                  type="number"
                  min={0}
                  value={tPrice}
                  onChange={(e) => setTPrice(Number(e.target.value))}
                  className="h-10 rounded-xl num"
                />
              </div>

              <div>
                <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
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
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingSchoolMeta(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveSchoolMeta}
            className="max-w-md w-full rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-900 dark:text-white">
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
                <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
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
                  <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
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
                  <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    NPSN (Opsional)
                  </label>
                  <Input
                    value={sNpsn}
                    onChange={(e) => setSNpsn(e.target.value)}
                    className="h-10 rounded-xl num"
                  />
                </div>
              </div>
              <div>
                <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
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
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLicensingSchool(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveSchoolLicense}
            className="max-w-lg w-full rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  Atur Lisensi Sekolah
                </h3>
                <p className="text-[13px] text-slate-600 dark:text-slate-400">{licensingSchool.nama}</p>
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
                <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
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
                  <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Batas Jumlah Siswa
                  </label>
                  <Input
                    type="number"
                    min={1}
                    value={sSeatLimit}
                    onChange={(e) => setSSeatLimit(Number(e.target.value))}
                    className="h-10 rounded-xl num"
                  />
                </div>
                <div>
                  <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Masa Aktif (Hari)
                  </label>
                  <Input
                    type="number"
                    min={1}
                    max={1095}
                    value={sDurationDays}
                    onChange={(e) => setSDurationDays(Number(e.target.value))}
                    className="h-10 rounded-xl num"
                  />
                </div>
              </div>

              {sPlanTier !== "FREE" && (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Biaya per Siswa / Bln (Rp)
                    </label>
                    <Input
                      type="number"
                      min={0}
                      value={sPricePerStudent}
                      onChange={(e) => setSPricePerStudent(Number(e.target.value))}
                      className="h-10 rounded-xl num"
                    />
                  </div>
                  <div>
                    <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Insentif Guru / Siswa (Rp)
                    </label>
                    <Input
                      type="number"
                      min={0}
                      value={sIncentivePerStudent}
                      onChange={(e) => setSIncentivePerStudent(Number(e.target.value))}
                      className="h-10 rounded-xl num"
                    />
                  </div>
                </div>
              )}

              <div className="rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3.5 text-[13px] space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">Total Tagihan Sekolah / Bln:</span>
                  <strong className="num text-slate-900 dark:text-white">
                    {formatRupiah(previewBilling.grossMonthly)}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">Alokasi Insentif Soal & Koreksi Guru:</span>
                  <strong className="num text-emerald-600">
                    {formatRupiah(previewBilling.teacherIncentivePool)}
                  </strong>
                </div>
                <div className="flex justify-between border-t border-slate-200 dark:border-slate-800 pt-1">
                  <span className="text-slate-600 dark:text-slate-400">Pendapatan Bersih Platform:</span>
                  <strong className="num text-blue-600">
                    {formatRupiah(previewBilling.netPlatformRevenue)}
                  </strong>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Status Paket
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
                  <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Catatan / Nomor Referensi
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
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setMergeModalOpen(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleMergeSchools}
            className="max-w-md w-full rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <School className="size-5 text-blue-600" />
                <h3 className="font-semibold text-slate-900 dark:text-white">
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
            <p className="text-[13px] text-slate-600 dark:text-slate-400">
              Hanya sekolah berstatus Gratis/Non-Lisensi yang dapat dipilih sebagai{" "}
              <strong>Sekolah Asal</strong> untuk menjaga keamanan tenant berbayar aktif.
            </p>

            <div className="space-y-3">
              <div>
                <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Sekolah Asal (Duplikat, akan dihapus)
                </label>
                <select
                  value={mergeSourceId}
                  onChange={(e) => setMergeSourceId(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  {mergeEligibleSources.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nama} ({s.jenjang}) — {s.teacher_count} guru
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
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

      {/* Panel Tinjau Isi Sekolah */}
      <SchoolInspectDrawer
        school={inspectingSchool}
        teachers={sanitizedOverview.teachers}
        busySchoolId={busySchoolId}
        onClose={() => setInspectingSchool(null)}
        onEditMeta={handleOpenEditSchoolMeta}
        onEditLicense={handleOpenSchoolLicense}
        onToggleStatus={handleToggleSchoolStatus}
        onEditTeacher={handleOpenTeacherModal}
      />
    </div>
  );
}
