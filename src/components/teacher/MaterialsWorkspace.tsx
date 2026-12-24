"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  FileText,
  Pencil,
  Plus,
  School,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useWorkspaceToast } from "@/components/ui/workspace-toast";
import {
  deleteMaterialAction,
  saveMaterialAction,
  toggleMaterialStatusAction,
} from "@/app/actions/workspace";
import type { ClassSummaryRow } from "@/lib/teacher/classes";
import {
  MATERIAL_TYPE_OPTIONS,
  summarizeMaterialsByClass,
  validateMaterialInput,
  type LearningMaterialRow,
  type MaterialStatus,
  type MaterialType,
} from "@/lib/teacher/materials";

const ITEMS_PER_PAGE = 8;

export interface MaterialsWorkspaceProps {
  classes: ClassSummaryRow[];
  initialMaterials: LearningMaterialRow[];
  initialClassId?: string | null;
}

export function MaterialsWorkspace({
  classes,
  initialMaterials,
  initialClassId = null,
}: MaterialsWorkspaceProps) {
  const router = useRouter();
  const toast = useWorkspaceToast();
  const [materials, setMaterials] = React.useState<LearningMaterialRow[]>(initialMaterials);

  const defaultClassId =
    (initialClassId && classes.some((c) => c.id === initialClassId) ? initialClassId : null) ||
    classes[0]?.id ||
    "";

  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [classId, setClassId] = React.useState<string>(defaultClassId);
  const [judul, setJudul] = React.useState<string>("");
  const [babTopik, setBabTopik] = React.useState<string>("");
  const [tipe, setTipe] = React.useState<MaterialType>("MODUL");
  const [tautanUrl, setTautanUrl] = React.useState<string>("");
  const [ringkasan, setRingkasan] = React.useState<string>("");
  const [status, setStatus] = React.useState<MaterialStatus>("TERPUBLIKASI");

  const [filterClassId, setFilterClassId] = React.useState<string>(
    initialClassId && classes.some((c) => c.id === initialClassId) ? initialClassId : "ALL"
  );
  const [filterStatus, setFilterStatus] = React.useState<"ALL" | MaterialStatus>("ALL");
  const [searchQuery, setSearchQuery] = React.useState<string>("");
  const [currentPage, setCurrentPage] = React.useState<number>(1);

  const [isSaving, setIsSaving] = React.useState<boolean>(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);

  const classMap = React.useMemo(() => new Map(classes.map((c) => [c.id, c])), [classes]);
  const summary = React.useMemo(() => summarizeMaterialsByClass(materials), [materials]);

  const resetForm = () => {
    setEditingId(null);
    setJudul("");
    setBabTopik("");
    setTipe("MODUL");
    setTautanUrl("");
    setRingkasan("");
    setStatus("TERPUBLIKASI");
    setErrorMessage(null);
  };

  const startEdit = (item: LearningMaterialRow) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setEditingId(item.id);
    setClassId(item.class_id);
    setJudul(item.judul);
    setBabTopik(item.bab_topik || "");
    setTipe(item.tipe);
    setTautanUrl(item.tautan_url || "");
    setRingkasan(item.ringkasan || "");
    setStatus(item.status);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const check = validateMaterialInput({
      classId,
      judul,
      babTopik,
      tipe,
      tautanUrl,
      ringkasan,
      status,
    });

    if (!check.valid) {
      setErrorMessage(check.error);
      return;
    }

    setIsSaving(true);
    try {
      const res = await saveMaterialAction({
        materialId: editingId,
        classId,
        judul,
        babTopik,
        tipe,
        tautanUrl,
        ringkasan,
        status,
      });

      if (!res.ok || !res.material) {
        setErrorMessage(res.error || "Gagal menyimpan materi ajar.");
        return;
      }

      const saved = res.material;
      setMaterials((prev) => {
        const exists = prev.some((m) => m.id === saved.id);
        return exists
          ? prev.map((m) => (m.id === saved.id ? saved : m))
          : [saved, ...prev];
      });

      const msg = editingId
        ? "Materi ajar berhasil diperbarui."
        : `Materi "${saved.judul}" berhasil disimpan.`;
      setSuccessMessage(msg);
      toast.success(editingId ? "Materi diperbarui" : "Materi ajar tersimpan", msg);
      resetForm();
      router.refresh();
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleStatus = async (item: LearningMaterialRow) => {
    setErrorMessage(null);
    const nextStatus: MaterialStatus =
      item.status === "TERPUBLIKASI" ? "DRAFT" : "TERPUBLIKASI";

    const res = await toggleMaterialStatusAction(item.id, nextStatus);
    if (!res.ok) {
      setErrorMessage(res.error || "Gagal mengubah status publikasi.");
      return;
    }

    setMaterials((prev) =>
      prev.map((m) => (m.id === item.id ? { ...m, status: nextStatus } : m))
    );
    toast.success(
      nextStatus === "TERPUBLIKASI" ? "Materi dipublikasikan" : "Materi dijadikan Draft",
      item.judul
    );
    router.refresh();
  };

  const handleDelete = async (materialId: string) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    const res = await deleteMaterialAction(materialId);
    if (!res.ok) {
      setErrorMessage(res.error || "Gagal menghapus materi.");
      return;
    }

    setMaterials((prev) => prev.filter((m) => m.id !== materialId));
    toast.info("Materi ajar dihapus.");
    if (editingId === materialId) {
      resetForm();
    }
    router.refresh();
  };

  const filteredMaterials = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return materials.filter((item) => {
      if (filterClassId !== "ALL" && item.class_id !== filterClassId) return false;
      if (filterStatus !== "ALL" && item.status !== filterStatus) return false;
      if (q) {
        const hay = `${item.judul} ${item.bab_topik || ""} ${item.ringkasan || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [materials, filterClassId, filterStatus, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredMaterials.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedMaterials = filteredMaterials.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  if (classes.length === 0) {
    return (
      <div className="max-w-4xl mx-auto py-8">
        <div className="rounded-3xl border border-dashed border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 p-10 text-center space-y-3">
          <School className="size-10 text-blue-600 mx-auto" />
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Buat Kelas Terlebih Dahulu
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            Tambahkan minimal satu kelas di Kelas Saya sebelum mengunggah modul atau perangkat ajar.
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
      {/* Header + Mini KPI */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Materi &amp; Perangkat Ajar
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Susun modul ajar, slide presentasi, LKPD, dan tautan belajar per kelas.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5 shrink-0">
          <div className="rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 px-3.5 py-2 text-center">
            <span className="text-[13px] font-semibold uppercase tracking-[0.04em] text-slate-600 dark:text-slate-400 block">Total</span>
            <span className="num text-lg font-bold text-slate-900 dark:text-white">
              {materials.length}
            </span>
          </div>
          <div className="rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900 px-3.5 py-2 text-center">
            <span className="text-[13px] font-semibold uppercase tracking-[0.04em] text-emerald-700 dark:text-emerald-300 block">
              Terpublikasi
            </span>
            <span className="num text-lg font-bold text-emerald-700 dark:text-emerald-300">
              {summary.totalPublished}
            </span>
          </div>
          <div className="rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900 px-3.5 py-2 text-center">
            <span className="text-[13px] font-semibold uppercase tracking-[0.04em] text-amber-800 dark:text-amber-300 block">
              Draft
            </span>
            <span className="num text-lg font-bold text-amber-800 dark:text-amber-300">
              {summary.totalDraft}
            </span>
          </div>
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

      {successMessage && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
          <span>{successMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Tambah / Edit Materi */}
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
                {editingId ? "Edit Materi Ajar" : "Tambah Materi Baru"}
              </h2>
            </div>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 text-[13px] font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-pointer"
              >
                <X className="size-3.5" />
                <span>Batal</span>
              </button>
            )}
          </div>

          <div className="space-y-3">
            <div>
              <label
                htmlFor="material-class"
                className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1"
              >
                Pilih Kelas
              </label>
              <select
                id="material-class"
                value={classId}
                disabled={isSaving}
                onChange={(e) => setClassId(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 leading-snug text-[13px] sm:text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.nama_kelas} — {cls.mata_pelajaran}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="material-title"
                className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1"
              >
                Judul Materi / Perangkat Ajar
              </label>
              <Input
                id="material-title"
                value={judul}
                disabled={isSaving}
                onChange={(e) => setJudul(e.target.value)}
                placeholder="cth: Modul 01 — Persamaan Linear"
                required
                inputSize="default"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="material-bab"
                  className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1"
                >
                  Bab / Topik (Opsional)
                </label>
                <Input
                  id="material-bab"
                  value={babTopik}
                  disabled={isSaving}
                  onChange={(e) => setBabTopik(e.target.value)}
                  placeholder="cth: Bab 1 • Aljabar"
                  inputSize="sm"
                />
              </div>

              <div>
                <label
                  htmlFor="material-type"
                  className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1"
                >
                  Jenis Materi
                </label>
                <select
                  id="material-type"
                  value={tipe}
                  disabled={isSaving}
                  onChange={(e) => setTipe(e.target.value as MaterialType)}
                  className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 leading-snug text-[13px] font-semibold text-slate-900 dark:text-slate-100"
                >
                  {MATERIAL_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="material-url"
                className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1"
              >
                Tautan File / Video / Canva (Opsional)
              </label>
              <Input
                id="material-url"
                type="url"
                value={tautanUrl}
                disabled={isSaving}
                onChange={(e) => setTautanUrl(e.target.value)}
                placeholder="https://drive.google.com/..."
                inputSize="sm"
              />
            </div>

            <div>
              <label
                htmlFor="material-summary"
                className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1"
              >
                Ringkasan / Tujuan Pembelajaran (Opsional)
              </label>
              <textarea
                id="material-summary"
                rows={3}
                value={ringkasan}
                disabled={isSaving}
                onChange={(e) => setRingkasan(e.target.value)}
                placeholder="Catatan singkat materi, target Capaian Pembelajaran (CP), atau instruksi belajar siswa..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-[13px] sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </div>

            <div>
              <span className="text-[13px] font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">
                Status Publikasi
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { value: "TERPUBLIKASI", label: "Terpublikasi" },
                    { value: "DRAFT", label: "Simpan Draft" },
                  ] as const
                ).map((opt) => {
                  const active = status === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={isSaving}
                      onClick={() => setStatus(opt.value)}
                      className={`h-9 rounded-xl text-[13px] font-semibold border transition-all cursor-pointer ${
                        active
                          ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                          : "bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-300"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <Button type="submit" variant="cobalt" isLoading={isSaving} className="w-full">
            {editingId ? "Simpan Perubahan Materi" : "Simpan Materi Ajar"}
          </Button>
        </form>

        {/* Daftar Materi Ajar */}
        <div className="lg:col-span-7 rounded-[24px] bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpen className="size-4 text-blue-600" />
              <span>Daftar Materi (<span className="num">{filteredMaterials.length}</span>)</span>
            </h2>

            <div className="flex items-center gap-2">
              <select
                value={filterClassId}
                onChange={(e) => {
                  setFilterClassId(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Filter materi per kelas"
                className="h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-[13px] font-semibold text-slate-700 dark:text-slate-200"
              >
                <option value="ALL">Semua Kelas</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.nama_kelas}
                  </option>
                ))}
              </select>

              <select
                value={filterStatus}
                onChange={(e) => {
                  setFilterStatus(e.target.value as "ALL" | MaterialStatus);
                  setCurrentPage(1);
                }}
                aria-label="Filter status materi"
                className="h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-[13px] font-semibold text-slate-700 dark:text-slate-200"
              >
                <option value="ALL">Semua Status</option>
                <option value="TERPUBLIKASI">Terpublikasi</option>
                <option value="DRAFT">Draft</option>
              </select>
            </div>
          </div>

          <div className="relative">
            <Search className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari judul modul, bab, atau ringkasan materi..."
              inputSize="sm"
              className="pl-9"
            />
          </div>

          {paginatedMaterials.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-8 text-center space-y-2">
              <FileText className="size-9 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Belum Ada Materi Ditemukan
              </p>
              <p className="text-[13px] text-slate-600 dark:text-slate-400 max-w-sm mx-auto">
                Tambahkan modul ajar, slide, LKPD, atau tautan belajar pertama di sebelah kiri agar siap dipakai mengajar.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {paginatedMaterials.map((item) => {
                const cls = classMap.get(item.class_id);
                const typeMeta =
                  MATERIAL_TYPE_OPTIONS.find((t) => t.value === item.tipe) ??
                  MATERIAL_TYPE_OPTIONS[0];
                const isPublished = item.status === "TERPUBLIKASI";

                return (
                  <div
                    key={item.id}
                    className={`p-4 rounded-2xl border transition-all space-y-2 ${
                      editingId === item.id
                        ? "bg-blue-50/90 dark:bg-blue-950/40 border-blue-500"
                        : "bg-white dark:bg-slate-900/60 border-slate-200/80 dark:border-slate-800 hover:border-blue-300"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[13px] font-semibold ${typeMeta.badgeClass}`}
                          >
                            {typeMeta.label}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[13px] font-semibold ${
                              isPublished
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800"
                                : "bg-slate-100 text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
                            }`}
                          >
                            {isPublished ? "Terpublikasi" : "Draft"}
                          </span>
                          {cls && (
                            <span className="text-[13px] font-medium text-slate-600 dark:text-slate-400">
                              {cls.nama_kelas} • {cls.mata_pelajaran}
                            </span>
                          )}
                        </div>

                        <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white leading-snug">
                          {item.judul}
                        </h3>

                        {item.bab_topik && (
                          <p className="text-[13px] font-medium text-blue-600 dark:text-blue-400">
                            {item.bab_topik}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0 self-end sm:self-start">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(item)}
                          title={isPublished ? "Jadikan Draft" : "Publikasikan"}
                          className="p-2 rounded-xl text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
                        >
                          <Eye className="size-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(item)}
                          title="Edit Materi"
                          className="p-2 rounded-xl text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
                        >
                          <Pencil className="size-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          title="Hapus Materi"
                          className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    </div>

                    {item.ringkasan && (
                      <p className="text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
                        {item.ringkasan}
                      </p>
                    )}

                    {item.tautan_url && (
                      <div>
                        <a
                          href={item.tautan_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          <ExternalLink className="size-3.5" />
                          <span>Buka Tautan Materi</span>
                        </a>
                      </div>
                    )}
                  </div>
                );
              })}

              {totalPages > 1 && (
                <div className="pt-2 flex items-center justify-between text-[13px] text-slate-600 dark:text-slate-400">
                  <span>
                    Halaman {safePage} / {totalPages}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="size-4" />
                    </button>
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronRight className="size-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
