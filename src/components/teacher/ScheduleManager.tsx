"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Calendar,
  ChevronRight,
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
  buildWeeklyCalendarStrip,
  calculateEndTime,
  checkScheduleConflict,
  formatJamKeLabel,
  getTimelineSummary,
  parseHHMMToMinutes,
  resolveInitialScheduleDaySelection,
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

  const todayHari = React.useMemo(
    () => getTimelineSummary(initialSchedules, classes).todayHari,
    [initialSchedules, classes]
  );

  const [selectedDayFilter, setSelectedDayFilter] = React.useState<"ALL" | HariBelajar>(() =>
    resolveInitialScheduleDaySelection(initialSchedules, todayHari)
  );
  const [isMobileFormOpen, setIsMobileFormOpen] = React.useState<boolean>(false);

  const firstClass = classes[0] ?? null;
  const initialMenit = firstClass?.menit_per_jp ?? 45;

  const makeInitialDraft = React.useCallback(
    (cls: ClassSummaryRow | null, preferredDay: HariBelajar = "SENIN"): ScheduleDraftSession[] => {
      const jp = Math.max(1, Math.min(12, cls?.jp_per_minggu ?? 2));
      const menit = cls?.menit_per_jp ?? 45;
      const safeDay: HariBelajar = preferredDay === "MINGGU" ? "SENIN" : preferredDay;
      return [
        {
          hari: safeDay,
          jamKeMulai: 1,
          jamKeSelesai: jp,
          jamMulai: "08:00",
          jamSelesai: calculateEndTime("08:00", jp, menit),
        },
      ];
    },
    []
  );

  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [classId, setClassId] = React.useState<string>(firstClass?.id ?? "");
  const [draftSessions, setDraftSessions] = React.useState<ScheduleDraftSession[]>(() =>
    makeInitialDraft(firstClass, todayHari)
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

  const resetForm = (preferredDay?: HariBelajar) => {
    const fallbackClass = classes[0] ?? null;
    const targetDay =
      preferredDay ?? (selectedDayFilter !== "ALL" ? selectedDayFilter : todayHari);
    setEditingId(null);
    setClassId(fallbackClass?.id ?? "");
    setDraftSessions(makeInitialDraft(fallbackClass, targetDay));
    setRuangan("");
    setErrorMessage(null);
  };

  const openCreateFormForDay = (day?: HariBelajar) => {
    const targetDay =
      day ?? (selectedDayFilter !== "ALL" ? selectedDayFilter : todayHari);
    resetForm(targetDay);
    setIsMobileFormOpen(true);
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
    setIsMobileFormOpen(true);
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
        setSelectedDayFilter(updated.hari);
        toast.success(
          "Jadwal mengajar diperbarui",
          `${activeClass?.nama_kelas || "Kelas"} • ${HARI_LABELS[updated.hari]}, ${updated.jam_mulai}–${updated.jam_selesai} WIB.`
        );
        resetForm(updated.hari);
        setIsMobileFormOpen(false);
        await revalidateWorkspaceRoutes();
        router.refresh();
      } finally {
        setIsSaving(false);
      }
      return;
    }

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

      const inserted = data as TeachingScheduleRow[];
      setSchedules((prev) => [...prev, ...inserted]);
      if (inserted[0]?.hari) {
        setSelectedDayFilter(inserted[0].hari);
      }
      toast.success(
        `${rows.length} sesi jadwal disimpan`,
        `${activeClass?.nama_kelas || "Kelas"} langsung tersinkron ke Dashboard dan Presensi.`
      );
      resetForm(inserted[0]?.hari);
      setIsMobileFormOpen(false);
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
      setIsMobileFormOpen(false);
    }
    await revalidateWorkspaceRoutes();
    router.refresh();
  };

  const stripDays = React.useMemo(
    () => buildWeeklyCalendarStrip(schedules, todayHari),
    [schedules, todayHari]
  );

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
        <div className="rounded-3xl border border-dashed border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-[#131C31] p-10 text-center space-y-3">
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

  const formFieldsContent = (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="size-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
            {editingId ? <Pencil className="size-4" /> : <Plus className="size-4" />}
          </div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            {editingId ? "Edit Sesi Jadwal" : "Tambah Jadwal Mengajar"}
          </h2>
        </div>

        {(editingId || isMobileFormOpen) && (
          <button
            type="button"
            onClick={() => {
              resetForm();
              setIsMobileFormOpen(false);
            }}
            className="inline-flex items-center gap-1 text-[13px] font-semibold text-slate-600 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white cursor-pointer"
          >
            <X className="size-4" />
            <span>{editingId ? "Batal" : "Tutup"}</span>
          </button>
        )}
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/60 px-3.5 py-2.5 text-[13px] text-rose-800 dark:text-rose-200"
        >
          <AlertCircle className="size-4 shrink-0 text-rose-600 dark:text-rose-400" />
          <span>{errorMessage}</span>
        </div>
      )}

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
            className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0F172A] px-3 text-[13px] sm:text-sm font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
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
  );

  return (
    <div className="max-w-7xl mx-auto py-3 md:py-4 space-y-5 pb-24 md:pb-10">
      {/* Desktop Page Title (Mobile title is handled cleanly by Topbar) */}
      <div className="hidden md:flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Jadwal Mengajar Guru
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Susun hari &amp; jam mengajar per kelas dalam format 24 jam WIB; otomatis terhubung ke Dashboard dan Presensi.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Utama: Strip Kalender 1-Baris + Daftar Jadwal (Ditampilkan PERTAMA di Mobile!) */}
        <div className="lg:col-span-7 lg:order-2 rounded-2xl bg-white/90 dark:bg-[#131C31] border border-white/90 dark:border-slate-700/70 p-4 sm:p-6 shadow-xs space-y-4">
          {/* Header Kartu + Toggle "Semua" + CTA "+ Tambah" di Mobile */}
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-700/70">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                  Jadwal Mingguan
                </h2>
                <span className="num px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-300 text-xs font-semibold">
                  {schedules.length} Sesi
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {selectedDayFilter === "ALL"
                  ? "Menampilkan seluruh jadwal Senin–Minggu"
                  : `Jadwal hari ${HARI_LABELS[selectedDayFilter]}${selectedDayFilter === todayHari ? " (Hari ini)" : ""}`}
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setSelectedDayFilter((cur) =>
                    cur === "ALL"
                      ? resolveInitialScheduleDaySelection(schedules, todayHari)
                      : "ALL"
                  )
                }
                className={`h-8 px-2.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                  selectedDayFilter === "ALL"
                    ? "rp-pill-active text-white border-transparent"
                    : "bg-slate-50 dark:bg-[#0F172A] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700/80 hover:border-blue-300"
                }`}
              >
                Semua
              </button>

              <button
                type="button"
                onClick={() => openCreateFormForDay()}
                className="lg:hidden h-8 px-2.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1 shadow-2xs cursor-pointer"
              >
                <Plus className="size-3.5" />
                <span>Tambah</span>
              </button>
            </div>
          </div>

          {/* 1-Row Uniform 6-Column Calendar Day Strip (Never wraps into messy rows) */}
          <div
            role="tablist"
            aria-label="Pilih hari jadwal mingguan"
            className="grid grid-cols-6 gap-1 rounded-xl bg-slate-50/90 dark:bg-[#0F172A] border border-slate-200/80 dark:border-slate-700/70 p-1"
          >
            {stripDays.map((day) => {
              const active = selectedDayFilter === day.value;
              return (
                <button
                  key={day.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedDayFilter(day.value)}
                  className={`py-2 px-1 rounded-lg flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                    active
                      ? "rp-pill-active text-white shadow-xs"
                      : "text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800/80"
                  }`}
                >
                  <span className="text-xs font-semibold leading-none">
                    {day.shortLabel}
                  </span>
                  <span className="flex items-center justify-center h-2">
                    {day.hasSchedules ? (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          active ? "bg-white" : "bg-[#2563EB] dark:bg-blue-400"
                        }`}
                      />
                    ) : day.isToday ? (
                      <span
                        className={`w-1.5 h-1.5 rounded-full border ${
                          active ? "border-white/80" : "border-slate-400"
                        }`}
                      />
                    ) : null}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Schedule Cards List or Clean Actionable Empty State */}
          {visibleSchedules.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700/80 bg-slate-50/40 dark:bg-[#0F172A]/50 p-7 text-center space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 flex items-center justify-center mx-auto">
                <Calendar className="size-5" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  {selectedDayFilter === "ALL"
                    ? "Belum Ada Jadwal Mengajar"
                    : `Kosong di Hari ${HARI_LABELS[selectedDayFilter]}`}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto leading-relaxed">
                  {selectedDayFilter === "ALL"
                    ? "Tambahkan jadwal kelas agar Dashboard dan Presensi otomatis mengikuti jam mengajar Anda."
                    : `Tidak ada jam mengajar terjadwal untuk hari ${HARI_LABELS[selectedDayFilter]}.`}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  openCreateFormForDay(
                    selectedDayFilter === "ALL" ? "SENIN" : selectedDayFilter
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs cursor-pointer"
              >
                <Plus className="size-3.5" />
                <span>
                  {selectedDayFilter === "ALL"
                    ? "Tambah Jadwal Pertama"
                    : `Isi Jadwal Hari ${HARI_LABELS[selectedDayFilter]}`}
                </span>
              </button>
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
                    className={`p-3.5 sm:p-4 rounded-2xl border transition-all flex flex-col gap-3 ${
                      editingId === item.id
                        ? "bg-blue-50/90 dark:bg-blue-950/40 border-blue-500"
                        : "bg-white dark:bg-[#0F172A]/85 border-slate-200/80 dark:border-slate-700/70 hover:border-blue-300 dark:hover:border-blue-700"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-md bg-[#2563EB] text-white text-xs font-semibold">
                            {HARI_LABELS[item.hari]}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/70 text-xs font-semibold">
                            {formatJamKeLabel(item.jam_ke_mulai, item.jam_ke_selesai)}
                          </span>
                          <span className="num inline-flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
                            <Clock className="size-3.5 text-blue-600 dark:text-blue-400" />
                            {item.jam_mulai}–{item.jam_selesai} WIB
                          </span>
                          <span className="num text-xs text-slate-500 dark:text-slate-400">
                            ({jpSesi} JP • {menitSesi}m)
                          </span>
                        </div>

                        <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {cls ? `${cls.nama_kelas} — ${cls.mata_pelajaran}` : "Kelas"}
                        </p>

                        {item.ruangan && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                            <MapPin className="size-3.5 shrink-0" />
                            <span>{item.ruangan}</span>
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-0.5 shrink-0">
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

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                      <Link
                        href={`/kelas-saya/${encodeURIComponent(item.class_id)}`}
                        className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-blue-600"
                      >
                        Detail Kelas
                      </Link>
                      <Link
                        href={`/presensi-kelas?classId=${encodeURIComponent(item.class_id)}&quick=1`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
                      >
                        <span>Catat Presensi</span>
                        <ChevronRight className="size-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Desktop Side Panel Form (Always visible on large screens) */}
        <div className="hidden lg:block lg:col-span-5 lg:order-1 rounded-[24px] bg-white/90 dark:bg-[#131C31] border border-white/90 dark:border-slate-700/70 p-5 shadow-xs">
          {formFieldsContent}
        </div>
      </div>

      {/* Mobile Bottom Sheet / Modal Form for Adding or Editing Schedule */}
      {isMobileFormOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-slate-950/55 backdrop-blur-[2px] flex items-end justify-center p-0"
          onClick={() => {
            resetForm();
            setIsMobileFormOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={editingId ? "Edit Sesi Jadwal" : "Tambah Jadwal Mengajar"}
            className="w-full max-h-[88dvh] overflow-y-auto rounded-t-2xl bg-white dark:bg-[#131C31] border-t border-slate-200 dark:border-slate-700/80 p-4 shadow-2xl"
            style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}
            onClick={(e) => e.stopPropagation()}
          >
            {formFieldsContent}
          </div>
        </div>
      )}
    </div>
  );
}
