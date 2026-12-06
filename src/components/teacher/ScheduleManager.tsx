"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Calendar,
  Clock,
  MapPin,
  Pencil,
  Plus,
  School,
  Trash2,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { revalidateWorkspaceRoutes } from "@/app/actions/workspace";
import type { ClassSummaryRow } from "@/lib/teacher/classes";
import {
  HARI_LABELS,
  HARI_OPTIONS,
  calculateEndTime,
  checkScheduleConflict,
  formatJamKeLabel,
  parseHHMMToMinutes,
  validateScheduleInput,
  type HariBelajar,
  type TeachingScheduleRow,
} from "@/lib/teacher/schedules";

export interface ScheduleManagerProps {
  teacherId: string;
  classes: ClassSummaryRow[];
  initialSchedules: TeachingScheduleRow[];
}

export function ScheduleManager({
  teacherId,
  classes,
  initialSchedules,
}: ScheduleManagerProps) {
  const router = useRouter();
  const [schedules, setSchedules] = React.useState<TeachingScheduleRow[]>(initialSchedules);
  const [selectedDayFilter, setSelectedDayFilter] = React.useState<"ALL" | HariBelajar>("ALL");

  const firstClass = classes[0] ?? null;
  const initialJp = Math.max(1, Math.min(12, firstClass?.jp_per_minggu ?? 2));
  const initialMenit = firstClass?.menit_per_jp ?? 45;

  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [classId, setClassId] = React.useState<string>(firstClass?.id ?? "");
  const [hari, setHari] = React.useState<HariBelajar>("SENIN");
  const [jamKeMulai, setJamKeMulai] = React.useState<number>(1);
  const [jamKeSelesai, setJamKeSelesai] = React.useState<number>(initialJp);
  const [jamMulai, setJamMulai] = React.useState<string>("07:30");
  const [jamSelesai, setJamSelesai] = React.useState<string>(
    calculateEndTime("07:30", initialJp, initialMenit)
  );
  const [ruangan, setRuangan] = React.useState<string>("");
  const [isSaving, setIsSaving] = React.useState<boolean>(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const classMap = React.useMemo(() => new Map(classes.map((c) => [c.id, c])), [classes]);
  const activeClass = classMap.get(classId) ?? null;

  const recomputeEndTime = (
    targetClassId: string,
    startTime: string,
    jpStart: number,
    jpEnd: number
  ) => {
    const cls = classMap.get(targetClassId);
    const menitPerJp = cls?.menit_per_jp ?? 45;
    const count = Math.max(1, jpEnd - jpStart + 1);
    return calculateEndTime(startTime, count, menitPerJp);
  };

  const handleClassChange = (nextClassId: string) => {
    setClassId(nextClassId);
    const cls = classMap.get(nextClassId);
    const nextCount = Math.max(1, Math.min(12, cls?.jp_per_minggu ?? 2));
    const nextEndJp = Math.min(15, jamKeMulai + nextCount - 1);
    setJamKeSelesai(nextEndJp);
    setJamSelesai(recomputeEndTime(nextClassId, jamMulai, jamKeMulai, nextEndJp));
  };

  const handleJamKeMulaiChange = (nextStart: number) => {
    const clamped = Math.max(1, Math.min(15, nextStart));
    setJamKeMulai(clamped);
    const nextEnd = Math.max(clamped, jamKeSelesai);
    setJamKeSelesai(nextEnd);
    setJamSelesai(recomputeEndTime(classId, jamMulai, clamped, nextEnd));
  };

  const handleJamKeSelesaiChange = (nextEnd: number) => {
    const clamped = Math.max(jamKeMulai, Math.min(15, nextEnd));
    setJamKeSelesai(clamped);
    setJamSelesai(recomputeEndTime(classId, jamMulai, jamKeMulai, clamped));
  };

  const handleJamMulaiChange = (nextTime: string) => {
    setJamMulai(nextTime);
    setJamSelesai(recomputeEndTime(classId, nextTime, jamKeMulai, jamKeSelesai));
  };

  const resetForm = () => {
    const fallbackClass = classes[0] ?? null;
    const jp = Math.max(1, Math.min(12, fallbackClass?.jp_per_minggu ?? 2));
    setEditingId(null);
    setClassId(fallbackClass?.id ?? "");
    setHari("SENIN");
    setJamKeMulai(1);
    setJamKeSelesai(jp);
    setJamMulai("07:30");
    setJamSelesai(
      calculateEndTime("07:30", jp, fallbackClass?.menit_per_jp ?? 45)
    );
    setRuangan("");
    setErrorMessage(null);
  };

  const startEdit = (item: TeachingScheduleRow) => {
    setErrorMessage(null);
    setEditingId(item.id);
    setClassId(item.class_id);
    setHari(item.hari);
    setJamKeMulai(item.jam_ke_mulai);
    setJamKeSelesai(item.jam_ke_selesai);
    setJamMulai(item.jam_mulai);
    setJamSelesai(item.jam_selesai);
    setRuangan(item.ruangan || "");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const validation = validateScheduleInput({
      classId,
      hari,
      jamKeMulai,
      jamKeSelesai,
      jamMulai,
      jamSelesai,
      ruangan,
    });

    if (!validation.valid) {
      setErrorMessage(validation.error);
      return;
    }

    const conflict = checkScheduleConflict(
      schedules,
      { hari, jamMulai, jamSelesai },
      editingId
    );
    if (conflict) {
      const conflictClass = classMap.get(conflict.class_id);
      setErrorMessage(
        `Bentrok di hari ${HARI_LABELS[hari]} dengan ${
          conflictClass ? conflictClass.nama_kelas : "jadwal lain"
        } (${conflict.jam_mulai}–${conflict.jam_selesai} WIB).`
      );
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setErrorMessage("Supabase belum dikonfigurasi.");
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        teacher_id: teacherId,
        class_id: classId,
        hari,
        jam_ke_mulai: jamKeMulai,
        jam_ke_selesai: jamKeSelesai,
        jam_mulai: jamMulai,
        jam_selesai: jamSelesai,
        ruangan: ruangan.trim() || null,
      };

      if (editingId) {
        const { data, error } = await supabase
          .from("teaching_schedules")
          .update(payload)
          .eq("id", editingId)
          .eq("teacher_id", teacherId)
          .select(
            "id, class_id, hari, jam_ke_mulai, jam_ke_selesai, jam_mulai, jam_selesai, ruangan, catatan, created_at"
          )
          .single();

        if (error || !data) {
          setErrorMessage(error?.message || "Gagal memperbarui jadwal.");
          return;
        }

        const updated = data as TeachingScheduleRow;
        setSchedules((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      } else {
        const { data, error } = await supabase
          .from("teaching_schedules")
          .insert(payload)
          .select(
            "id, class_id, hari, jam_ke_mulai, jam_ke_selesai, jam_mulai, jam_selesai, ruangan, catatan, created_at"
          )
          .single();

        if (error || !data) {
          setErrorMessage(error?.message || "Gagal menyimpan jadwal.");
          return;
        }

        const created = data as TeachingScheduleRow;
        setSchedules((prev) => [...prev, created]);
      }

      resetForm();
      await revalidateWorkspaceRoutes();
      router.refresh();
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setErrorMessage(null);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const { error } = await supabase
      .from("teaching_schedules")
      .delete()
      .eq("id", id)
      .eq("teacher_id", teacherId);

    if (error) {
      setErrorMessage(error.message || "Gagal menghapus jadwal.");
      return;
    }

    setSchedules((prev) => prev.filter((item) => item.id !== id));
    if (editingId === id) {
      resetForm();
    }
    await revalidateWorkspaceRoutes();
    router.refresh();
  };

  const dayCounts = React.useMemo(() => {
    const counts = new Map<HariBelajar, number>();
    for (const s of schedules) {
      counts.set(s.hari, (counts.get(s.hari) ?? 0) + 1);
    }
    return counts;
  }, [schedules]);

  const dayOrderMap = React.useMemo(
    () =>
      new Map<HariBelajar, number>([
        ["SENIN", 1],
        ["SELASA", 2],
        ["RABU", 3],
        ["KAMIS", 4],
        ["JUMAT", 5],
        ["SABTU", 6],
        ["MINGGU", 7],
      ]),
    []
  );

  const visibleSchedules = React.useMemo(() => {
    const filtered =
      selectedDayFilter === "ALL"
        ? schedules
        : schedules.filter((s) => s.hari === selectedDayFilter);

    return [...filtered].sort((a, b) => {
      const dayDiff = (dayOrderMap.get(a.hari) ?? 9) - (dayOrderMap.get(b.hari) ?? 9);
      if (dayDiff !== 0) return dayDiff;
      return a.jam_mulai.localeCompare(b.jam_mulai);
    });
  }, [schedules, selectedDayFilter, dayOrderMap]);

  const previewDuration = Math.max(
    0,
    parseHHMMToMinutes(jamSelesai) - parseHHMMToMinutes(jamMulai)
  );
  const previewJp = Math.max(1, jamKeSelesai - jamKeMulai + 1);

  if (classes.length === 0) {
    return (
      <div className="max-w-4xl mx-auto py-8">
        <div className="rounded-3xl border border-dashed border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 p-10 text-center space-y-3">
          <School className="size-10 text-blue-600 mx-auto" />
          <h1 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
            Buat Kelas Terlebih Dahulu
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            Sebelum mengatur jadwal hari dan jam mengajar, silakan buat minimal satu kelas di menu Kelas Saya.
          </p>
          <div className="pt-2">
            <Link
              href="/kelas-saya"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 text-xs font-bold shadow-sm"
            >
              <Plus className="size-4" />
              <span>Buka Kelas Saya</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto py-4 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Jadwal Mengajar Guru
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Atur hari, jam ke-berapa, dan waktu mengajar per kelas agar Dashboard tampil langsung setiap hari.
          </p>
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
        {/* Form Tambah / Edit Jadwal */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-[24px] bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="size-8 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                {editingId ? <Pencil className="size-4" /> : <Plus className="size-4" />}
              </div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {editingId ? "Edit Jadwal Mengajar" : "Tambah Jadwal Mengajar"}
              </h2>
            </div>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
              >
                <X className="size-3.5" />
                <span>Batal</span>
              </button>
            )}
          </div>

          <div className="space-y-3">
            <div>
              <label
                htmlFor="schedule-class"
                className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1"
              >
                Pilih Kelas
              </label>
              <select
                id="schedule-class"
                value={classId}
                onChange={(e) => handleClassChange(e.target.value)}
                disabled={isSaving}
                className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              >
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.nama_kelas} — {cls.mata_pelajaran} ({cls.jp_per_minggu ?? 2} JP •{" "}
                    {cls.menit_per_jp ?? 45}m)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">
                Hari Mengajar
              </span>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {HARI_OPTIONS.map((opt) => {
                  const active = hari === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={isSaving}
                      onClick={() => setHari(opt.value)}
                      className={`py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        active
                          ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                          : "bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-300"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="jam-ke-mulai"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1"
                >
                  Dari Jam Ke-
                </label>
                <select
                  id="jam-ke-mulai"
                  value={jamKeMulai}
                  disabled={isSaving}
                  onChange={(e) => handleJamKeMulaiChange(Number(e.target.value))}
                  className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100"
                >
                  {Array.from({ length: 12 }, (_, idx) => idx + 1).map((n) => (
                    <option key={n} value={n}>
                      Jam ke-{n}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="jam-ke-selesai"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1"
                >
                  Sampai Jam Ke-
                </label>
                <select
                  id="jam-ke-selesai"
                  value={jamKeSelesai}
                  disabled={isSaving}
                  onChange={(e) => handleJamKeSelesaiChange(Number(e.target.value))}
                  className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100"
                >
                  {Array.from({ length: 12 }, (_, idx) => idx + 1)
                    .filter((n) => n >= jamKeMulai)
                    .map((n) => (
                      <option key={n} value={n}>
                        Jam ke-{n}
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="jam-mulai"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1"
                >
                  Jam Mulai (WIB)
                </label>
                <Input
                  id="jam-mulai"
                  type="time"
                  value={jamMulai}
                  disabled={isSaving}
                  onChange={(e) => handleJamMulaiChange(e.target.value)}
                  required
                  inputSize="default"
                />
              </div>
              <div>
                <label
                  htmlFor="jam-selesai"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1"
                >
                  Jam Selesai (WIB)
                </label>
                <Input
                  id="jam-selesai"
                  type="time"
                  value={jamSelesai}
                  disabled={isSaving}
                  onChange={(e) => setJamSelesai(e.target.value)}
                  required
                  inputSize="default"
                />
              </div>
            </div>

            <div className="rounded-xl bg-blue-50/75 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40 px-3 py-2 flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-300">
                Durasi sesi ({activeClass?.menit_per_jp ?? 45} mnt/JP):
              </span>
              <span className="font-bold text-blue-700 dark:text-blue-400">
                {previewJp} JP • {previewDuration > 0 ? `${previewDuration} menit` : "-"}
              </span>
            </div>

            <div>
              <label
                htmlFor="schedule-room"
                className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1"
              >
                Ruang / Lokasi (Opsional)
              </label>
              <Input
                id="schedule-room"
                value={ruangan}
                disabled={isSaving}
                onChange={(e) => setRuangan(e.target.value)}
                placeholder="cth: Ruang XI IPA 1 / Lab Komputer"
                inputSize="default"
              />
            </div>
          </div>

          <Button type="submit" variant="cobalt" isLoading={isSaving} className="w-full">
            {editingId ? "Simpan Perubahan Jadwal" : "Simpan Jadwal Mengajar"}
          </Button>
        </form>

        {/* Daftar Jadwal Mingguan */}
        <div className="lg:col-span-7 rounded-[24px] bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Daftar Jadwal Mingguan ({schedules.length})
              </h2>
              <p className="text-xs text-slate-500">
                Otomatis terhubung ke kotak Jadwal Mengajar di Dashboard Guru.
              </p>
            </div>
          </div>

          {/* Filter per Hari */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedDayFilter("ALL")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                selectedDayFilter === "ALL"
                  ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white"
                  : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
              }`}
            >
              Semua ({schedules.length})
            </button>
            {HARI_OPTIONS.map((opt) => {
              const count = dayCounts.get(opt.value) ?? 0;
              const active = selectedDayFilter === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setSelectedDayFilter(opt.value)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    active
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-300"
                  }`}
                >
                  {opt.label} ({count})
                </button>
              );
            })}
          </div>

          {visibleSchedules.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-8 text-center space-y-2">
              <Calendar className="size-9 text-slate-400 mx-auto" />
              <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                {selectedDayFilter === "ALL"
                  ? "Belum Ada Jadwal Mengajar"
                  : `Tidak Ada Jadwal di Hari ${HARI_LABELS[selectedDayFilter]}`}
              </p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Pilih kelas, hari, jam ke-berapa, dan pukul mulai di formulir sebelah kiri untuk menambahkan jadwal.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {visibleSchedules.map((item) => {
                const cls = classMap.get(item.class_id);
                const jpSesi = Math.max(1, item.jam_ke_selesai - item.jam_ke_mulai + 1);
                const menitSesi = Math.max(
                  1,
                  parseHHMMToMinutes(item.jam_selesai) - parseHHMMToMinutes(item.jam_mulai)
                );

                return (
                  <div
                    key={item.id}
                    className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      editingId === item.id
                        ? "bg-blue-50/90 dark:bg-blue-950/40 border-blue-500"
                        : "bg-white dark:bg-slate-900/60 border-slate-200/80 dark:border-slate-800 hover:border-blue-300"
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-blue-600 text-white text-[10px] font-bold uppercase tracking-wider">
                          {HARI_LABELS[item.hari]}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800 text-[10px] font-bold">
                          {formatJamKeLabel(item.jam_ke_mulai, item.jam_ke_selesai)}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-mono font-bold text-slate-700 dark:text-slate-300">
                          <Clock className="size-3.5 text-blue-600" />
                          {item.jam_mulai} – {item.jam_selesai} WIB
                        </span>
                        <span className="text-[11px] text-slate-500">
                          ({jpSesi} JP • {menitSesi} mnt)
                        </span>
                      </div>

                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {cls ? `${cls.nama_kelas} — ${cls.mata_pelajaran}` : "Kelas"}
                      </p>

                      {item.ruangan && (
                        <p className="text-xs text-slate-500 flex items-center gap-1">
                          <MapPin className="size-3.5 shrink-0" />
                          <span>{item.ruangan}</span>
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        aria-label={`Edit jadwal ${cls?.nama_kelas || ""}`}
                        title="Edit Jadwal"
                        className="p-2 rounded-xl text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
                      >
                        <Pencil className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        aria-label={`Hapus jadwal ${cls?.nama_kelas || ""}`}
                        title="Hapus Jadwal"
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
    </div>
  );
}
