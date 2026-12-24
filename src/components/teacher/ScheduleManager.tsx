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
import { useWorkspaceToast } from "@/components/ui/workspace-toast";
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
  validateScheduleDraftRows,
  validateScheduleInput,
  type HariBelajar,
  type ScheduleDraftSession,
  type TeachingScheduleRow,
} from "@/lib/teacher/schedules";
import { ScheduleSessionBuilder } from "@/components/teacher/ScheduleSessionBuilder";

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
  const toast = useWorkspaceToast();
  const [schedules, setSchedules] = React.useState<TeachingScheduleRow[]>(initialSchedules);
  const [selectedDayFilter, setSelectedDayFilter] = React.useState<"ALL" | HariBelajar>("ALL");

  const firstClass = classes[0] ?? null;
  const initialMenit = firstClass?.menit_per_jp ?? 45;

  const makeInitialDraft = (cls: ClassSummaryRow | null): ScheduleDraftSession[] => {
    const jp = Math.max(1, Math.min(12, cls?.jp_per_minggu ?? 2));
    const menit = cls?.menit_per_jp ?? 45;
    return [
      {
        hari: "SENIN",
        jamKeMulai: 1,
        jamKeSelesai: jp,
        jamMulai: "08:00",
        jamSelesai: calculateEndTime("08:00", jp, menit),
      },
    ];
  };

  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [classId, setClassId] = React.useState<string>(firstClass?.id ?? "");
  const [draftSessions, setDraftSessions] = React.useState<ScheduleDraftSession[]>(() =>
    makeInitialDraft(firstClass)
  );
  const [ruangan, setRuangan] = React.useState<string>("");
  const [isSaving, setIsSaving] = React.useState<boolean>(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const classMap = React.useMemo(() => new Map(classes.map((c) => [c.id, c])), [classes]);
  const activeClass = classMap.get(classId) ?? null;

  const handleClassChange = (nextClassId: string) => {
    setClassId(nextClassId);
    if (!editingId) {
      const nextCls = classMap.get(nextClassId) ?? null;
      const menit = nextCls?.menit_per_jp ?? 45;
      setDraftSessions((prev) =>
        prev.map((row) => ({
          ...row,
          jamSelesai: calculateEndTime(
            row.jamMulai,
            Math.max(1, row.jamKeSelesai - row.jamKeMulai + 1),
            menit
          ),
        }))
      );
    }
  };

  const resetForm = () => {
    const fallbackClass = classes[0] ?? null;
    setEditingId(null);
    setClassId(fallbackClass?.id ?? "");
    setDraftSessions(makeInitialDraft(fallbackClass));
    setRuangan("");
    setErrorMessage(null);
  };

  const startEdit = (item: TeachingScheduleRow) => {
    setErrorMessage(null);
    setEditingId(item.id);
    setClassId(item.class_id);
    setDraftSessions([
      {
        hari: item.hari,
        jamKeMulai: item.jam_ke_mulai,
        jamKeSelesai: item.jam_ke_selesai,
        jamMulai: item.jam_mulai,
        jamSelesai: item.jam_selesai,
      },
    ]);
    setRuangan(item.ruangan || "");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!classId.trim()) {
      setErrorMessage("Pilih kelas terlebih dahulu.");
      return;
    }

    if (draftSessions.length === 0) {
      setErrorMessage("Tambahkan minimal 1 sesi jadwal mengajar.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setErrorMessage("Supabase belum dikonfigurasi.");
      return;
    }

    if (editingId) {
      const target = draftSessions[0];
      const validation = validateScheduleInput({
        classId,
        hari: target.hari,
        jamKeMulai: target.jamKeMulai,
        jamKeSelesai: target.jamKeSelesai,
        jamMulai: target.jamMulai,
        jamSelesai: target.jamSelesai,
        ruangan,
      });

      if (!validation.valid) {
        setErrorMessage(validation.error);
        return;
      }

      const conflict = checkScheduleConflict(
        schedules,
        { hari: target.hari, jamMulai: target.jamMulai, jamSelesai: target.jamSelesai },
        editingId
      );
      if (conflict) {
        const conflictClass = classMap.get(conflict.class_id);
        setErrorMessage(
          `Bentrok di hari ${HARI_LABELS[target.hari]} dengan ${
            conflictClass ? conflictClass.nama_kelas : "jadwal lain"
          } (${conflict.jam_mulai}–${conflict.jam_selesai} WIB).`
        );
        return;
      }

      setIsSaving(true);
      try {
        const { data, error } = await supabase
          .from("teaching_schedules")
          .update({
            teacher_id: teacherId,
            class_id: classId,
            hari: target.hari,
            jam_ke_mulai: target.jamKeMulai,
            jam_ke_selesai: target.jamKeSelesai,
            jam_mulai: target.jamMulai,
            jam_selesai: target.jamSelesai,
            ruangan: ruangan.trim() || null,
          })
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
        toast.success(
          "Jadwal mengajar diperbarui",
          `${activeClass?.nama_kelas || "Kelas"} • ${HARI_LABELS[updated.hari]}, ${updated.jam_mulai}–${updated.jam_selesai} WIB.`
        );
        resetForm();
        await revalidateWorkspaceRoutes();
        router.refresh();
      } finally {
        setIsSaving(false);
      }
      return;
    }

    // Batch mode (create 1 or more sessions at once, style Gambar 3)
    const batchValidation = validateScheduleDraftRows(draftSessions, schedules);
    if (!batchValidation.valid) {
      setErrorMessage(batchValidation.error);
      return;
    }

    setIsSaving(true);
    try {
      const rows = draftSessions.map((row) => ({
        teacher_id: teacherId,
        class_id: classId,
        hari: row.hari,
        jam_ke_mulai: row.jamKeMulai,
        jam_ke_selesai: row.jamKeSelesai,
        jam_mulai: row.jamMulai,
        jam_selesai: row.jamSelesai,
        ruangan: ruangan.trim() || null,
      }));

      const { data, error } = await supabase
        .from("teaching_schedules")
        .insert(rows)
        .select(
          "id, class_id, hari, jam_ke_mulai, jam_ke_selesai, jam_mulai, jam_selesai, ruangan, catatan, created_at"
        );

      if (error || !data) {
        setErrorMessage(error?.message || "Gagal menyimpan jadwal mengajar.");
        return;
      }

      setSchedules((prev) => [...prev, ...(data as TeachingScheduleRow[])]);
      toast.success(
        `${rows.length} sesi jadwal disimpan`,
        `${activeClass?.nama_kelas || "Kelas"} langsung tersinkron ke Lini Masa Dashboard.`
      );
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
    toast.info("Jadwal mengajar dihapus.");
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

  if (classes.length === 0) {
    return (
      <div className="max-w-4xl mx-auto py-8">
        <div className="rounded-3xl border border-dashed border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 p-10 text-center space-y-3">
          <School className="size-10 text-blue-600 mx-auto" />
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Buat Kelas Terlebih Dahulu
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            Sebelum mengatur jadwal hari dan jam mengajar, silakan buat minimal satu kelas di menu Kelas Saya.
          </p>
          <div className="pt-2">
            <Link
              href="/kelas-saya"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 text-[13px] font-semibold shadow-sm"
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
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Jadwal Mengajar Guru
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Susun beberapa hari &amp; jam mengajar per kelas dalam format 24 jam WIB; otomatis terhubung ke Dashboard dan Presensi.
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
        {/* Form Tambah / Edit Jadwal Gaya Gambar 3 (Rapi + Multi-sesi + 24 Jam WIB) */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-[24px] bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="size-8 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                {editingId ? <Pencil className="size-4" /> : <Plus className="size-4" />}
              </div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {editingId ? "Edit Sesi Jadwal" : "Tambah Jadwal Mengajar"}
              </h2>
            </div>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 text-[13px] font-semibold text-slate-600 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white cursor-pointer"
              >
                <X className="size-3.5" />
                <span>Batal</span>
              </button>
            )}
          </div>

          <div className="space-y-3.5">
            <div>
              <label
                htmlFor="schedule-class"
                className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1"
              >
                Kelas &amp; Mata Pelajaran
              </label>
              <select
                id="schedule-class"
                value={classId}
                onChange={(e) => handleClassChange(e.target.value)}
                disabled={isSaving}
                className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-[13px] sm:text-sm font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              >
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.nama_kelas} • {cls.mata_pelajaran} ({cls.menit_per_jp ?? initialMenit}m/JP)
                  </option>
                ))}
              </select>
            </div>

            <ScheduleSessionBuilder
              sessions={draftSessions}
              onChange={setDraftSessions}
              menitPerJp={activeClass?.menit_per_jp ?? initialMenit}
              disabled={isSaving}
              allowEmpty={false}
              idPrefix="manager-sched"
            />

            <div>
              <label
                htmlFor="schedule-room"
                className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1"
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
            {editingId ? "Simpan Perubahan Jadwal" : "Simpan Jadwal"}
          </Button>
        </form>

        {/* Daftar Jadwal Mingguan */}
        <div className="lg:col-span-7 rounded-[24px] bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Daftar Jadwal Mingguan ({schedules.length})
              </h2>
              <p className="text-[13px] text-slate-600 dark:text-slate-400">
                Otomatis terhubung ke kotak Jadwal Mengajar di Dashboard dan Presensi.
              </p>
            </div>
          </div>

          {/* Filter per Hari */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedDayFilter("ALL")}
              className={`px-3 py-1.5 rounded-xl text-[13px] font-semibold border transition-all cursor-pointer ${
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
                  className={`px-3 py-1.5 rounded-xl text-[13px] font-semibold border transition-all cursor-pointer ${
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
              <Calendar className="size-9 text-slate-500 mx-auto" />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {selectedDayFilter === "ALL"
                  ? "Belum Ada Jadwal Mengajar"
                  : `Tidak Ada Jadwal di Hari ${HARI_LABELS[selectedDayFilter]}`}
              </p>
              <p className="text-[13px] text-slate-600 dark:text-slate-400 max-w-sm mx-auto">
                Pilih kelas, tambahkan hari &amp; jam mengajar di sebelah kiri, lalu klik Simpan Jadwal.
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
                        <span className="px-2 py-0.5 rounded-md bg-blue-600 text-white text-[13px] font-semibold uppercase tracking-[0.04em]">
                          {HARI_LABELS[item.hari]}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800 text-[13px] font-semibold tracking-[0.04em]">
                          {formatJamKeLabel(item.jam_ke_mulai, item.jam_ke_selesai)}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[13px] num font-semibold text-slate-700 dark:text-slate-300">
                          <Clock className="size-3.5 text-blue-600" />
                          {item.jam_mulai} – {item.jam_selesai} WIB
                        </span>
                        <span className="text-[13px] text-slate-600 dark:text-slate-400">
                          ({jpSesi} JP • {menitSesi} mnt)
                        </span>
                      </div>

                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {cls ? `${cls.nama_kelas} — ${cls.mata_pelajaran}` : "Kelas"}
                      </p>

                      {item.ruangan && (
                        <p className="text-[13px] text-slate-600 dark:text-slate-400 flex items-center gap-1">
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
