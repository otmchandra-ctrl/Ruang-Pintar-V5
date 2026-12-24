"use client";

import * as React from "react";
import { Building2, Loader2, MapPin, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { SchoolChoiceInput, SchoolJenjang } from "@/lib/auth/validation";

interface SchoolSearchResult {
  id: string;
  nama: string;
  jenjang: SchoolJenjang;
  lokasi: string | null;
  npsn: string | null;
}

const JENJANG_OPTIONS: SchoolJenjang[] = ["SD", "SMP", "SMA", "SMK", "UMUM"];

export interface SchoolDiscoveryProps {
  selectedChoice: SchoolChoiceInput | null;
  onSelect: (choice: SchoolChoiceInput | null) => void;
}

export function SchoolDiscovery({ selectedChoice, onSelect }: SchoolDiscoveryProps) {
  const [query, setQuery] = React.useState("");
  const [newSchoolName, setNewSchoolName] = React.useState("");
  const [jenjang, setJenjang] = React.useState<SchoolJenjang>("UMUM");
  const [schools, setSchools] = React.useState<SchoolSearchResult[]>([]);
  const [isSearching, setIsSearching] = React.useState(false);
  const [hasSearched, setHasSearched] = React.useState(false);
  const [searchError, setSearchError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    const term = query.trim();

    const timer = setTimeout(async () => {
      if (term.length < 2) {
        setSchools([]);
        setHasSearched(false);
        setSearchError(null);
        setIsSearching(false);
        return;
      }

      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        setSchools([]);
        setHasSearched(true);
        setIsSearching(false);
        return;
      }

      setIsSearching(true);
      setHasSearched(false);
      setSearchError(null);

      const safeTerm = term.replace(/[,%]/g, "");
      const { data, error } = await supabase
        .from("schools")
        .select("id, nama, jenjang, lokasi, npsn")
        .or(`nama.ilike.%${safeTerm}%,npsn.ilike.%${safeTerm}%`)
        .order("nama", { ascending: true })
        .limit(12);

      if (!active) return;

      setIsSearching(false);
      setHasSearched(true);

      if (error) {
        setSearchError("Pencarian sekolah gagal. Anda tetap bisa membuat sekolah baru.");
        setSchools([]);
        return;
      }

      setSchools((data || []) as SchoolSearchResult[]);
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  const handleQueryChange = (value: string) => {
    setQuery(value);
    setNewSchoolName(value);
    onSelect(null);
  };

  return (
    <section className="flex flex-col gap-3" aria-labelledby="school-discovery-title">
      <div>
        <h2 id="school-discovery-title" className="text-sm font-semibold text-slate-900">
          Cari atau Daftarkan Sekolah
        </h2>
        <p className="mt-0.5 text-[13px] leading-normal text-slate-600">
          Cari dengan nama sekolah atau NPSN. Jika belum terdaftar, buat profil sekolah baru.
        </p>
      </div>

      <label className="relative block">
        <span className="sr-only">Nama sekolah atau NPSN</span>
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500"
        />
        <Input
          value={query}
          onChange={(event) => handleQueryChange(event.target.value)}
          placeholder="Nama sekolah atau NPSN (min. 2 huruf)"
          autoComplete="off"
          inputSize="default"
          className="pl-9 text-[13px] sm:text-sm"
        />
      </label>

      {isSearching && (
        <p className="flex items-center gap-2 text-[13px] text-slate-600" role="status">
          <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />
          Mencari sekolah...
        </p>
      )}

      {searchError && (
        <p className="text-[13px] text-rose-700" role="alert">
          {searchError}
        </p>
      )}

      {hasSearched && schools.length > 0 && (
        <ul className="max-h-[200px] overflow-y-auto divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {schools.map((school) => {
            const isSelected = selectedChoice?.schoolId === school.id;
            return (
              <li
                key={school.id}
                className="flex flex-col gap-2.5 p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="truncate text-[13px] sm:text-sm font-semibold text-slate-900">
                    {school.nama}
                  </p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[13px] text-slate-600">
                    <span className="font-semibold text-blue-700">{school.jenjang}</span>
                    {school.lokasi && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin aria-hidden="true" className="size-3 shrink-0" />
                        {school.lokasi}
                      </span>
                    )}
                    {school.npsn && <span className="num">NPSN {school.npsn}</span>}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onSelect({ schoolId: school.id, newSchoolName: school.nama })}
                  aria-pressed={isSelected}
                  className={`inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border px-3 text-[13px] font-semibold transition-colors cursor-pointer ${
                    isSelected
                      ? "border-blue-600 bg-blue-600 text-white"
                      : "border-blue-700 text-blue-800 hover:bg-blue-50"
                  }`}
                >
                  <Building2 aria-hidden="true" className="size-3.5" />
                  {isSelected ? "Dipilih" : "Pilih Sekolah"}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {hasSearched && !isSearching && schools.length === 0 && (
        <div className="flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="text-[13px] font-semibold text-slate-900">Sekolah belum ditemukan</p>
          <p className="text-[13px] leading-normal text-slate-600">
            Buat sekolah baru dengan nama dan jenjang untuk langsung terhubung.
          </p>
          <label className="flex flex-col gap-1 text-[13px] font-semibold text-slate-800">
            Nama Sekolah
            <Input
              value={newSchoolName}
              onChange={(event) => setNewSchoolName(event.target.value)}
              maxLength={120}
              inputSize="sm"
              className="font-normal"
            />
          </label>
          <label className="flex flex-col gap-1 text-[13px] font-semibold text-slate-800">
            Jenjang
            <select
              value={jenjang}
              onChange={(event) => setJenjang(event.target.value as SchoolJenjang)}
              className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-[13px] font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {JENJANG_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() =>
              onSelect({
                newSchoolName: newSchoolName.trim(),
                jenjang,
              })
            }
            disabled={newSchoolName.trim().length < 3}
            className="min-h-9 rounded-lg bg-slate-800 px-3 text-[13px] font-semibold text-white transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            Gunakan Sekolah Baru Ini
          </button>
        </div>
      )}

      {!hasSearched && query.trim().length < 2 && (
        <p className="text-[13px] text-slate-600">Masukkan minimal 2 karakter untuk mulai mencari.</p>
      )}

      {selectedChoice && (
        <p className="text-[13px] font-semibold text-blue-700" role="status">
          {selectedChoice.schoolId
            ? `Sekolah dipilih: ${selectedChoice.newSchoolName || "Sekolah terdaftar"}.`
            : `Sekolah baru siap dibuat: ${selectedChoice.newSchoolName} (${selectedChoice.jenjang || "UMUM"}).`}
        </p>
      )}
    </section>
  );
}
