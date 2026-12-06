"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowUpRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  School,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useWorkspaceToast } from "@/components/ui/workspace-toast";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { revalidateWorkspaceRoutes } from "@/app/actions/workspace";
import {
  getDefaultMinutesPerJp,
  validateClassInput,
  validateStudentInput,
  type ClassSummaryRow,
  type StudentSummaryRow,
} from "@/lib/teacher/classes";
import { JpDurationInputs } from "./JpDurationInputs";

export interface ClassesManagerProps {
  teacherId: string;
  schoolId: string | null;
  schoolJenjang?: string | null;
  initialClasses: ClassSummaryRow[];
  initialStudents: StudentSummaryRow[];
  initialQuery?: string;
}

export function ClassesManager({
  teacherId,
  schoolId,
  schoolJenjang,
  initialClasses,
  initialStudents,
  initialQuery = "",
}: ClassesManagerProps) {
  const defaultMenit = getDefaultMinutesPerJp(schoolJenjang);
  const router = useRouter();
  const toast = useWorkspaceToast();
  const [classes, setClasses] = React.useState<ClassSummaryRow[]>(initialClasses);
  const [students, setStudents] = React.useState<StudentSummaryRow[]>(initialStudents);
  const [selectedClassId, setSelectedClassId] = React.useState<string>(
    initialClasses[0]?.id ?? ""
  );
  const [searchTerm, setSearchTerm] = React.useState(initialQuery);

  const [namaKelas, setNamaKelas] = React.useState("");
  const [mataPelajaran, setMataPelajaran] = React.useState("");
  const [tingkat, setTingkat] = React.useState("");
  const [tahunAjaran, setTahunAjaran] = React.useState("2026/2027");
  const [jpPerMinggu, setJpPerMinggu] = React.useState<number>(2);
  const [menitPerJp, setMenitPerJp] = React.useState<number>(defaultMenit);
  const [isCreatingClass, setIsCreatingClass] = React.useState(false);

  const [editingClass, setEditingClass] = React.useState<ClassSummaryRow | null>(null);
  const [editNamaKelas, setEditNamaKelas] = React.useState("");
  const [editMataPelajaran, setEditMataPelajaran] = React.useState("");
  const [editTingkat, setEditTingkat] = React.useState("");
  const [editTahunAjaran, setEditTahunAjaran] = React.useState("2026/2027");
  const [editJpPerMinggu, setEditJpPerMinggu] = React.useState<number>(2);
  const [editMenitPerJp, setEditMenitPerJp] = React.useState<number>(defaultMenit);
  const [isUpdatingClass, setIsUpdatingClass] = React.useState(false);
  const [editErrorMessage, setEditErrorMessage] = React.useState<string | null>(null);

  const [studentName, setStudentName] = React.useState("");
  const [studentNisn, setStudentNisn] = React.useState("");
  const [studentGender, setStudentGender] = React.useState<"L" | "P">("L");
  const [isAddingStudent, setIsAddingStudent] = React.useState(false);

  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [recentlyCreatedClassId, setRecentlyCreatedClassId] = React.useState<string | null>(null);

  const filteredClasses = React.useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return classes;
    return classes.filter(
      (c) =>
        c.nama_kelas.toLowerCase().includes(q) ||
        c.mata_pelajaran.toLowerCase().includes(q)
    );
  }, [classes, searchTerm]);

  const activeClass =
    classes.find((c) => c.id === selectedClassId) ?? filteredClasses[0] ?? null;

  const studentsInActiveClass = React.useMemo(() => {
    if (!activeClass) return [];
    return students.filter((s) => s.class_id === activeClass.id);
  }, [students, activeClass]);

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const check = validateClassInput({
      namaKelas,
      mataPelajaran,
      tingkat,
      tahunAjaran,
      jpPerMinggu,
      menitPerJp,
    });
    if (!check.valid) {
      setErrorMessage(check.error);
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setErrorMessage("Supabase belum dikonfigurasi.");
      return;
    }

    setIsCreatingClass(true);
    try {
      const { data, error } = await supabase
        .from("classes")
        .insert({
          teacher_id: teacherId,
          school_id: schoolId,
          nama_kelas: namaKelas.trim(),
          mata_pelajaran: mataPelajaran.trim(),
          tingkat: tingkat.trim() || null,
          tahun_ajaran: tahunAjaran.trim() || "2026/2027",
          jp_per_minggu: jpPerMinggu,
          menit_per_jp: menitPerJp,
        })
        .select(
          "id, nama_kelas, mata_pelajaran, tingkat, tahun_ajaran, jp_per_minggu, menit_per_jp, created_at"
        )
        .single();

      if (error || !data) {
        const msg = error?.message || "Gagal menambahkan kelas.";
        setErrorMessage(msg);
        toast.error("Gagal menyimpan kelas", msg);
        return;
      }

      const created = data as ClassSummaryRow;
      setClasses((prev) => [created, ...prev]);
      setSelectedClassId(created.id);
      setRecentlyCreatedClassId(created.id);
      setNamaKelas("");
      setMataPelajaran("");
      setTingkat("");
      setJpPerMinggu(2);
      setMenitPerJp(defaultMenit);
      toast.success(
        `Kelas "${created.nama_kelas}" berhasil ditambahkan`,
        `Mapel ${created.mata_pelajaran} (${created.jp_per_minggu ?? jpPerMinggu} JP • ${
          created.menit_per_jp ?? menitPerJp
        } mnt/JP) siap dikelola.`
      );
      await revalidateWorkspaceRoutes();
      router.refresh();
    } finally {
      setIsCreatingClass(false);
    }
  };

  const openEditClassModal = (cls: ClassSummaryRow) => {
    setEditErrorMessage(null);
    setEditingClass(cls);
    setEditNamaKelas(cls.nama_kelas);
    setEditMataPelajaran(cls.mata_pelajaran);
    setEditTingkat(cls.tingkat || "");
    setEditTahunAjaran(cls.tahun_ajaran || "2026/2027");
    setEditJpPerMinggu(cls.jp_per_minggu ?? 2);
    setEditMenitPerJp(cls.menit_per_jp ?? defaultMenit);
  };

  const handleUpdateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClass) return;
    setEditErrorMessage(null);

    const check = validateClassInput({
      namaKelas: editNamaKelas,
      mataPelajaran: editMataPelajaran,
      tingkat: editTingkat,
      tahunAjaran: editTahunAjaran,
      jpPerMinggu: editJpPerMinggu,
      menitPerJp: editMenitPerJp,
    });
    if (!check.valid) {
      setEditErrorMessage(check.error);
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setEditErrorMessage("Supabase belum dikonfigurasi.");
      return;
    }

    setIsUpdatingClass(true);
    try {
      const { data, error } = await supabase
        .from("classes")
        .update({
          nama_kelas: editNamaKelas.trim(),
          mata_pelajaran: editMataPelajaran.trim(),
          tingkat: editTingkat.trim() || null,
          tahun_ajaran: editTahunAjaran.trim() || "2026/2027",
          jp_per_minggu: editJpPerMinggu,
          menit_per_jp: editMenitPerJp,
        })
        .eq("id", editingClass.id)
        .eq("teacher_id", teacherId)
        .select(
          "id, nama_kelas, mata_pelajaran, tingkat, tahun_ajaran, jp_per_minggu, menit_per_jp, created_at"
        )
        .single();

      if (error || !data) {
        setEditErrorMessage(error?.message || "Gagal memperbarui kelas.");
        return;
      }

      const updated = data as ClassSummaryRow;
      setClasses((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setEditingClass(null);
      toast.success(
        `Perubahan kelas "${updated.nama_kelas}" disimpan`,
        `${updated.mata_pelajaran} (${updated.jp_per_minggu ?? 2} JP • ${
          updated.menit_per_jp ?? defaultMenit
        } mnt/JP).`
      );
      await revalidateWorkspaceRoutes();
      router.refresh();
    } finally {
      setIsUpdatingClass(false);
    }
  };

  const handleDeleteClass = async (classId: string) => {
    setErrorMessage(null);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const { error } = await supabase
      .from("classes")
      .delete()
      .eq("id", classId)
      .eq("teacher_id", teacherId);

    if (error) {
      const msg = error.message || "Gagal menghapus kelas.";
      setErrorMessage(msg);
      toast.error("Gagal menghapus kelas", msg);
      return;
    }

    const deletedClass = classes.find((c) => c.id === classId);
    setClasses((prev) => {
      const next = prev.filter((c) => c.id !== classId);
      if (selectedClassId === classId) {
        setSelectedClassId(next[0]?.id ?? "");
      }
      return next;
    });
    if (recentlyCreatedClassId === classId) setRecentlyCreatedClassId(null);
    setStudents((prev) => prev.filter((s) => s.class_id !== classId));
    toast.info(
      `Kelas "${deletedClass?.nama_kelas || ""}" dihapus`,
      "Data kelas beserta daftar siswanya telah dihapus."
    );
    await revalidateWorkspaceRoutes();
    router.refresh();
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClass) return;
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
          class_id: activeClass.id,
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
        `Siswa "${added.nama_lengkap}" berhasil ditambahkan`,
        `Terdaftar di kelas ${activeClass.nama_kelas} (${activeClass.mata_pelajaran}).`
      );
      await revalidateWorkspaceRoutes();
      router.refresh();
    } finally {
      setIsAddingStudent(false);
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
      const msg = error.message || "Gagal menghapus siswa.";
      setErrorMessage(msg);
      toast.error("Gagal menghapus siswa", msg);
      return;
    }

    const removed = students.find((s) => s.id === studentId);
    setStudents((prev) => prev.filter((s) => s.id !== studentId));
    toast.info(
      `Siswa "${removed?.nama_lengkap || ""}" dihapus`,
      `Dihapus dari daftar kelas ${activeClass?.nama_kelas || "ini"}.`
    );
    await revalidateWorkspaceRoutes();
    router.refresh();
  };

  return (
    <div className="max-w-7xl mx-auto py-4 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Kelas Saya &amp; Daftar Siswa
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Kelola rombel dan siswa Anda. Setiap perubahan langsung memperbarui metrik Dashboard Guru.
          </p>
        </div>

        <div className="w-full sm:w-64">
          <Input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter kelas atau mapel..."
            inputSize="default"
          />
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <AlertCircle className="size-4 shrink-0 text-rose-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Buat Kelas + Daftar Kelas */}
        <div className="lg:col-span-5 space-y-5">
          <form
            onSubmit={handleCreateClass}
            className="rounded-[24px] bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-3.5"
          >
            <div className="flex items-center gap-2">
              <div className="size-8 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                <Plus className="size-4" />
              </div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Buat Kelas Baru
              </h2>
            </div>

            <div className="space-y-2.5">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Nama Kelas / Rombel
                </label>
                <Input
                  value={namaKelas}
                  onChange={(e) => setNamaKelas(e.target.value)}
                  placeholder="Contoh: X IPA 1"
                  required
                  inputSize="default"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Mata Pelajaran
                </label>
                <Input
                  value={mataPelajaran}
                  onChange={(e) => setMataPelajaran(e.target.value)}
                  placeholder="Contoh: Matematika Wajib"
                  required
                  inputSize="default"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Tingkat (Opsional)
                  </label>
                  <Input
                    value={tingkat}
                    onChange={(e) => setTingkat(e.target.value)}
                    placeholder="cth: X / VII"
                    inputSize="default"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Tahun Ajaran
                  </label>
                  <Input
                    value={tahunAjaran}
                    onChange={(e) => setTahunAjaran(e.target.value)}
                    placeholder="2026/2027"
                    inputSize="default"
                  />
                </div>
              </div>

              <JpDurationInputs
                jpPerMinggu={jpPerMinggu}
                menitPerJp={menitPerJp}
                onJpChange={setJpPerMinggu}
                onMenitChange={setMenitPerJp}
                disabled={isCreatingClass}
                idPrefix="create-class"
              />
            </div>

            <Button
              type="submit"
              variant="cobalt"
              isLoading={isCreatingClass}
              className="w-full"
            >
              Simpan Kelas Baru
            </Button>
          </form>

          <div className="rounded-[24px] bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-3">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Daftar Kelas ({filteredClasses.length})
            </h2>

            {filteredClasses.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-6 text-center text-xs text-slate-500">
                Belum ada kelas. Gunakan formulir di atas untuk membuat kelas pertama Anda.
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredClasses.map((cls) => {
                  const isSelected = activeClass?.id === cls.id;
                  const count = students.filter((s) => s.class_id === cls.id).length;
                  return (
                    <div
                      key={cls.id}
                      onClick={() => setSelectedClassId(cls.id)}
                      className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        isSelected
                          ? "bg-blue-50/90 dark:bg-blue-950/50 border-blue-500 shadow-xs"
                          : "bg-slate-50/70 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-700 hover:border-blue-300"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <School className="size-4 text-blue-600 shrink-0" />
                          <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {cls.nama_kelas}
                          </p>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 truncate mt-0.5 flex items-center gap-1.5">
                          <BookOpen className="size-3 shrink-0" />
                          <span>{cls.mata_pelajaran}</span>
                          <span>•</span>
                          <span>{cls.jp_per_minggu ?? 2} JP ({cls.menit_per_jp ?? 45}m)</span>
                          <span>•</span>
                          <span>{count} Siswa</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditClassModal(cls);
                          }}
                          aria-label={`Edit kelas ${cls.nama_kelas}`}
                          title="Edit Kelas"
                          className="p-2 rounded-xl text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
                        >
                          <Pencil className="size-4" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteClass(cls.id);
                          }}
                          aria-label={`Hapus kelas ${cls.nama_kelas}`}
                          title="Hapus Kelas"
                          className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Detail Siswa di Kelas Terpilih */}
        <div className="lg:col-span-7 rounded-[24px] bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-5">
          {activeClass ? (
            <>
              {recentlyCreatedClassId === activeClass.id && (
                <div
                  role="status"
                  className="rounded-2xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/80 dark:bg-emerald-950/30 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
                >
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="size-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <p className="font-bold text-emerald-900 dark:text-emerald-200">
                        Kelas &ldquo;{activeClass.nama_kelas}&rdquo; berhasil disimpan!
                      </p>
                      <p className="text-emerald-800/90 dark:text-emerald-300/90">
                        Anda bisa menambahkan daftar siswa di bawah ini (opsional), atau langsung atur jadwal mengajarnya.
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/jadwal-saya"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 text-[11px] font-bold shrink-0 self-start sm:self-center"
                  >
                    <Calendar className="size-3.5" />
                    <span>Atur Jadwal</span>
                  </Link>
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
                    {activeClass.mata_pelajaran}
                  </span>
                  <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    Kelola Siswa • {activeClass.nama_kelas}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Masukkan nama siswa satu per satu di bawah ini (dapat diisi atau dilengkapi kapan saja).
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1 text-xs font-bold text-slate-700 dark:text-slate-300">
                    <Users className="size-3.5 text-blue-600" />
                    {studentsInActiveClass.length} Siswa
                  </span>
                  <Link
                    href={`/kelas-saya/${activeClass.id}`}
                    className="inline-flex items-center gap-1 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 text-xs font-bold shadow-xs transition-colors"
                  >
                    <span>Buka Kelas</span>
                    <ArrowUpRight className="size-3.5" />
                  </Link>
                </div>
              </div>

              <form onSubmit={handleAddStudent} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <div className="sm:col-span-7">
                    <Input
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      placeholder="Nama Lengkap Siswa"
                      required
                      inputSize="default"
                    />
                  </div>
                  <div className="sm:col-span-5">
                    <Input
                      value={studentNisn}
                      onChange={(e) => setStudentNisn(e.target.value)}
                      placeholder="NISN (Opsional)"
                      inputSize="default"
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                      Jenis Kelamin:
                    </span>
                    <div
                      role="group"
                      aria-label="Jenis Kelamin Siswa"
                      className="inline-grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700"
                    >
                      <button
                        type="button"
                        aria-pressed={studentGender === "L"}
                        onClick={() => setStudentGender("L")}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          studentGender === "L"
                            ? "bg-white dark:bg-slate-900 text-[#2563EB] dark:text-blue-400 shadow-2xs"
                            : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                        }`}
                      >
                        Laki-laki
                      </button>
                      <button
                        type="button"
                        aria-pressed={studentGender === "P"}
                        onClick={() => setStudentGender("P")}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          studentGender === "P"
                            ? "bg-white dark:bg-slate-900 text-[#2563EB] dark:text-blue-400 shadow-2xs"
                            : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                        }`}
                      >
                        Perempuan
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isAddingStudent}
                    className="h-10 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 shadow-xs shrink-0"
                  >
                    {isAddingStudent ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <>
                        <UserPlus className="size-3.5" />
                        <span>Tambah Siswa</span>
                      </>
                    )}
                  </button>
                </div>
              </form>

              {studentsInActiveClass.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-8 text-center text-sm text-slate-500">
                  Belum ada siswa di kelas {activeClass.nama_kelas}. Tambahkan siswa lewat formulir
                  di atas.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
                  {studentsInActiveClass.map((student, idx) => (
                    <div
                      key={student.id}
                      className="flex items-center justify-between gap-3 px-4 py-3 bg-white dark:bg-slate-900/50 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="size-7 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-bold flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {student.nama_lengkap}
                          </p>
                          <p className="text-xs text-slate-500">
                            {student.jenis_kelamin === "P" ? "Perempuan" : "Laki-laki"}
                            {student.nisn ? ` • NISN: ${student.nisn}` : ""}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteStudent(student.id)}
                        aria-label={`Hapus ${student.nama_lengkap}`}
                        className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="py-12 text-center space-y-2">
              <School className="size-10 text-slate-400 mx-auto" />
              <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                Pilih atau Buat Kelas Terlebih Dahulu
              </p>
              <p className="text-xs text-slate-500">
                Setelah membuat kelas di panel kiri, Anda dapat menambahkan daftar siswa di sini.
              </p>
            </div>
          )}
        </div>
      </div>

      {editingClass && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-class-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
          onClick={() => !isUpdatingClass && setEditingClass(null)}
        >
          <div
            className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <h2
                  id="edit-class-modal-title"
                  className="font-display text-lg font-bold text-slate-900 dark:text-white"
                >
                  Edit Data Kelas
                </h2>
                <p className="text-xs text-slate-500">
                  Perbarui nama kelas, mata pelajaran, beban JP, dan durasi per JP.
                </p>
              </div>
              <button
                type="button"
                disabled={isUpdatingClass}
                onClick={() => setEditingClass(null)}
                aria-label="Tutup dialog edit kelas"
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateClass} className="p-5 space-y-3.5">
              {editErrorMessage && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
                >
                  <AlertCircle className="size-4 shrink-0 text-rose-600" />
                  <span>{editErrorMessage}</span>
                </div>
              )}

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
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
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Mata Pelajaran
                </label>
                <Input
                  value={editMataPelajaran}
                  onChange={(e) => setEditMataPelajaran(e.target.value)}
                  required
                  inputSize="default"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Tingkat (Opsional)
                  </label>
                  <Input
                    value={editTingkat}
                    onChange={(e) => setEditTingkat(e.target.value)}
                    placeholder="cth: X / VII / 4"
                    inputSize="default"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Tahun Ajaran
                  </label>
                  <Input
                    value={editTahunAjaran}
                    onChange={(e) => setEditTahunAjaran(e.target.value)}
                    placeholder="2026/2027"
                    inputSize="default"
                  />
                </div>
              </div>

              <JpDurationInputs
                jpPerMinggu={editJpPerMinggu}
                menitPerJp={editMenitPerJp}
                onJpChange={setEditJpPerMinggu}
                onMenitChange={setEditMenitPerJp}
                disabled={isUpdatingClass}
                idPrefix="edit-class"
              />

              <div className="pt-2 flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isUpdatingClass}
                  onClick={() => setEditingClass(null)}
                >
                  Batal
                </Button>
                <Button type="submit" variant="cobalt" size="sm" isLoading={isUpdatingClass}>
                  Simpan Perubahan
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
