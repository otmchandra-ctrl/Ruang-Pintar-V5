"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowUpRight,
  BookOpen,
  Calendar,
  Clock,
  Layers,
  Pencil,
  Plus,
  School,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useWorkspaceToast } from "@/components/ui/workspace-toast";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { revalidateWorkspaceRoutes } from "@/app/actions/workspace";
import {
  generateClassJoinCode,
  getDefaultMinutesPerJp,
  validateClassInput,
  type ClassSummaryRow,
  type StudentSummaryRow,
} from "@/lib/teacher/classes";
import {
  HARI_LABELS,
  getTimelineSummary,
  type TeachingScheduleRow,
} from "@/lib/teacher/schedules";
import type { TeachingSessionRow } from "@/lib/teacher/attendance";
import type { LearningMaterialRow } from "@/lib/teacher/materials";
import { JpDurationInputs } from "./JpDurationInputs";

export interface ClassesManagerProps {
  teacherId: string;
  teacherName?: string;
  schoolId: string | null;
  schoolJenjang?: string | null;
  initialClasses: ClassSummaryRow[];
  initialStudents: StudentSummaryRow[];
  schedules?: TeachingScheduleRow[];
  sessions?: TeachingSessionRow[];
  materials?: LearningMaterialRow[];
  initialQuery?: string;
}

const AVATAR_TONES = [
  "bg-blue-600 text-white",
  "bg-indigo-600 text-white",
  "bg-sky-500 text-white",
];

function getInitials(name?: string | null): string {
  const parts = (name || "S").trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] || ""}${parts[1][0] || ""}`.toUpperCase();
  }
  return (parts[0] || "S").slice(0, 2).toUpperCase();
}

export function ClassesManager({
  teacherId,
  teacherName,
  schoolId,
  schoolJenjang,
  initialClasses,
  initialStudents,
  schedules = [],
  sessions = [],
  materials = [],
  initialQuery = "",
}: ClassesManagerProps) {
  const defaultMenit = getDefaultMinutesPerJp(schoolJenjang);
  const router = useRouter();
  const toast = useWorkspaceToast();

  const [classes, setClasses] = React.useState<ClassSummaryRow[]>(initialClasses);
  const [students, setStudents] = React.useState<StudentSummaryRow[]>(initialStudents);
  const [searchTerm, setSearchTerm] = React.useState(initialQuery);
  const [dayFilter, setDayFilter] = React.useState<"ALL" | "TODAY">("ALL");

  // Modal state (shared cleanly between Create & Edit)
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [editingClass, setEditingClass] = React.useState<ClassSummaryRow | null>(null);
  const [formNamaKelas, setFormNamaKelas] = React.useState("");
  const [formMapel, setFormMapel] = React.useState("");
  const [formTingkat, setFormTingkat] = React.useState("");
  const [formTahunAjaran, setFormTahunAjaran] = React.useState("2026/2027");
  const [formJp, setFormJp] = React.useState<number>(2);
  const [formMenit, setFormMenit] = React.useState<number>(defaultMenit);
  const [isSavingClass, setIsSavingClass] = React.useState(false);
  const [modalError, setModalError] = React.useState<string | null>(null);
  const [pageError, setPageError] = React.useState<string | null>(null);

  const timelineSummary = React.useMemo(
    () => getTimelineSummary(schedules, classes),
    [schedules, classes]
  );

  const todayClassIds = React.useMemo(
    () => new Set(timelineSummary.todayBlocks.map((b) => b.class_id)),
    [timelineSummary.todayBlocks]
  );

  const filteredClasses = React.useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return classes.filter((c) => {
      if (dayFilter === "TODAY" && !todayClassIds.has(c.id)) return false;
      if (q) {
        const hay = `${c.nama_kelas} ${c.mata_pelajaran} ${c.tingkat || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [classes, searchTerm, dayFilter, todayClassIds]);

  const openCreateModal = () => {
    setModalError(null);
    setEditingClass(null);
    setFormNamaKelas("");
    setFormMapel("");
    setFormTingkat("");
    setFormTahunAjaran("2026/2027");
    setFormJp(2);
    setFormMenit(defaultMenit);
    setIsModalOpen(true);
  };

  const openEditModal = (cls: ClassSummaryRow) => {
    setModalError(null);
    setEditingClass(cls);
    setFormNamaKelas(cls.nama_kelas);
    setFormMapel(cls.mata_pelajaran);
    setFormTingkat(cls.tingkat || "");
    setFormTahunAjaran(cls.tahun_ajaran || "2026/2027");
    setFormJp(cls.jp_per_minggu ?? 2);
    setFormMenit(cls.menit_per_jp ?? defaultMenit);
    setIsModalOpen(true);
  };

  const handleSaveClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);

    const check = validateClassInput({
      namaKelas: formNamaKelas,
      mataPelajaran: formMapel,
      tingkat: formTingkat,
      tahunAjaran: formTahunAjaran,
      jpPerMinggu: formJp,
      menitPerJp: formMenit,
    });
    if (!check.valid) {
      setModalError(check.error);
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setModalError("Layanan Supabase belum dikonfigurasi.");
      return;
    }

    setIsSavingClass(true);
    try {
      if (editingClass) {
        const { data, error } = await supabase
          .from("classes")
          .update({
            nama_kelas: formNamaKelas.trim(),
            mata_pelajaran: formMapel.trim(),
            tingkat: formTingkat.trim() || null,
            tahun_ajaran: formTahunAjaran.trim() || "2026/2027",
            jp_per_minggu: formJp,
            menit_per_jp: formMenit,
          })
          .eq("id", editingClass.id)
          .eq("teacher_id", teacherId)
          .select(
            "id, nama_kelas, mata_pelajaran, tingkat, tahun_ajaran, jp_per_minggu, menit_per_jp, join_code, created_at"
          )
          .single();

        if (error || !data) {
          const msg = error?.message || "Gagal memperbarui kelas.";
          setModalError(msg);
          toast.error("Gagal memperbarui kelas", msg);
          return;
        }

        const updated = data as ClassSummaryRow;
        setClasses((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
        setIsModalOpen(false);
        toast.success(
          `Perubahan kelas "${updated.nama_kelas}" disimpan`,
          `${updated.mata_pelajaran} (${updated.jp_per_minggu ?? 2} JP • ${
            updated.menit_per_jp ?? defaultMenit
          } mnt/JP).`
        );
      } else {
        const joinCode = generateClassJoinCode(formNamaKelas);
        const { data, error } = await supabase
          .from("classes")
          .insert({
            teacher_id: teacherId,
            school_id: schoolId,
            nama_kelas: formNamaKelas.trim(),
            mata_pelajaran: formMapel.trim(),
            tingkat: formTingkat.trim() || null,
            tahun_ajaran: formTahunAjaran.trim() || "2026/2027",
            jp_per_minggu: formJp,
            menit_per_jp: formMenit,
            join_code: joinCode,
          })
          .select(
            "id, nama_kelas, mata_pelajaran, tingkat, tahun_ajaran, jp_per_minggu, menit_per_jp, join_code, created_at"
          )
          .single();

        if (error || !data) {
          const msg = error?.message || "Gagal membuat kelas baru.";
          setModalError(msg);
          toast.error("Gagal membuat kelas", msg);
          return;
        }

        const created = data as ClassSummaryRow;
        setClasses((prev) => [created, ...prev]);
        setIsModalOpen(false);
        toast.success(
          `Kelas "${created.nama_kelas}" berhasil ditambahkan`,
          `Klik "Masuk Kelas" untuk menambahkan siswa, presensi, dan pengaturan kelas.`
        );
      }

      await revalidateWorkspaceRoutes();
      router.refresh();
    } finally {
      setIsSavingClass(false);
    }
  };

  const handleDeleteClass = async (cls: ClassSummaryRow) => {
    setPageError(null);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const { error } = await supabase
      .from("classes")
      .delete()
      .eq("id", cls.id)
      .eq("teacher_id", teacherId);

    if (error) {
      const msg = error.message || "Gagal menghapus kelas.";
      setPageError(msg);
      toast.error("Gagal menghapus kelas", msg);
      return;
    }

    setClasses((prev) => prev.filter((c) => c.id !== cls.id));
    setStudents((prev) => prev.filter((s) => s.class_id !== cls.id));
    toast.info(
      `Kelas "${cls.nama_kelas}" dihapus`,
      "Data rombel dan daftar siswanya telah dihapus."
    );
    await revalidateWorkspaceRoutes();
    router.refresh();
  };

  return (
    <div className="max-w-7xl mx-auto py-4 space-y-6">
      {/* Header + Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Kelas Saya &amp; Siswa
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            {classes.length} Rombel • {students.length} Siswa Terdaftar
          </p>
        </div>

        <Button
          type="button"
          variant="cobalt"
          onClick={openCreateModal}
          className="gap-1.5 shrink-0 self-start md:self-auto"
        >
          <Plus className="size-4" />
          <span>Buat Kelas Baru</span>
        </Button>
      </div>

      {/* Filter Strip (Single Search + Day Filter like Gambar 1) */}
      <div className="rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 p-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shadow-2xs">
        <div className="relative flex-1">
          <Search className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari rombel atau mata pelajaran..."
            inputSize="sm"
            className="pl-9 border-transparent bg-slate-50 dark:bg-slate-950/70"
          />
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setDayFilter("ALL")}
            className={`px-3.5 py-2 rounded-xl text-[13px] font-semibold transition-all cursor-pointer ${
              dayFilter === "ALL"
                ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-2xs"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70"
            }`}
          >
            Semua ({classes.length})
          </button>
          <button
            type="button"
            onClick={() => setDayFilter("TODAY")}
            className={`px-3.5 py-2 rounded-xl text-[13px] font-semibold transition-all cursor-pointer ${
              dayFilter === "TODAY"
                ? "bg-blue-600 text-white shadow-2xs"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70"
            }`}
          >
            Hari Ini ({todayClassIds.size})
          </button>
        </div>
      </div>

      {pageError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <AlertCircle className="size-4 shrink-0 text-rose-600" />
          <span>{pageError}</span>
        </div>
      )}

      {/* Grid Kartu Kelas (Gambar 1 Layout) */}
      {filteredClasses.length === 0 ? (
        <div className="rounded-[28px] border border-dashed border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 p-10 sm:p-12 text-center space-y-3">
          <div className="mx-auto size-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <School className="size-6" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            {classes.length === 0
              ? "Belum Ada Kelas Terdaftar"
              : "Tidak Ada Kelas yang Cocok"}
          </h2>
          <p className="text-[13px] sm:text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-normal">
            {classes.length === 0
              ? "Buat kelas pertama Anda untuk mengelola daftar siswa, jadwal mengajar, materi, presensi, hingga buku nilai dalam satu ruang."
              : "Coba ubah kata kunci pencarian atau pilih filter Semua kelas."}
          </p>
          {classes.length === 0 && (
            <div className="pt-2">
              <Button type="button" variant="cobalt" onClick={openCreateModal} className="gap-1.5">
                <Plus className="size-4" />
                <span>Buat Kelas Pertama</span>
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
          {filteredClasses.map((cls) => {
            const classStudents = students.filter((s) => s.class_id === cls.id);
            const classSchedules = schedules.filter((s) => s.class_id === cls.id);
            const classSessionsCount = sessions.filter((s) => s.class_id === cls.id).length;
            const classMaterialsCount = materials.filter((m) => m.class_id === cls.id).length;
            const previewStudents = classStudents.slice(0, 3);
            const extraCount = Math.max(0, classStudents.length - 3);

            const scheduleSummary =
              classSchedules.length > 0
                ? classSchedules
                    .slice(0, 2)
                    .map((s) => `${HARI_LABELS[s.hari]} ${s.jam_mulai}–${s.jam_selesai}`)
                    .join(" • ")
                : null;

            return (
              <div
                key={cls.id}
                className="group rounded-[24px] bg-white/85 dark:bg-slate-900/85 backdrop-blur-lg border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs hover:shadow-md hover:border-blue-300 dark:hover:border-blue-800 transition-all flex flex-col justify-between gap-4"
              >
                {/* Card Top */}
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link
                          href={`/kelas-saya/${cls.id}`}
                          className="text-xl font-semibold text-slate-900 dark:text-white hover:text-blue-600 transition-colors truncate"
                        >
                          {cls.nama_kelas}
                        </Link>
                        {cls.tingkat && (
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[13px] font-semibold text-slate-600 dark:text-slate-300">
                            Tingkat {cls.tingkat}
                          </span>
                        )}
                      </div>
                      <p className="text-[13px] font-medium text-slate-600 dark:text-slate-400 line-clamp-2 mt-0.5">
                        {cls.mata_pelajaran}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <span className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-200/70 dark:border-blue-900 text-[13px] font-semibold tracking-[0.04em] text-blue-700 dark:text-blue-300">
                        {cls.jp_per_minggu ?? 2} JP
                      </span>
                      <button
                        type="button"
                        onClick={() => openEditModal(cls)}
                        aria-label={`Edit kelas ${cls.nama_kelas}`}
                        title="Edit Kelas"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
                      >
                        <Pencil className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteClass(cls)}
                        aria-label={`Hapus kelas ${cls.nama_kelas}`}
                        title="Hapus Kelas"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Schedule strip */}
                  <div className="rounded-xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/70 px-3 py-2 flex items-center gap-2 text-[13px]">
                    <Clock className="size-3.5 text-blue-600 shrink-0" />
                    {scheduleSummary ? (
                      <span className="num font-semibold text-slate-700 dark:text-slate-200 truncate">
                        {scheduleSummary}
                        {classSchedules.length > 2 ? ` (+${classSchedules.length - 2})` : ""}
                      </span>
                    ) : (
                      <Link
                        href="/jadwal-saya"
                        className="text-slate-600 dark:text-slate-400 hover:text-blue-600 font-medium truncate"
                      >
                        Belum ada jadwal • Atur jadwal →
                      </Link>
                    )}
                  </div>

                  {/* Materi & Pertemuan pill strip */}
                  <div className="grid grid-cols-2 gap-2 text-[13px]">
                    <div className="rounded-xl bg-slate-50/60 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 px-3 py-1.5 flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                      <BookOpen className="size-3.5 text-blue-600 shrink-0" />
                      <span className="num font-bold">{classMaterialsCount}</span>
                      <span className="truncate">Materi</span>
                    </div>
                    <div className="rounded-xl bg-slate-50/60 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 px-3 py-1.5 flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                      <Layers className="size-3.5 text-indigo-600 shrink-0" />
                      <span className="num font-bold">{classSessionsCount}</span>
                      <span className="truncate">Pertemuan</span>
                    </div>
                  </div>
                </div>

                {/* Card Bottom: Avatars + Student Count + Masuk Kelas CTA */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      {classStudents.length > 0 ? (
                        <div className="flex -space-x-1.5 overflow-hidden shrink-0">
                          {previewStudents.map((st, idx) => (
                            <span
                              key={st.id}
                              className={`inline-flex h-6 w-6 items-center justify-center rounded-full ring-2 ring-white dark:ring-slate-900 text-[13px] font-bold ${
                                AVATAR_TONES[idx % AVATAR_TONES.length]
                              }`}
                            >
                              {getInitials(st.nama_lengkap)}
                            </span>
                          ))}
                          {extraCount > 0 && (
                            <span className="inline-flex h-6 px-1.5 items-center justify-center rounded-full bg-slate-200 dark:bg-slate-700 ring-2 ring-white dark:ring-slate-900 text-[13px] num font-bold text-slate-700 dark:text-slate-200">
                              +{extraCount}
                            </span>
                          )}
                        </div>
                      ) : (
                        <Users className="size-4 text-slate-500 shrink-0" />
                      )}
                      <span className="text-[13px] font-semibold text-slate-800 dark:text-slate-200">
                        <span className="num font-bold">{classStudents.length}</span> Siswa
                      </span>
                    </div>
                    {teacherName && (
                      <p className="text-[13px] text-slate-600 dark:text-slate-400 line-clamp-1">
                        {teacherName}
                      </p>
                    )}
                  </div>

                  <Link
                    href={`/kelas-saya/${cls.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-blue-600 dark:hover:bg-blue-500 dark:hover:text-white px-3.5 py-2 text-[13px] font-semibold shadow-2xs transition-colors shrink-0"
                  >
                    <span>Masuk Kelas</span>
                    <ArrowUpRight className="size-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Buat / Edit Kelas Baru */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="class-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto"
        >
          <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4 my-auto">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="size-8 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                  {editingClass ? <Pencil className="size-4" /> : <Plus className="size-4" />}
                </div>
                <h2
                  id="class-modal-title"
                  className="text-lg font-semibold text-slate-900 dark:text-white"
                >
                  {editingClass ? `Edit Kelas: ${editingClass.nama_kelas}` : "Buat Kelas Baru"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                disabled={isSavingClass}
                aria-label="Tutup modal kelas"
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            {modalError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[13px] text-rose-800"
              >
                <AlertCircle className="size-4 shrink-0 text-rose-600" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleSaveClass} className="space-y-3.5">
              <div>
                <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Nama Kelas / Rombel
                </label>
                <Input
                  value={formNamaKelas}
                  onChange={(e) => setFormNamaKelas(e.target.value)}
                  placeholder="Contoh: X TO 1 atau X IPA 1"
                  required
                  autoFocus
                  inputSize="default"
                />
              </div>

              <div>
                <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Mata Pelajaran
                </label>
                <Input
                  value={formMapel}
                  onChange={(e) => setFormMapel(e.target.value)}
                  placeholder="Contoh: KKA (Koding & Kecerdasan Artifisial)"
                  required
                  inputSize="default"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Tingkat (Opsional)
                  </label>
                  <Input
                    value={formTingkat}
                    onChange={(e) => setFormTingkat(e.target.value)}
                    placeholder="cth: X / 10 / VII"
                    inputSize="default"
                  />
                </div>
                <div>
                  <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Tahun Ajaran
                  </label>
                  <Input
                    value={formTahunAjaran}
                    onChange={(e) => setFormTahunAjaran(e.target.value)}
                    placeholder="2026/2027"
                    inputSize="default"
                    className="num"
                  />
                </div>
              </div>

              <JpDurationInputs
                jpPerMinggu={formJp}
                menitPerJp={formMenit}
                onJpChange={setFormJp}
                onMenitChange={setFormMenit}
                disabled={isSavingClass}
                idPrefix="modal-class"
              />

              <div className="flex items-center justify-between gap-2 pt-2">
                {!editingClass && (
                  <Link
                    href="/jadwal-saya"
                    className="inline-flex items-center gap-1 text-[13px] font-semibold text-blue-600 hover:underline"
                  >
                    <Calendar className="size-3.5" />
                    <span>Atur Jadwal Nanti</span>
                  </Link>
                )}
                <div className="flex items-center gap-2 ml-auto">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isSavingClass}
                    onClick={() => setIsModalOpen(false)}
                  >
                    Batal
                  </Button>
                  <Button type="submit" variant="cobalt" isLoading={isSavingClass}>
                    {editingClass ? "Simpan Perubahan" : "Simpan Kelas Baru"}
                  </Button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
