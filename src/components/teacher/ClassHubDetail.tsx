"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  FileSpreadsheet,
  KeyRound,
  Loader2,
  Lock,
  Pencil,
  RefreshCw,
  Save,
  School,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Unlock,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useWorkspaceToast } from "@/components/ui/workspace-toast";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  bulkGenerateStudentAccountsAction,
  bulkInsertStudentsAction,
  revalidateWorkspaceRoutes,
  setStudentPasswordAction,
  toggleStudentAccountAction,
} from "@/app/actions/workspace";
import {
  buildBulkCredentialsShareText,
  generateTemporaryStudentPassword,
  validateStudentPasswordInput,
  type StudentAccountStatus,
} from "@/lib/student/portal";
import {
  buildStudentUpdatePayload,
  countStudentGenderRatio,
  formatStudentGenderLabel,
  generateClassJoinCode,
  parseBulkStudentsInput,
  validateClassInput,
  validateStudentInput,
  type ClassSummaryRow,
  type StudentSummaryRow,
} from "@/lib/teacher/classes";
import {
  HARI_LABELS,
  formatJamKeLabel,
  type TeachingScheduleRow,
} from "@/lib/teacher/schedules";
import {
  buildClassAttendanceBreakdown,
  getStudentsNeedingAttention,
  type AttendanceRecordRow,
  type TeachingSessionRow,
} from "@/lib/teacher/attendance";
import {
  computeStudentFinalGrade,
  type AssessmentRow,
  type GradeEntryRow,
} from "@/lib/teacher/grades";
import { AttendanceWorkspace } from "./AttendanceWorkspace";
import { JpDurationInputs } from "./JpDurationInputs";

export type ClassHubTab = "RINGKASAN" | "SISWA" | "PRESENSI" | "PENGATURAN";

export interface ClassHubDetailProps {
  teacherId: string;
  teacherName?: string;
  classItem: ClassSummaryRow;
  initialStudents: StudentSummaryRow[];
  classSchedules: TeachingScheduleRow[];
  initialSessions: TeachingSessionRow[];
  initialRecords: AttendanceRecordRow[];
  materialsCount?: number;
  activeAssignmentsCount?: number;
  classAssessments?: AssessmentRow[];
  classGradeEntries?: GradeEntryRow[];
  classAverageScore?: number | null;
  initialTab?: ClassHubTab;
  initialStudentAccounts?: StudentAccountStatus[];
  studentPortalSchemaReady?: boolean;
  todayDateStr: string;
}

function getInitials(name?: string | null): string {
  const parts = (name || "S").trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] || ""}${parts[1][0] || ""}`.toUpperCase();
  }
  return (parts[0] || "S").slice(0, 2).toUpperCase();
}

export function ClassHubDetail({
  teacherId,
  teacherName,
  classItem: initialClassItem,
  initialStudents,
  classSchedules,
  initialSessions,
  initialRecords,
  materialsCount = 0,
  activeAssignmentsCount = 0,
  classAssessments = [],
  classGradeEntries = [],
  classAverageScore = null,
  initialTab = "RINGKASAN",
  initialStudentAccounts = [],
  studentPortalSchemaReady = true,
  todayDateStr,
}: ClassHubDetailProps) {
  const router = useRouter();
  const toast = useWorkspaceToast();

  const [classItem, setClassItem] = React.useState<ClassSummaryRow>(initialClassItem);
  const [activeTab, setActiveTab] = React.useState<ClassHubTab>(initialTab);
  const [students, setStudents] = React.useState<StudentSummaryRow[]>(initialStudents);

  // Quick student add state
  const [studentName, setStudentName] = React.useState("");
  const [studentNisn, setStudentNisn] = React.useState("");
  const [studentGender, setStudentGender] = React.useState<"L" | "P">("L");
  const [isAddingStudent, setIsAddingStudent] = React.useState(false);

  // Edit existing student modal state
  const [editingStudent, setEditingStudent] = React.useState<StudentSummaryRow | null>(null);
  const [editStudentName, setEditStudentName] = React.useState("");
  const [editStudentNisn, setEditStudentNisn] = React.useState("");
  const [editStudentGender, setEditStudentGender] = React.useState<"L" | "P" | null>(null);
  const [isSavingStudentEdit, setIsSavingStudentEdit] = React.useState(false);

  // Student portal accounts & password reset state
  const [studentAccounts, setStudentAccounts] = React.useState<Record<string, StudentAccountStatus>>(
    () => {
      const map: Record<string, StudentAccountStatus> = {};
      for (const acc of initialStudentAccounts) {
        map[acc.student_id] = acc;
      }
      return map;
    }
  );
  const [accountModalStudent, setAccountModalStudent] = React.useState<StudentSummaryRow | null>(null);
  const [accountPasswordInput, setAccountPasswordInput] = React.useState("");
  const [isSavingAccount, setIsSavingAccount] = React.useState(false);
  const [isTogglingAccount, setIsTogglingAccount] = React.useState(false);
  const [latestResetCredential, setLatestResetCredential] = React.useState<{
    kodeSiswa: string;
    password: string;
  } | null>(null);
  const [isBulkGeneratingAccounts, setIsBulkGeneratingAccounts] = React.useState(false);
  const [bulkCreatedAccounts, setBulkCreatedAccounts] = React.useState<
    Array<{
      studentId: string;
      namaLengkap: string;
      nisn: string | null;
      kodeSiswa: string;
      temporaryPassword: string;
    }>
  >([]);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setEditingStudent(null);
        setAccountModalStudent(null);
      }
    };
    if (editingStudent || accountModalStudent) {
      window.addEventListener("keydown", onKeyDown);
    }
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editingStudent, accountModalStudent]);

  // Bulk student import state
  const [isBulkOpen, setIsBulkOpen] = React.useState(false);
  const [bulkRawText, setBulkRawText] = React.useState("");
  const [isImportingBulk, setIsImportingBulk] = React.useState(false);

  const bulkParsed = React.useMemo(
    () => parseBulkStudentsInput(bulkRawText, students),
    [bulkRawText, students]
  );

  // Filters for Ringkasan right roster & Siswa tab table
  const [rosterSearch, setRosterSearch] = React.useState("");
  const [rosterGenderFilter, setRosterGenderFilter] = React.useState<"ALL" | "L" | "P" | "ABSEN">(
    "ALL"
  );

  // Tab Pengaturan states (Join Code + Class Config)
  const [joinCode, setJoinCode] = React.useState<string>(
    initialClassItem.join_code || ""
  );
  const [isUpdatingCode, setIsUpdatingCode] = React.useState(false);

  const [editNamaKelas, setEditNamaKelas] = React.useState(initialClassItem.nama_kelas);
  const [editMapel, setEditMapel] = React.useState(initialClassItem.mata_pelajaran);
  const [editTingkat, setEditTingkat] = React.useState(initialClassItem.tingkat || "");
  const [editTahunAjaran, setEditTahunAjaran] = React.useState(
    initialClassItem.tahun_ajaran || "2026/2027"
  );
  const [editJp, setEditJp] = React.useState<number>(initialClassItem.jp_per_minggu ?? 2);
  const [editMenit, setEditMenit] = React.useState<number>(
    initialClassItem.menit_per_jp ?? 45
  );
  const [isSavingSettings, setIsSavingSettings] = React.useState(false);
  const [confirmDeleteClass, setConfirmDeleteClass] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const breakdown = React.useMemo(
    () => buildClassAttendanceBreakdown(students, initialRecords),
    [students, initialRecords]
  );

  const genderRatio = React.useMemo(
    () => countStudentGenderRatio(students),
    [students]
  );

  const attentionStudents = React.useMemo(
    () => getStudentsNeedingAttention(students, breakdown.perStudent, 3),
    [students, breakdown.perStudent]
  );

  const totalAttendanceBreakdown = React.useMemo(() => {
    let hadir = 0;
    let terlambat = 0;
    let sakit = 0;
    let izin = 0;
    let alpa = 0;
    for (const st of students) {
      const s = breakdown.perStudent.get(st.id);
      if (!s) continue;
      hadir += s.hadir;
      terlambat += s.terlambat;
      sakit += s.sakit;
      izin += s.izin;
      alpa += s.alpa;
    }
    return { hadir, terlambat, sakit, izin, alpa };
  }, [students, breakdown.perStudent]);

  const studentsWithAbsenceCount = React.useMemo(
    () =>
      students.filter((st) => {
        const s = breakdown.perStudent.get(st.id);
        return s ? s.sakit + s.izin + s.alpa > 0 : false;
      }).length,
    [students, breakdown.perStudent]
  );

  const filteredStudents = React.useMemo(() => {
    const q = rosterSearch.trim().toLowerCase();
    return students.filter((st) => {
      if (rosterGenderFilter === "L" && st.jenis_kelamin !== "L") return false;
      if (rosterGenderFilter === "P" && st.jenis_kelamin !== "P") return false;
      if (rosterGenderFilter === "ABSEN") {
        const stat = breakdown.perStudent.get(st.id);
        if (!stat || stat.sakit + stat.izin + stat.alpa === 0) return false;
      }
      if (q) {
        const hay = `${st.nama_lengkap || ""} ${st.nisn || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [students, rosterSearch, rosterGenderFilter, breakdown.perStudent]);

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const check = validateStudentInput({
      namaLengkap: studentName,
      nisn: studentNisn,
      jenisKelamin: studentGender,
    });
    if (!check.valid) {
      setErrorMessage(check.error);
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setIsAddingStudent(true);
    try {
      const { data, error } = await supabase
        .from("students")
        .insert({
          class_id: classItem.id,
          teacher_id: teacherId,
          nama_lengkap: studentName.trim(),
          nisn: studentNisn.trim() || null,
          jenis_kelamin: studentGender,
        })
        .select("id, class_id, nama_lengkap, nisn, jenis_kelamin, created_at")
        .single();

      if (error || !data) {
        const msg = error?.message || "Gagal menambahkan siswa.";
        setErrorMessage(msg);
        toast.error("Gagal menambahkan siswa", msg);
        return;
      }

      const added = data as StudentSummaryRow;
      setStudents((prev) => [...prev, added]);
      setStudentName("");
      setStudentNisn("");
      toast.success(
        `Siswa "${added.nama_lengkap}" ditambahkan`,
        `Masuk ke kelas ${classItem.nama_kelas}.`
      );
      await revalidateWorkspaceRoutes();
      router.refresh();
    } finally {
      setIsAddingStudent(false);
    }
  };

  const handleBulkImportStudents = async () => {
    setErrorMessage(null);
    if (bulkParsed.validRows.length === 0) {
      toast.error(
        "Belum ada data siswa valid",
        "Tempel minimal 1 nama siswa yang belum terdaftar di kelas ini."
      );
      return;
    }

    setIsImportingBulk(true);
    try {
      const res = await bulkInsertStudentsAction({
        classId: classItem.id,
        students: bulkParsed.validRows,
      });

      if (!res.ok || !res.inserted) {
        const msg = res.error || "Gagal mengimpor daftar siswa.";
        setErrorMessage(msg);
        toast.error("Gagal impor siswa", msg);
        return;
      }

      setStudents((prev) => [...prev, ...res.inserted!]);
      setBulkRawText("");
      setIsBulkOpen(false);
      toast.success(
        `${res.inserted.length} siswa berhasil diimpor`,
        `Daftar murid kelas ${classItem.nama_kelas} sudah diperbarui.`
      );
      router.refresh();
    } finally {
      setIsImportingBulk(false);
    }
  };

  const handleOpenEditStudent = (st: StudentSummaryRow) => {
    setErrorMessage(null);
    setEditingStudent(st);
    setEditStudentName(st.nama_lengkap || "");
    setEditStudentNisn(st.nisn || "");
    setEditStudentGender(
      st.jenis_kelamin === "L" || st.jenis_kelamin === "P" ? st.jenis_kelamin : null
    );
  };

  const handleSaveStudentEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    setErrorMessage(null);

    const built = buildStudentUpdatePayload({
      namaLengkap: editStudentName,
      nisn: editStudentNisn,
      jenisKelamin: editStudentGender,
    });
    if (!built.ok || !built.payload) {
      toast.error("Data siswa belum valid", built.error || undefined);
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setIsSavingStudentEdit(true);
    try {
      const { data, error } = await supabase
        .from("students")
        .update(built.payload)
        .eq("id", editingStudent.id)
        .eq("teacher_id", teacherId)
        .select("id, class_id, nama_lengkap, nisn, jenis_kelamin, created_at")
        .single();

      if (error || !data) {
        toast.error("Gagal memperbarui data siswa", error?.message);
        return;
      }

      const updated = data as StudentSummaryRow;
      setStudents((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      setEditingStudent(null);
      toast.success("Data siswa diperbarui", updated.nama_lengkap);
      await revalidateWorkspaceRoutes();
      router.refresh();
    } finally {
      setIsSavingStudentEdit(false);
    }
  };

  const handleDeleteStudent = async (studentId: string) => {
    setErrorMessage(null);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const { error } = await supabase
      .from("students")
      .delete()
      .eq("id", studentId)
      .eq("teacher_id", teacherId);

    if (error) {
      setErrorMessage(error.message || "Gagal menghapus siswa.");
      return;
    }

    const removed = students.find((s) => s.id === studentId);
    setStudents((prev) => prev.filter((s) => s.id !== studentId));
    setStudentAccounts((prev) => {
      if (!prev[studentId]) return prev;
      const next = { ...prev };
      delete next[studentId];
      return next;
    });
    toast.info(`Siswa "${removed?.nama_lengkap || ""}" dihapus dari kelas.`);
    await revalidateWorkspaceRoutes();
    router.refresh();
  };

  const studentsWithoutAccount = React.useMemo(
    () => students.filter((st) => !studentAccounts[st.id]),
    [students, studentAccounts]
  );

  const activeAccountsCount = React.useMemo(
    () =>
      students.filter((st) => Boolean(studentAccounts[st.id]?.is_active)).length,
    [students, studentAccounts]
  );

  const handleOpenStudentAccountModal = (st: StudentSummaryRow) => {
    setAccountModalStudent(st);
    setAccountPasswordInput(generateTemporaryStudentPassword(6));
    setLatestResetCredential(null);
  };

  const handleSaveStudentPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountModalStudent) return;

    const check = validateStudentPasswordInput(accountPasswordInput);
    if (!check.valid) {
      toast.error("Kata sandi belum valid", check.error ?? undefined);
      return;
    }

    setIsSavingAccount(true);
    try {
      const res = await setStudentPasswordAction({
        studentId: accountModalStudent.id,
        newPassword: check.normalized,
      });

      if (!res.ok || !res.account) {
        toast.error("Gagal menyimpan kata sandi siswa", res.error ?? undefined);
        return;
      }

      const savedAccount = res.account;
      setStudentAccounts((prev) => ({
        ...prev,
        [savedAccount.student_id]: savedAccount,
      }));
      setLatestResetCredential({
        kodeSiswa: savedAccount.kode_siswa,
        password: check.normalized,
      });
      toast.success(
        `Kata sandi ${accountModalStudent.nama_lengkap} disimpan`,
        `Kode Siswa: ${savedAccount.kode_siswa}. Sesi lama siswa otomatis dicabut.`
      );
      router.refresh();
    } finally {
      setIsSavingAccount(false);
    }
  };

  const handleToggleStudentAccount = async (st: StudentSummaryRow, nextActive: boolean) => {
    setIsTogglingAccount(true);
    try {
      const res = await toggleStudentAccountAction({
        studentId: st.id,
        isActive: nextActive,
      });

      if (!res.ok) {
        toast.error("Gagal mengubah status akun siswa", res.error ?? undefined);
        return;
      }

      setStudentAccounts((prev) => {
        const existing = prev[st.id];
        if (!existing) return prev;
        return {
          ...prev,
          [st.id]: { ...existing, is_active: Boolean(res.isActive) },
        };
      });
      toast.success(
        res.isActive ? "Akun siswa diaktifkan" : "Akun siswa dinonaktifkan",
        `${st.nama_lengkap} ${res.isActive ? "kini dapat masuk ke portal siswa." : "sementara tidak dapat login."}`
      );
      router.refresh();
    } finally {
      setIsTogglingAccount(false);
    }
  };

  const handleBulkGenerateStudentAccounts = async () => {
    if (studentsWithoutAccount.length === 0) return;

    setIsBulkGeneratingAccounts(true);
    try {
      const res = await bulkGenerateStudentAccountsAction({
        classId: classItem.id,
        studentIds: studentsWithoutAccount.map((s) => s.id),
      });

      if (!res.ok || !res.created) {
        toast.error("Gagal membuat akun siswa massal", res.error ?? undefined);
        return;
      }

      if (res.created.length === 0) {
        toast.info("Semua siswa di kelas ini sudah memiliki akun.");
        return;
      }

      const byId = new Map(students.map((s) => [s.id, s]));
      const nextAccounts: Record<string, StudentAccountStatus> = { ...studentAccounts };
      const createdRows: typeof bulkCreatedAccounts = [];

      for (const item of res.created) {
        nextAccounts[item.account.student_id] = item.account;
        const st = byId.get(item.account.student_id);
        createdRows.push({
          studentId: item.account.student_id,
          namaLengkap: st?.nama_lengkap || "Siswa",
          nisn: st?.nisn || null,
          kodeSiswa: item.account.kode_siswa,
          temporaryPassword: item.temporaryPassword,
        });
      }

      setStudentAccounts(nextAccounts);
      setBulkCreatedAccounts(createdRows);
      toast.success(
        `${createdRows.length} akun siswa berhasil dibuat`,
        "Salin daftar kode siswa dan kata sandi sementara untuk dibagikan ke kelas."
      );
      router.refresh();
    } finally {
      setIsBulkGeneratingAccounts(false);
    }
  };

  const handleCopyBulkCredentials = async () => {
    if (bulkCreatedAccounts.length === 0) return;
    const text = buildBulkCredentialsShareText(classItem.nama_kelas, bulkCreatedAccounts);
    await navigator.clipboard.writeText(text);
    toast.success("Daftar akun siswa disalin", "Siap ditempel ke WhatsApp atau dokumen kelas.");
  };

  const handleCopySingleCredential = async (
    studentNameValue: string,
    kodeSiswa: string,
    password: string,
    nisn?: string | null
  ) => {
    const nisnLine = nisn?.trim() ? `\nNISN: ${nisn.trim()}` : "";
    const text = `Akun Portal Siswa Ruang Pintar\nNama: ${studentNameValue}\nKelas: ${classItem.nama_kelas}${nisnLine}\nKode Siswa: ${kodeSiswa}\nKata Sandi: ${password}\nMasuk di menu /masuk (pilih tab Siswa)`;
    await navigator.clipboard.writeText(text);
    toast.success("Info login siswa disalin", `Siap dikirim ke ${studentNameValue}.`);
  };

  const handleGenerateJoinCode = async () => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const nextCode = generateClassJoinCode(classItem.nama_kelas);
    setIsUpdatingCode(true);
    try {
      const { error } = await supabase
        .from("classes")
        .update({ join_code: nextCode })
        .eq("id", classItem.id)
        .eq("teacher_id", teacherId);

      if (error) {
        toast.error("Gagal memperbarui kode kelas", error.message);
        return;
      }

      setJoinCode(nextCode);
      setClassItem((prev) => ({ ...prev, join_code: nextCode }));
      toast.success("Kode gabung kelas diperbarui", `Kode baru: ${nextCode}`);
      await revalidateWorkspaceRoutes();
      router.refresh();
    } finally {
      setIsUpdatingCode(false);
    }
  };

  const handleCopyText = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} disalin`, value);
    } catch {
      toast.info(label, value);
    }
  };

  const handleSaveClassSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const check = validateClassInput({
      namaKelas: editNamaKelas,
      mataPelajaran: editMapel,
      tingkat: editTingkat,
      tahunAjaran: editTahunAjaran,
      jpPerMinggu: editJp,
      menitPerJp: editMenit,
    });
    if (!check.valid) {
      setErrorMessage(check.error);
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setIsSavingSettings(true);
    try {
      const { data, error } = await supabase
        .from("classes")
        .update({
          nama_kelas: editNamaKelas.trim(),
          mata_pelajaran: editMapel.trim(),
          tingkat: editTingkat.trim() || null,
          tahun_ajaran: editTahunAjaran.trim() || "2026/2027",
          jp_per_minggu: editJp,
          menit_per_jp: editMenit,
        })
        .eq("id", classItem.id)
        .eq("teacher_id", teacherId)
        .select(
          "id, nama_kelas, mata_pelajaran, tingkat, tahun_ajaran, jp_per_minggu, menit_per_jp, join_code, created_at"
        )
        .single();

      if (error || !data) {
        toast.error("Gagal menyimpan pengaturan", error?.message);
        return;
      }

      const updated = data as ClassSummaryRow;
      setClassItem(updated);
      toast.success(
        `Pengaturan kelas "${updated.nama_kelas}" disimpan`,
        `${updated.mata_pelajaran} (${updated.jp_per_minggu ?? 2} JP • ${
          updated.menit_per_jp ?? 45
        } mnt/JP).`
      );
      await revalidateWorkspaceRoutes();
      router.refresh();
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleDeleteClass = async () => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const { error } = await supabase
      .from("classes")
      .delete()
      .eq("id", classItem.id)
      .eq("teacher_id", teacherId);

    if (error) {
      toast.error("Gagal menghapus kelas", error.message);
      return;
    }

    toast.info(`Kelas "${classItem.nama_kelas}" dihapus`);
    await revalidateWorkspaceRoutes();
    router.push("/kelas-saya");
    router.refresh();
  };

  return (
    <div className="max-w-7xl mx-auto py-4 space-y-5">
      {/* Compact Header Card (Gambar 2-4 clean adaptation) */}
      <div className="rounded-[24px] bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[13px]">
            <Link
              href="/kelas-saya"
              className="inline-flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              <ArrowLeft className="size-3.5" />
              <span>Kelas Saya</span>
            </Link>
            <span className="text-slate-400 dark:text-slate-600">/</span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-[13px] font-semibold tracking-[0.04em] text-emerald-700 dark:text-emerald-300">
              KBM Aktif
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-tight">
            {classItem.mata_pelajaran}
          </h1>

          <p className="text-[13px] sm:text-sm text-slate-600 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <strong className="text-slate-900 dark:text-white font-semibold">{classItem.nama_kelas}</strong>
            {classItem.tingkat && <span>(Tingkat {classItem.tingkat})</span>}
            {teacherName && (
              <>
                <span>•</span>
                <span>Guru: {teacherName}</span>
              </>
            )}
            <span>•</span>
            <span>
              <span className="num font-semibold">{students.length}</span> Siswa
            </span>
            <span>•</span>
            <span>
              <span className="num font-semibold">{classItem.jp_per_minggu ?? 2}</span> JP (<span className="num">{classItem.menit_per_jp ?? 45}</span>m)
            </span>
            <span>•</span>
            <span className="num">{classItem.tahun_ajaran || "2026/2027"}</span>
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <Link
            href={`/materi?classId=${classItem.id}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-400 text-slate-700 dark:text-slate-200 px-3.5 py-2 text-[13px] font-semibold shadow-2xs"
          >
            <BookOpen className="size-3.5 text-blue-600" />
            <span>Materi (<span className="num">{materialsCount}</span>)</span>
          </Link>
          <Link
            href={`/penilaian?classId=${classItem.id}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-400 text-slate-700 dark:text-slate-200 px-3.5 py-2 text-[13px] font-semibold shadow-2xs"
          >
            <Award className="size-3.5 text-blue-600" />
            <span>
              Nilai (<span className="num">{classAssessments.length}</span>
              {classAverageScore !== null ? (
                <>
                  {" "}• <span className="num">{classAverageScore.toFixed(1)}</span>
                </>
              ) : ""}
              )
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setActiveTab("PRESENSI")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 text-[13px] font-semibold shadow-xs cursor-pointer"
          >
            <ClipboardCheck className="size-3.5" />
            <span>Isi Jurnal &amp; Presensi</span>
          </button>
        </div>
      </div>

      {/* Pengingat jadwal kosong */}
      {classSchedules.length === 0 && (
        <div className="rounded-2xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/90 dark:bg-amber-950/30 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[13px]">
          <span className="font-semibold text-amber-900 dark:text-amber-200">
            Kelas ini belum memiliki jadwal hari &amp; jam mengajar mingguan.
          </span>
          <Link
            href="/jadwal-saya"
            className="inline-flex items-center gap-1 font-semibold text-amber-800 dark:text-amber-300 hover:underline shrink-0"
          >
            <Clock className="size-3.5" />
            <span>Atur Jam Mengajar →</span>
          </Link>
        </div>
      )}

      {/* Navigation Tabs (4 Tab: Ringkasan, Siswa, Presensi & Jurnal, Pengaturan) */}
      <div
        role="tablist"
        aria-label="Menu Ruang Kelas"
        className="inline-flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-800 shadow-2xs"
      >
        {[
          { id: "RINGKASAN" as const, label: "Ringkasan", icon: School },
          { id: "SISWA" as const, label: `Siswa (${students.length})`, icon: Users },
          {
            id: "PRESENSI" as const,
            label: `Presensi & Jurnal (${initialSessions.length})`,
            icon: ClipboardCheck,
          },
          { id: "PENGATURAN" as const, label: "Pengaturan", icon: SlidersHorizontal },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13px] font-semibold transition-all cursor-pointer ${
                active
                  ? "bg-blue-600 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <Icon className="size-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: RINGKASAN (Gambar 2 Style) */}
      {activeTab === "RINGKASAN" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left / Center 7 Cols */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Materi & Penilaian Card */}
              <div className="rounded-[24px] bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-3 flex flex-col justify-between">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Penilaian &amp; Materi Kelas
                    </h2>
                    <p className="text-[13px] text-slate-600 dark:text-slate-400">
                      <span className="num">{classAssessments.length}</span> penilaian • <span className="num">{materialsCount}</span> materi • <span className="num">{activeAssignmentsCount}</span> tugas aktif
                    </p>
                  </div>
                  <Link
                    href={`/penilaian?classId=${classItem.id}`}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-blue-600 hover:bg-blue-50"
                    title="Kelola Nilai Kelas"
                  >
                    <Award className="size-4" />
                  </Link>
                </div>

                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="num text-3xl font-bold text-slate-900 dark:text-white">
                      {classAverageScore !== null ? classAverageScore.toFixed(1) : "-"}
                    </span>
                    <span className="text-[13px] font-semibold text-slate-600 dark:text-slate-400">
                      {classAverageScore !== null ? "Rata-rata Nilai" : "Belum Ada Nilai"}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Link
                    href={`/materi?classId=${classItem.id}`}
                    className="flex-1 text-center py-2 px-2 rounded-xl border border-slate-200 dark:border-slate-700 text-[13px] font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-400"
                  >
                    Materi
                  </Link>
                  <Link
                    href={`/sesi-pembelajaran?classId=${classItem.id}`}
                    className="flex-1 text-center py-2 px-2 rounded-xl border border-slate-200 dark:border-slate-700 text-[13px] font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-400"
                  >
                    Tugas
                  </Link>
                  <Link
                    href={`/penilaian?classId=${classItem.id}`}
                    className="flex-1 text-center py-2 px-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-[13px] font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-100"
                  >
                    Buku Nilai
                  </Link>
                </div>
              </div>

              {/* Tingkat Kehadiran KBM Card */}
              <div className="rounded-[24px] bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Tingkat Kehadiran KBM
                    </h2>
                    <p className="text-[13px] text-slate-600 dark:text-slate-400">
                      <span className="num">{initialSessions.length}</span> Sesi Pertemuan
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("PRESENSI")}
                    className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[13px] font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 cursor-pointer shrink-0"
                  >
                    Isi Jurnal
                  </button>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between">
                    <span className="num text-3xl font-bold text-slate-900 dark:text-white">
                      {breakdown.overallRate !== null ? `${breakdown.overallRate}%` : "-"}
                    </span>
                    <span className="text-[13px] font-semibold text-slate-600 dark:text-slate-400">
                      {breakdown.overallRate !== null ? "Rata-rata Presensi" : "Belum ada catatan"}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-600 to-indigo-500 transition-all"
                      style={{ width: `${breakdown.overallRate ?? 0}%` }}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[13px]">
                  <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-semibold">
                    H:<span className="num">{totalAttendanceBreakdown.hadir}</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 font-semibold">
                    S:<span className="num">{totalAttendanceBreakdown.sakit}</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-semibold">
                    I:<span className="num">{totalAttendanceBreakdown.izin}</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 font-semibold">
                    A:<span className="num">{totalAttendanceBreakdown.alpa}</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 font-semibold">
                    T:<span className="num">{totalAttendanceBreakdown.terlambat}</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Siswa Perlu Perhatian Khusus */}
            <div className="rounded-[24px] bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="size-4 text-amber-500 shrink-0" />
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Siswa Perlu Perhatian Khusus
                    </h2>
                    <p className="text-[13px] text-slate-600 dark:text-slate-400">
                      Akumulasi ketidakhadiran / keterlambatan ≥ 3× pada kelas ini.
                    </p>
                  </div>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[13px] font-semibold tracking-[0.04em] ${
                    attentionStudents.length === 0
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-rose-50 text-rose-700 border border-rose-200"
                  }`}
                >
                  <span className="num">{attentionStudents.length}</span> Siswa Terdeteksi
                </span>
              </div>

              {attentionStudents.length === 0 ? (
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700 px-4 py-3 flex items-center gap-2 text-[13px] text-slate-600 dark:text-slate-300">
                  <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                  <span>
                    Kondisi kehadiran kelas terpantau tertib. Belum ada siswa yang mencapai batas peringatan (≥ 3×).
                  </span>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-rose-200/70 bg-rose-50/40 dark:bg-rose-950/20">
                  {attentionStudents.map((st) => (
                    <div
                      key={st.studentId}
                      className="px-4 py-2.5 flex items-center justify-between gap-2 text-[13px]"
                    >
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {st.namaLengkap}
                      </span>
                      <span className="font-semibold text-rose-700 dark:text-rose-300">
                        Total <span className="num">{st.absenceTotal}×</span> (<span className="num">A:{st.alpa} • S:{st.sakit} • I:{st.izin} • T:{st.terlambat}</span>)
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Jadwal Mengajar Kelas Ini */}
            <div className="rounded-[24px] bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Jadwal Mengajar Kelas Ini
                </h2>
                <Link href="/jadwal-saya" className="text-[13px] font-semibold text-blue-600 hover:underline">
                  Kelola Jadwal →
                </Link>
              </div>
              {classSchedules.length === 0 ? (
                <p className="text-[13px] text-slate-600 dark:text-slate-400">Belum ada jadwal mingguan diatur.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {classSchedules.map((sch) => (
                    <div
                      key={sch.id}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700 flex items-center justify-between gap-2 text-[13px]"
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-blue-600 text-white font-semibold tracking-[0.04em] text-[13px]">
                          {HARI_LABELS[sch.hari]}
                        </span>
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          {formatJamKeLabel(sch.jam_ke_mulai, sch.jam_ke_selesai)}
                        </span>
                      </div>
                      <span className="num font-bold text-blue-700 dark:text-blue-400">
                        {sch.jam_mulai}–{sch.jam_selesai}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right 5 Cols: Daftar Siswa Direktori Cepat (Gambar 2 Style) */}
          <div className="lg:col-span-5 rounded-[24px] bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Daftar Siswa
                </h2>
                <p className="text-[13px] text-slate-600 dark:text-slate-400">
                  Direktori murid terdaftar pada rombel ini.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("SISWA")}
                className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-[13px] font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-100 cursor-pointer shrink-0"
              >
                + Kelola (<span className="num">{students.length}</span>)
              </button>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="size-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={rosterSearch}
                  onChange={(e) => setRosterSearch(e.target.value)}
                  placeholder="Cari nama atau NISN..."
                  inputSize="sm"
                  className="pl-8"
                />
              </div>
              {(["ALL", "L", "P"] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setRosterGenderFilter(g)}
                  className={`px-2.5 h-9 rounded-xl text-[13px] font-semibold border cursor-pointer ${
                    rosterGenderFilter === g
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                  }`}
                >
                  {g === "ALL" ? "Semua" : g}
                </button>
              ))}
            </div>

            {filteredStudents.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-6 text-center space-y-2">
                <Users className="size-8 text-slate-500 mx-auto" />
                <p className="text-[13px] font-semibold text-slate-700 dark:text-slate-300">
                  {students.length === 0
                    ? "Belum ada siswa terdaftar di kelas ini."
                    : "Tidak ada siswa cocok dengan filter."}
                </p>
                {students.length === 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab("SISWA")}
                    className="text-[13px] font-semibold text-blue-600 hover:underline cursor-pointer"
                  >
                    + Tambah Siswa Sekarang →
                  </button>
                )}
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[380px] overflow-y-auto pr-0.5">
                {filteredStudents.map((st) => {
                  const stat = breakdown.perStudent.get(st.id);
                  return (
                    <div
                      key={st.id}
                      className="py-2.5 flex items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="h-8 w-8 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold text-[13px] flex items-center justify-center shrink-0">
                          {getInitials(st.nama_lengkap)}
                        </span>
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold text-slate-900 dark:text-white truncate">
                            {st.nama_lengkap}
                          </p>
                          <p className="text-[13px] text-slate-600 dark:text-slate-400">
                            {st.nisn ? (
                              <>
                                NISN <span className="num">{st.nisn}</span> •{" "}
                              </>
                            ) : ""}
                            {formatStudentGenderLabel(st.jenis_kelamin)}
                          </p>
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[13px] font-semibold text-slate-600 dark:text-slate-300 shrink-0 ${stat && stat.totalRecorded > 0 ? "num" : ""}`}>
                        {stat && stat.totalRecorded > 0 ? `${stat.ratePercent}%` : "Terdaftar"}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: SISWA (Gambar 3 Style: Rasio L/P + Filter + Tabel Hadir/Izin/Sakit/Alpa/Terlambat + Form Tambah) */}
      {activeTab === "SISWA" && (
        <div className="rounded-[24px] bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Daftar Murid Kelas
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-[13px] font-semibold tracking-[0.04em]">
                  <span className="num">{students.length}</span> Murid Terdaftar
                </span>
              </div>
              <p className="text-[13px] text-slate-600 dark:text-slate-400 mt-0.5">
                Kelola murid kelas {classItem.nama_kelas}, pantau kehadiran per siswa, serta rata-rata nilai.
              </p>
            </div>

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-[13px] font-semibold shrink-0">
              <span className="text-blue-600"><span className="num">{genderRatio.male}</span> L</span>
              <span className="text-slate-500">•</span>
              <span className="text-rose-600"><span className="num">{genderRatio.female}</span> P</span>
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[13px] text-rose-800"
            >
              <AlertCircle className="size-4 shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Form Tambah Siswa */}
          <form
            onSubmit={handleAddStudent}
            className="rounded-2xl bg-slate-50/80 dark:bg-slate-950/40 border border-slate-200/80 dark:border-slate-800 p-4 space-y-3"
          >
            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
              <div className="md:col-span-4">
                <Input
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="Nama Lengkap Siswa"
                  required
                  inputSize="sm"
                />
              </div>
              <div className="md:col-span-2">
                <Input
                  value={studentNisn}
                  onChange={(e) => setStudentNisn(e.target.value)}
                  placeholder="NISN (Opsional)"
                  inputSize="sm"
                  className="num"
                />
              </div>
              <div className="md:col-span-4">
                <div
                  role="group"
                  aria-label="Jenis Kelamin Siswa"
                  className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700"
                >
                  <button
                    type="button"
                    aria-pressed={studentGender === "L"}
                    onClick={() => setStudentGender("L")}
                    className={`py-1.5 px-2 rounded-lg text-[13px] font-semibold whitespace-nowrap transition-all cursor-pointer ${
                      studentGender === "L"
                        ? "bg-blue-600 text-white"
                        : "text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    Laki-laki
                  </button>
                  <button
                    type="button"
                    aria-pressed={studentGender === "P"}
                    onClick={() => setStudentGender("P")}
                    className={`py-1.5 px-2 rounded-lg text-[13px] font-semibold whitespace-nowrap transition-all cursor-pointer ${
                      studentGender === "P"
                        ? "bg-blue-600 text-white"
                        : "text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    Perempuan
                  </button>
                </div>
              </div>
              <div className="md:col-span-2">
                <button
                  type="submit"
                  disabled={isAddingStudent}
                  className="h-9.5 w-full px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  {isAddingStudent ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <>
                      <UserPlus className="size-3.5" />
                      <span>Tambah</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>

          {/* Impor Siswa Massal (Salin-Tempel Excel / CSV) */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/50 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="size-4 text-emerald-600 shrink-0" />
                <div>
                  <p className="text-[13px] font-semibold text-slate-900 dark:text-white">
                    Tambah Siswa Sekaligus (Salin dari Excel / CSV)
                  </p>
                  <p className="text-[13px] text-slate-600 dark:text-slate-400">
                    Cocok untuk menyalin puluhan nama murid langsung dari daftar kelas / Dapodik.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsBulkOpen((prev) => !prev)}
                className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[13px] font-semibold hover:bg-emerald-100 cursor-pointer shrink-0 self-start sm:self-center"
              >
                {isBulkOpen ? "Tutup Panel Impor" : "+ Impor Massal"}
              </button>
            </div>

            {isBulkOpen && (
              <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <textarea
                  rows={5}
                  value={bulkRawText}
                  onChange={(e) => setBulkRawText(e.target.value)}
                  placeholder={"Tempel langsung dari Excel atau ketik per baris:\nAhmad Fauzi\t0081112223\tL\nBela Kartika\t0084445556\tP"}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-950 px-3 py-2 text-[13px] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  disabled={isImportingBulk}
                />

                {bulkRawText.trim().length > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                    <div className="flex flex-wrap items-center gap-2 text-[13px] font-semibold">
                      <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700">
                        <span className="num">{bulkParsed.validRows.length}</span> Siap Diimpor
                      </span>
                      {bulkParsed.duplicateLines.length > 0 && (
                        <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800">
                          <span className="num">{bulkParsed.duplicateLines.length}</span> Duplikat Dilewati
                        </span>
                      )}
                      {bulkParsed.invalidLines.length > 0 && (
                        <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700">
                          <span className="num">{bulkParsed.invalidLines.length}</span> Baris Tidak Valid
                        </span>
                      )}
                    </div>

                    <Button
                      type="button"
                      variant="cobalt"
                      size="sm"
                      isLoading={isImportingBulk}
                      disabled={bulkParsed.validRows.length === 0}
                      onClick={handleBulkImportStudents}
                    >
                      Impor {bulkParsed.validRows.length} Siswa
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Manajemen Akun Login Portal Siswa */}
          <div className="rounded-2xl border border-blue-200/80 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/20 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <div className="size-9 rounded-xl bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 flex items-center justify-center shrink-0">
                  <ShieldCheck className="size-4" />
                </div>
                <div>
                  <p className="text-[13px] font-semibold text-slate-900 dark:text-white">
                    Akun Login Portal Siswa (Tanpa Email)
                  </p>
                  <p className="text-[13px] text-slate-600 dark:text-slate-400">
                    <span className="num font-semibold text-slate-800 dark:text-slate-200">
                      {activeAccountsCount}/{students.length}
                    </span>{" "}
                    siswa aktif. Siswa login lewat halaman <span className="font-semibold">/masuk</span> (tab Siswa) untuk memantau persentase kehadirannya.
                  </p>
                </div>
              </div>

              {studentsWithoutAccount.length > 0 && (
                <Button
                  type="button"
                  variant="cobalt"
                  size="sm"
                  isLoading={isBulkGeneratingAccounts}
                  disabled={!studentPortalSchemaReady}
                  onClick={handleBulkGenerateStudentAccounts}
                  className="gap-1.5 shrink-0 self-start sm:self-center"
                >
                  <KeyRound className="size-3.5" />
                  <span>
                    Buat Akun Massal (<span className="num">{studentsWithoutAccount.length}</span>)
                  </span>
                </Button>
              )}
            </div>

            {!studentPortalSchemaReady && (
              <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-[13px] text-amber-800 dark:text-amber-300">
                Migrasi database portal siswa (<span className="num">0015_student_accounts_and_portal.sql</span>) belum dijalankan di Supabase.
              </div>
            )}

            {bulkCreatedAccounts.length > 0 && (
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 p-3.5 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <p className="text-[13px] font-semibold text-emerald-700 dark:text-emerald-300">
                    Kredensial Sementara Baru (<span className="num">{bulkCreatedAccounts.length}</span> siswa) — Simpan sebelum menutup halaman
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleCopyBulkCredentials}
                      className="gap-1.5"
                    >
                      <Copy className="size-3.5" />
                      <span>Salin Semua</span>
                    </Button>
                    <button
                      type="button"
                      onClick={() => setBulkCreatedAccounts([])}
                      className="text-[13px] font-medium text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 px-2 py-1 cursor-pointer"
                    >
                      Tutup
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
                  {bulkCreatedAccounts.map((acc) => (
                    <div
                      key={acc.studentId}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 px-3 py-2 text-[13px]"
                    >
                      <p className="font-semibold text-slate-900 dark:text-white truncate">
                        {acc.namaLengkap}
                      </p>
                      <p className="text-slate-600 dark:text-slate-400">
                        Kode: <span className="num font-semibold text-blue-700 dark:text-blue-400">{acc.kodeSiswa}</span>
                        {" • "}Sandi: <span className="num font-bold text-slate-900 dark:text-white">{acc.temporaryPassword}</span>
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Search & Quick Filter Pills */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="relative flex-1 max-w-md">
              <Search className="size-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={rosterSearch}
                onChange={(e) => setRosterSearch(e.target.value)}
                placeholder="Cari murid berdasarkan nama atau NISN..."
                inputSize="sm"
                className="pl-9"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                { id: "ALL" as const, label: `Semua (${students.length})` },
                { id: "L" as const, label: `L (${genderRatio.male})` },
                { id: "P" as const, label: `P (${genderRatio.female})` },
                { id: "ABSEN" as const, label: `Absen (${studentsWithAbsenceCount})` },
              ].map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setRosterGenderFilter(pill.id)}
                  className={`px-3 py-1.5 rounded-xl text-[13px] font-semibold border transition-all cursor-pointer ${
                    rosterGenderFilter === pill.id
                      ? "bg-blue-600 text-white border-blue-600 shadow-2xs"
                      : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          {filteredStudents.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-8 text-center text-[13px] sm:text-sm text-slate-600 dark:text-slate-400">
              {students.length === 0
                ? `Belum ada siswa di kelas ${classItem.nama_kelas}. Tambahkan siswa lewat formulir di atas.`
                : "Tidak ada murid yang cocok dengan filter pencarian."}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-semibold uppercase tracking-[0.04em]">
                  <tr>
                    <th className="py-3 px-3">No</th>
                    <th className="py-3 px-3 min-w-[180px]">Nama Murid &amp; NISN</th>
                    <th className="py-3 px-3 min-w-[140px]">Akun Portal</th>
                    <th className="py-3 px-2 text-center">Hadir</th>
                    <th className="py-3 px-2 text-center">Izin</th>
                    <th className="py-3 px-2 text-center">Sakit</th>
                    <th className="py-3 px-2 text-center">Alpa</th>
                    <th className="py-3 px-2 text-center">Terlambat</th>
                    <th className="py-3 px-3 text-center">Nilai Akhir</th>
                    <th className="py-3 px-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredStudents.map((st, idx) => {
                    const stat = breakdown.perStudent.get(st.id);
                    const account = studentAccounts[st.id];
                    const gradeSummary = computeStudentFinalGrade(
                      st.id,
                      classAssessments,
                      classGradeEntries
                    );
                    return (
                      <tr key={st.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                        <td className="py-2.5 px-3 num text-slate-600 dark:text-slate-400">{idx + 1}</td>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2.5">
                            <span className="h-8 w-8 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold text-[13px] flex items-center justify-center shrink-0">
                              {getInitials(st.nama_lengkap)}
                            </span>
                            <div>
                              <p className="font-semibold text-slate-900 dark:text-white">
                                {st.nama_lengkap}
                              </p>
                              <p className="text-[13px] text-slate-600 dark:text-slate-400">
                                {st.nisn ? (
                                  <>
                                    NISN: <span className="num">{st.nisn}</span> •{" "}
                                  </>
                                ) : ""}
                                <span
                                  className={
                                    st.jenis_kelamin === "P"
                                      ? "text-rose-600 font-semibold"
                                      : st.jenis_kelamin === "L"
                                        ? "text-blue-600 font-semibold"
                                        : "text-slate-600 dark:text-slate-400 font-medium"
                                  }
                                >
                                  {formatStudentGenderLabel(st.jenis_kelamin)}
                                </span>
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          {account ? (
                            <div className="space-y-0.5">
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[13px] font-semibold ${
                                  account.is_active
                                    ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700"
                                }`}
                              >
                                {account.is_active ? "Aktif" : "Nonaktif"}
                              </span>
                              <p className="text-[13px] text-slate-600 dark:text-slate-400">
                                Kode: <span className="num font-semibold text-slate-800 dark:text-slate-200">{account.kode_siswa}</span>
                              </p>
                            </div>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[13px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                              Belum Aktif
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-center num font-bold text-emerald-700">
                          {stat?.hadir ?? 0}
                        </td>
                        <td className="py-2.5 px-2 text-center num text-slate-600 dark:text-slate-300">
                          {stat?.izin ?? 0}
                        </td>
                        <td className="py-2.5 px-2 text-center num text-slate-600 dark:text-slate-300">
                          {stat?.sakit ?? 0}
                        </td>
                        <td className="py-2.5 px-2 text-center num font-bold text-rose-600">
                          {stat?.alpa ?? 0}
                        </td>
                        <td className="py-2.5 px-2 text-center num text-amber-700">
                          {stat?.terlambat ?? 0}
                        </td>
                        <td className="py-2.5 px-3 text-center num font-bold text-blue-700 dark:text-blue-400">
                          {gradeSummary.finalScore !== null
                            ? gradeSummary.finalScore.toFixed(1)
                            : "-"}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenStudentAccountModal(st)}
                              aria-label={`Kelola akun & reset sandi ${st.nama_lengkap}`}
                              title="Kelola Akun & Reset Sandi"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 cursor-pointer"
                            >
                              <KeyRound className="size-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenEditStudent(st)}
                              aria-label={`Edit siswa ${st.nama_lengkap}`}
                              title="Edit Data Siswa"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
                            >
                              <Pencil className="size-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteStudent(st.id)}
                              aria-label={`Hapus siswa ${st.nama_lengkap}`}
                              title="Hapus Siswa"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                            >
                              <Trash2 className="size-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PRESENSI & JURNAL */}
      {activeTab === "PRESENSI" && (
        <AttendanceWorkspace
          classes={[classItem]}
          students={students}
          schedules={classSchedules}
          initialSessions={initialSessions}
          initialRecords={initialRecords}
          initialClassId={classItem.id}
          lockedClassId={classItem.id}
          todayDateStr={todayDateStr}
        />
      )}

      {/* TAB 4: PENGATURAN KELAS (Gambar 4 Style: Kode Gabung Siswa + Konfigurasi Rombel) */}
      {activeTab === "PENGATURAN" && (
        <div className="space-y-5">
          {/* Kode Akses & Pendaftaran Mandiri Murid */}
          <div className="rounded-[24px] bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                <div className="size-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center shrink-0">
                  <KeyRound className="size-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white leading-snug">
                    Kode Akses &amp; Gabung Mandiri Murid
                  </h2>
                  <p className="text-[13px] text-slate-600 dark:text-slate-400">
                    Bagikan kode rombel ini kepada murid sebagai referensi kelas resmi Anda.
                  </p>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                isLoading={isUpdatingCode}
                onClick={handleGenerateJoinCode}
                className="gap-1.5 shrink-0 self-start sm:self-center"
              >
                <RefreshCw className="size-3.5" />
                <span>{joinCode ? "Acak Kode Baru" : "Buat Kode Kelas"}</span>
              </Button>
            </div>

            <div className="rounded-2xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <span className="text-[13px] font-semibold uppercase tracking-[0.04em] text-emerald-700 dark:text-emerald-300 block">
                  Kode Gabung Kelas
                </span>
                <p className={`text-2xl sm:text-3xl font-bold tracking-wider text-slate-900 dark:text-white ${joinCode ? "num" : ""}`}>
                  {joinCode || "BELUM DIBUAT"}
                </p>
                <p className="text-[13px] text-slate-600 dark:text-slate-400">
                  <span className="num">{students.length}</span> siswa terdaftar di rombel {classItem.nama_kelas}.
                </p>
              </div>

              {joinCode && (
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    type="button"
                    variant="cobalt"
                    size="sm"
                    onClick={() => handleCopyText(joinCode, "Kode Kelas")}
                    className="gap-1.5"
                  >
                    <Copy className="size-3.5" />
                    <span>Salin Kode</span>
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Informasi & Konfigurasi Kelas */}
          <form
            onSubmit={handleSaveClassSettings}
            className="rounded-[24px] bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Informasi &amp; Konfigurasi Kelas
                </h2>
                <p className="text-[13px] text-slate-600 dark:text-slate-400">
                  Sesuaikan nama rombel, mata pelajaran, beban JP mingguan, atau durasi per JP.
                </p>
              </div>
              <Button
                type="submit"
                variant="cobalt"
                size="sm"
                isLoading={isSavingSettings}
                className="gap-1.5"
              >
                <Save className="size-3.5" />
                <span>Simpan Pengaturan</span>
              </Button>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[13px] text-rose-800"
              >
                <AlertCircle className="size-4 shrink-0 text-rose-600" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Nama Kelas / Rombel
                </label>
                <Input
                  value={editNamaKelas}
                  onChange={(e) => setEditNamaKelas(e.target.value)}
                  required
                  inputSize="default"
                />
              </div>
              <div>
                <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Mata Pelajaran
                </label>
                <Input
                  value={editMapel}
                  onChange={(e) => setEditMapel(e.target.value)}
                  required
                  inputSize="default"
                />
              </div>
              <div>
                <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Tingkat (Opsional)
                </label>
                <Input
                  value={editTingkat}
                  onChange={(e) => setEditTingkat(e.target.value)}
                  placeholder="cth: X / 10 / VII"
                  inputSize="default"
                />
              </div>
              <div>
                <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Tahun Ajaran
                </label>
                <Input
                  value={editTahunAjaran}
                  onChange={(e) => setEditTahunAjaran(e.target.value)}
                  inputSize="default"
                  className="num"
                />
              </div>
            </div>

            <JpDurationInputs
              jpPerMinggu={editJp}
              menitPerJp={editMenit}
              onJpChange={setEditJp}
              onMenitChange={setEditMenit}
              disabled={isSavingSettings}
              idPrefix="hub-settings"
            />

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-[13px] text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                <Calendar className="size-3.5" />
                <span>Jadwal mingguan kelas dapat diatur langsung di halaman Jadwal Mengajar.</span>
              </div>
              {confirmDeleteClass ? (
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setConfirmDeleteClass(false)}
                  >
                    Batal
                  </Button>
                  <button
                    type="button"
                    onClick={handleDeleteClass}
                    className="h-9 px-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[13px] font-semibold cursor-pointer"
                  >
                    Ya, Hapus Kelas Permanen
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteClass(true)}
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-rose-600 hover:underline cursor-pointer self-start sm:self-auto"
                >
                  <Trash2 className="size-3.5" />
                  <span>Hapus Kelas Ini</span>
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {/* Modal Edit Data Siswa */}
      {editingStudent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit Data Siswa"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingStudent(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveStudentEdit}
            className="max-w-md w-full rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Edit Data Siswa
                </h3>
                <p className="text-[13px] text-slate-600 dark:text-slate-400">Kelas {classItem.nama_kelas}</p>
              </div>
              <button
                type="button"
                aria-label="Tutup Dialog Edit Siswa"
                onClick={() => setEditingStudent(null)}
                className="p-2 rounded-xl text-slate-500 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Nama Lengkap Siswa *
                </label>
                <Input
                  value={editStudentName}
                  onChange={(e) => setEditStudentName(e.target.value)}
                  placeholder="Nama lengkap siswa"
                  required
                />
              </div>

              <div>
                <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  NISN (Opsional)
                </label>
                <Input
                  value={editStudentNisn}
                  onChange={(e) => setEditStudentNisn(e.target.value)}
                  placeholder="Nomor Induk Siswa Nasional"
                  className="num"
                />
              </div>

              <div>
                <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Jenis Kelamin
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    aria-pressed={editStudentGender === "L"}
                    onClick={() => setEditStudentGender("L")}
                    className={`min-h-[42px] px-3 rounded-xl text-[13px] font-semibold border transition-colors cursor-pointer ${
                      editStudentGender === "L"
                        ? "bg-blue-600 text-white border-blue-600"
                        : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                    }`}
                  >
                    Laki-laki
                  </button>
                  <button
                    type="button"
                    aria-pressed={editStudentGender === "P"}
                    onClick={() => setEditStudentGender("P")}
                    className={`min-h-[42px] px-3 rounded-xl text-[13px] font-semibold border transition-colors cursor-pointer ${
                      editStudentGender === "P"
                        ? "bg-rose-600 text-white border-rose-600"
                        : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                    }`}
                  >
                    Perempuan
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingStudent(null)}
                className="rounded-xl"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={isSavingStudentEdit}
                className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white"
              >
                {isSavingStudentEdit ? "Menyimpan..." : "Simpan Perubahan"}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Kelola Akun & Reset Kata Sandi Siswa */}
      {accountModalStudent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="student-account-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
        >
          <form
            onSubmit={handleSaveStudentPassword}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="student-account-modal-title"
                  className="text-lg font-bold text-slate-900 dark:text-white"
                >
                  {studentAccounts[accountModalStudent.id]
                    ? "Kelola Akun & Reset Sandi"
                    : "Aktifkan Akun Siswa"}
                </h2>
                <p className="text-[13px] text-slate-600 dark:text-slate-400">
                  {accountModalStudent.nama_lengkap}
                  {accountModalStudent.nisn ? (
                    <>
                      {" "}• NISN <span className="num">{accountModalStudent.nisn}</span>
                    </>
                  ) : null}
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup Dialog Akun Siswa"
                onClick={() => setAccountModalStudent(null)}
                className="p-2 rounded-xl text-slate-500 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            {studentAccounts[accountModalStudent.id] && (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 p-3.5 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[13px] font-semibold uppercase tracking-[0.04em] text-slate-600 dark:text-slate-400 block">
                    Kode Siswa Aktif
                  </span>
                  <p className="text-base font-bold text-slate-900 dark:text-white num">
                    {studentAccounts[accountModalStudent.id].kode_siswa}
                  </p>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  isLoading={isTogglingAccount}
                  onClick={() =>
                    handleToggleStudentAccount(
                      accountModalStudent,
                      !studentAccounts[accountModalStudent.id].is_active
                    )
                  }
                  className="gap-1.5"
                >
                  {studentAccounts[accountModalStudent.id].is_active ? (
                    <>
                      <Lock className="size-3.5 text-amber-600" />
                      <span>Nonaktifkan</span>
                    </>
                  ) : (
                    <>
                      <Unlock className="size-3.5 text-emerald-600" />
                      <span>Aktifkan</span>
                    </>
                  )}
                </Button>
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300">
                  {studentAccounts[accountModalStudent.id]
                    ? "Kata Sandi Baru (Reset)"
                    : "Kata Sandi Awal Siswa"}
                </label>
                <button
                  type="button"
                  onClick={() => setAccountPasswordInput(generateTemporaryStudentPassword(6))}
                  className="inline-flex items-center gap-1 text-[13px] font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                >
                  <RefreshCw className="size-3.5" />
                  <span>Acak Sandi</span>
                </button>
              </div>
              <Input
                value={accountPasswordInput}
                onChange={(e) => setAccountPasswordInput(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="num font-semibold"
                required
              />
              <p className="text-[13px] text-slate-600 dark:text-slate-400">
                Minimal <span className="num">6</span> karakter. Menyimpan sandi baru otomatis mengeluarkan sesi login lama siswa.
              </p>
            </div>

            {latestResetCredential && (
              <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-3.5 space-y-2">
                <p className="text-[13px] font-semibold text-emerald-800 dark:text-emerald-300">
                  Kredensial Siap Dibagikan ke Siswa:
                </p>
                <div className="text-[13px] text-slate-800 dark:text-slate-200 space-y-0.5">
                  <p>
                    Kode Siswa: <span className="num font-bold">{latestResetCredential.kodeSiswa}</span>
                    {accountModalStudent.nisn ? (
                      <>
                        {" "}(atau NISN <span className="num font-semibold">{accountModalStudent.nisn}</span>)
                      </>
                    ) : null}
                  </p>
                  <p>
                    Kata Sandi Baru: <span className="num font-bold text-emerald-700 dark:text-emerald-300">{latestResetCredential.password}</span>
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    handleCopySingleCredential(
                      accountModalStudent.nama_lengkap || "Siswa",
                      latestResetCredential.kodeSiswa,
                      latestResetCredential.password,
                      accountModalStudent.nisn
                    )
                  }
                  className="gap-1.5"
                >
                  <Copy className="size-3.5" />
                  <span>Salin Info Login</span>
                </Button>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAccountModalStudent(null)}
                className="rounded-xl"
              >
                Tutup
              </Button>
              <Button
                type="submit"
                isLoading={isSavingAccount}
                disabled={!studentPortalSchemaReady}
                className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white"
              >
                {studentAccounts[accountModalStudent.id]
                  ? "Reset Kata Sandi"
                  : "Aktifkan Akun"}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
