"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Users,
  CheckCircle2,
  MinusCircle,
  Gift,
  Sparkles,
  Search,
  RotateCcw,
  Upload,
  Pencil,
  Trash2,
  Star,
  ArrowRight,
  Check,
  Download,
  X,
} from "lucide-react";
import { Participant, Prize } from "@/types/doorprize";
import { parsePrizesFromFile } from "@/utils/fileParser";
import {
  getImportedPrizeFile,
  ImportedPrizeFileInfo,
  loadImportedPrizeFiles,
  saveImportedPrizeFile,
} from "@/utils/storage";

interface PrepDashboardProps {
  participants: Participant[];
  prizes: Prize[];
  onGenerateParticipants: (count: number) => void;
  onToggleTakeOut: (num: number) => void;
  onAddPrize: (name: string, qty: number, isGrandPrize?: boolean) => void;
  onImportPrizes: (
    items: { name: string; quantity: number; isGrandPrize: boolean }[]
  ) => void;
  onToggleGrandPrize: (prizeId: string) => void;
  onUpdatePrize: (prizeId: string, name: string, totalQty: number) => void;
  onDeletePrize: (prizeId: string) => void;
  onGoToStage: () => void;
}

export default function PrepDashboard({
  participants,
  prizes,
  onGenerateParticipants,
  onToggleTakeOut,
  onAddPrize,
  onImportPrizes,
  onToggleGrandPrize,
  onUpdatePrize,
  onDeletePrize,
  onGoToStage,
}: PrepDashboardProps) {
  const [countInput, setCountInput] = useState<string>(
    String(participants.length || 77)
  );
  const [searchNum, setSearchNum] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "taken_out"
  >("all");
  const [searchPrize, setSearchPrize] = useState<string>("");
  const [prizeName, setPrizeName] = useState<string>("");
  const [prizeQty, setPrizeQty] = useState<string>("1");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState<string>("");
  const [editQty, setEditQty] = useState<string>("1");
  const [uploadStatus, setUploadStatus] = useState<string>("");
  const [uploadedFiles, setUploadedFiles] = useState<ImportedPrizeFileInfo[]>([]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    loadImportedPrizeFiles()
      .then((files) => {
        if (active) setUploadedFiles(files);
      })
      .catch((err: unknown) => {
        if (active) {
          setUploadStatus(
            err instanceof Error
              ? `File tersimpan tidak dapat dimuat: ${err.message}`
              : "File tersimpan tidak dapat dimuat."
          );
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const activeCount = participants.filter((p) => p.status === "active").length;
  const takenOutNumbers = participants
    .filter((p) => p.status === "taken_out")
    .map((p) => p.number);
  const totalPrizeUnits = prizes.reduce((acc, p) => acc + p.totalQty, 0);

  const handleGenerate = () => {
    const parsed = Number(countInput);
    if (!Number.isFinite(parsed) || parsed < 1) return;
    onGenerateParticipants(parsed);
  };

  const handleAddPrizeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = prizeName.trim();
    const qty = Math.max(1, Number(prizeQty) || 1);
    if (!trimmed) return;
    onAddPrize(trimmed, qty, false);
    setPrizeName("");
    setPrizeQty("1");
  };

  const startEdit = (prize: Prize) => {
    setEditingId(prize.id);
    setEditName(prize.name);
    setEditQty(String(prize.totalQty));
  };

  const saveEdit = (prizeId: string) => {
    const trimmed = editName.trim();
    const qty = Math.max(1, Number(editQty) || 1);
    if (!trimmed) return;
    onUpdatePrize(prizeId, trimmed, qty);
    setEditingId(null);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadStatus("Memproses file...");
    try {
      const imported = await parsePrizesFromFile(file);
      if (imported.length === 0) {
        setUploadStatus("Tidak ada data hadiah valid ditemukan di file.");
      } else {
        const savedFile = await saveImportedPrizeFile(file);
        onImportPrizes(imported);
        setUploadedFiles((prev) => [savedFile, ...prev]);
        setUploadStatus(
          `Berhasil mengimpor ${imported.length} item. File asli tersimpan di browser.`
        );
      }
    } catch (err) {
      setUploadStatus(
        err instanceof Error ? err.message : "Gagal membaca file."
      );
    } finally {
      e.target.value = "";
    }
  };

  const handleDownloadImportedFile = async (id: string) => {
    try {
      const file = await getImportedPrizeFile(id);
      if (!file) {
        throw new Error("File tidak ditemukan di penyimpanan browser.");
      }

      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = file.name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setUploadStatus(
        err instanceof Error ? err.message : "Gagal mengunduh file tersimpan."
      );
    }
  };

  const formatFileSize = (size: number) =>
    size < 1024
      ? `${size} B`
      : size < 1024 * 1024
        ? `${(size / 1024).toFixed(1)} KB`
        : `${(size / (1024 * 1024)).toFixed(1)} MB`;

  const filteredParticipants = participants.filter((p) => {
    const matchSearch =
      searchNum.trim() === ""
        ? true
        : String(p.number).padStart(2, "0").includes(searchNum.trim()) ||
          String(p.number).includes(searchNum.trim());
    const matchFilter =
      statusFilter === "all"
        ? true
        : statusFilter === "active"
        ? p.status === "active"
        : p.status === "taken_out";
    return matchSearch && matchFilter;
  });

  const filteredPrizes = prizes.filter((p) =>
    searchPrize.trim() === ""
      ? true
      : p.name.toLowerCase().includes(searchPrize.trim().toLowerCase())
  );

  const grandPrizeItems = filteredPrizes.filter((p) => p.isGrandPrize);
  const regularPrizeItems = filteredPrizes.filter((p) => !p.isGrandPrize);

  const formatNum = (n: number) => String(n).padStart(2, "0");

  return (
    <div className="space-y-6">
      {/* Header & Stepper */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold tracking-wider text-[#5B4EE6] uppercase">
            PERSIAPAN ACARA
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Siapkan momen keberuntungan.
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola peserta dan hadiah. Pastikan semuanya siap sebelum undian dimulai.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
          <span className="rounded-lg bg-[#EEF0FF] px-3 py-1.5 font-semibold text-[#5B4EE6]">
            1 Persiapan
          </span>
          <span>—</span>
          <span className="px-2 py-1">2 Undian</span>
          <span>—</span>
          <span className="px-2 py-1">3 Selesai</span>
        </div>
      </div>

      {/* 4 Kartu Ringkasan */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF0FF] text-[#5B4EE6]">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Peserta terdaftar</p>
            <p className="text-2xl font-extrabold text-slate-900">
              {participants.length}{" "}
              <span className="text-xs font-normal text-slate-400">nomor</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Peserta aktif</p>
            <p className="text-2xl font-extrabold text-slate-900">
              {activeCount}{" "}
              <span className="text-xs font-normal text-slate-400">
                siap diundi
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-500">
            <MinusCircle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Take out</p>
            <p className="text-2xl font-extrabold text-slate-900">
              {takenOutNumbers.length}{" "}
              <span className="text-xs font-normal text-slate-400">
                tidak diikutkan
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <Gift className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Total hadiah</p>
            <p className="text-2xl font-extrabold text-slate-900">
              {totalPrizeUnits}{" "}
              <span className="text-xs font-normal text-slate-400">
                unit · {prizes.length} jenis
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* 2 Kolom Utama */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Kolom Kiri: Nomor Peserta */}
        <section className="flex flex-col justify-between space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
          <div className="space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Nomor peserta
                </h2>
                <p className="text-xs text-slate-500">
                  Atur siapa saja yang ikut dalam undian.
                </p>
              </div>
              <span className="rounded-lg bg-[#EEF0FF] px-2.5 py-1 text-xs font-semibold text-[#5B4EE6]">
                {participants.length} nomor
              </span>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">
                Jumlah peserta
              </label>
              <div className="flex gap-2.5">
                <input
                  type="number"
                  min={1}
                  max={9999}
                  value={countInput}
                  onChange={(e) => setCountInput(e.target.value)}
                  className="w-40 rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-[#5B4EE6] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleGenerate}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#5B4EE6] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#4c40d4]"
                >
                  <Sparkles className="h-4 w-4" />
                  Generate nomor
                </button>
              </div>
            </div>

            {/* Search & Filter */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchNum}
                  onChange={(e) => setSearchNum(e.target.value)}
                  placeholder="Cari nomor..."
                  className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-xs text-slate-800 focus:border-[#5B4EE6] focus:outline-none"
                />
              </div>
              <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-xs">
                {(
                  [
                    { id: "all", label: "Semua" },
                    { id: "active", label: "Aktif" },
                    { id: "taken_out", label: "Take out" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`rounded-lg px-2.5 py-1.5 font-medium transition ${
                      statusFilter === tab.id
                        ? "bg-[#EEF0FF] font-semibold text-[#5B4EE6]"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <p className="text-[11px] text-slate-400">
              Klik nomor untuk mengubah status ke take out.
            </p>

            {/* Grid Kartu Nomor */}
            <div className="grid max-h-72 grid-cols-6 gap-2 overflow-y-auto pr-1 sm:grid-cols-11">
              {filteredParticipants.map((p) => {
                const isTakenOut = p.status === "taken_out";
                const isWinner =
                  p.status === "won_grand" || p.status === "won_regular";

                return (
                  <button
                    key={p.number}
                    type="button"
                    disabled={isWinner}
                    onClick={() => onToggleTakeOut(p.number)}
                    title={
                      isWinner
                        ? "Sudah menjadi pemenang"
                        : isTakenOut
                        ? "Klik untuk memulihkan"
                        : "Klik untuk take out"
                    }
                    className={`flex h-9 items-center justify-center rounded-lg border text-xs font-semibold transition ${
                      isWinner
                        ? "cursor-not-allowed border-emerald-200 bg-emerald-50 text-emerald-700"
                        : isTakenOut
                        ? "border-rose-200 bg-rose-50/80 text-rose-400 line-through"
                        : "border-slate-200/90 bg-slate-50/70 text-slate-700 hover:border-[#5B4EE6] hover:bg-[#EEF0FF]/40"
                    }`}
                  >
                    {formatNum(p.number)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Box Take Out Bawah */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">
                Take out{" "}
                <span className="font-normal text-slate-400">
                  {takenOutNumbers.length} nomor
                </span>
              </span>
              <span className="text-[11px] text-slate-400">
                Tidak masuk dalam undian
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-2">
              {takenOutNumbers.length === 0 ? (
                <span className="text-xs text-slate-400">
                  Belum ada nomor yang di-take out.
                </span>
              ) : (
                takenOutNumbers.map((num) => (
                  <span
                    key={num}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-600"
                  >
                    {formatNum(num)}
                    <button
                      type="button"
                      onClick={() => onToggleTakeOut(num)}
                      title="Pulihkan nomor"
                      className="text-rose-400 hover:text-rose-700"
                    >
                      <RotateCcw className="h-3 w-3" />
                    </button>
                  </span>
                ))
              )}
            </div>
            <p className="mt-2 text-[11px] text-slate-400">
              Peserta hadir kembali? Klik ikon pulihkan di samping nomor.
            </p>
          </div>
        </section>

        {/* Kolom Kanan: Daftar Hadiah (Grand Prize Terpisah di Atas) */}
        <section className="flex flex-col justify-between space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
          <div className="space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Daftar hadiah
                </h2>
                <p className="text-xs text-slate-500">
                  Grand prize dipisah di atas agar mudah dipantau tanpa scroll.
                </p>
              </div>
              <span className="rounded-lg bg-[#EEF0FF] px-2.5 py-1 text-xs font-semibold text-[#5B4EE6]">
                {prizes.length} jenis hadiah
              </span>
            </div>

            {/* Banner Upload Excel/PDF */}
            <div className="space-y-2 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EEF0FF] text-[#5B4EE6]">
                    <Upload className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-800">
                      Punya daftar hadiah?
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Impor sekaligus dari Excel (.xlsx/.csv) atau PDF.
                    </p>
                  </div>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv,.pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50"
                >
                  <Upload className="h-3.5 w-3.5 text-slate-500" />
                  Upload Excel / PDF
                </button>
              </div>
              {uploadStatus && (
                <p className="text-[11px] font-medium text-[#5B4EE6]">
                  {uploadStatus}
                </p>
              )}
              {uploadedFiles.length > 0 && (
                <div className="space-y-1.5 border-t border-slate-200 pt-2">
                  <p className="text-[11px] font-semibold text-slate-600">
                    File asli tersimpan di browser
                  </p>
                  {uploadedFiles.map((file) => (
                    <div
                      key={file.id}
                      className="flex items-center justify-between gap-3 rounded-lg bg-white px-2.5 py-2"
                    >
                      <p className="min-w-0 truncate text-[11px] text-slate-600" title={file.name}>
                        {file.name} · {formatFileSize(file.size)}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleDownloadImportedFile(file.id)}
                        aria-label={`Unduh ${file.name}`}
                        title="Unduh file asli"
                        className="shrink-0 rounded-md p-1.5 text-[#5B4EE6] hover:bg-[#EEF0FF]"
                      >
                        <Download className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Form Tambah Manual */}
            <form
              onSubmit={handleAddPrizeSubmit}
              className="grid grid-cols-1 gap-2.5 sm:grid-cols-12"
            >
              <div className="sm:col-span-7">
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Nama hadiah
                </label>
                <input
                  type="text"
                  value={prizeName}
                  onChange={(e) => setPrizeName(e.target.value)}
                  placeholder="Contoh: Smart TV 43 inci"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-[#5B4EE6] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Jumlah
                </label>
                <input
                  type="number"
                  min={1}
                  value={prizeQty}
                  onChange={(e) => setPrizeQty(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 focus:border-[#5B4EE6] focus:outline-none"
                />
              </div>
              <div className="flex items-end sm:col-span-3">
                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#5B4EE6] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#4c40d4]"
                >
                  + Tambah
                </button>
              </div>
            </form>

            {/* Search Hadiah */}
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchPrize}
                onChange={(e) => setSearchPrize(e.target.value)}
                placeholder="Cari nama hadiah..."
                className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-xs text-slate-800 focus:border-[#5B4EE6] focus:outline-none"
              />
            </div>

            {/* 1. BLOK TERPISAH: GRAND PRIZE */}
            <div className="space-y-4">
              <div className="rounded-xl border border-amber-200/90 bg-amber-50/50 p-3.5">
                <div className="mb-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                    <h3 className="text-xs font-bold text-amber-950">
                      Grand Prize
                    </h3>
                  </div>
                  <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                    {grandPrizeItems.length} item ·{" "}
                    {grandPrizeItems.reduce((s, x) => s + x.totalQty, 0)} unit
                  </span>
                </div>

                {grandPrizeItems.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-amber-200 bg-white/70 px-3 py-2.5 text-[11px] text-amber-800/80">
                    Belum ada hadiah yang ditandai Grand Prize. Centang kotak{" "}
                    <strong>GP</strong> pada hadiah di bawah untuk memindahkannya
                    ke sini.
                  </p>
                ) : (
                  <div className="overflow-hidden rounded-lg border border-amber-200/80 bg-white">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-amber-100 bg-amber-50/70 text-[10px] font-bold tracking-wider text-amber-900/70 uppercase">
                        <tr>
                          <th className="w-11 px-3 py-2">GP</th>
                          <th className="px-3 py-2">HADIAH GRAND PRIZE</th>
                          <th className="px-3 py-2 text-center">AWAL / SISA</th>
                          <th className="px-3 py-2 text-right">AKSI</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-amber-100/70">
                        {grandPrizeItems.map((prize) => {
                          const isEditing = editingId === prize.id;
                          return (
                            <tr key={prize.id} className="hover:bg-amber-50/40">
                              <td className="px-3 py-2.5">
                                <input
                                  type="checkbox"
                                  checked={prize.isGrandPrize}
                                  onChange={() => onToggleGrandPrize(prize.id)}
                                  className="h-4 w-4 cursor-pointer rounded border-amber-300 accent-amber-500"
                                />
                              </td>
                              <td className="px-3 py-2.5 font-semibold text-slate-900">
                                {isEditing ? (
                                  <input
                                    type="text"
                                    value={editName}
                                    onChange={(e) => setEditName(e.target.value)}
                                    className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                                  />
                                ) : (
                                  prize.name
                                )}
                              </td>
                              <td className="px-3 py-2.5 text-center font-medium text-slate-600">
                                {isEditing ? (
                                  <input
                                    type="number"
                                    min={1}
                                    value={editQty}
                                    onChange={(e) => setEditQty(e.target.value)}
                                    className="w-16 rounded border border-slate-300 px-2 py-1 text-center text-xs"
                                  />
                                ) : (
                                  <>
                                    {prize.totalQty} /{" "}
                                    <span className="font-bold text-slate-900">
                                      {prize.remainingQty}
                                    </span>
                                  </>
                                )}
                              </td>
                              <td className="px-3 py-2.5 text-right">
                                {isEditing ? (
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => saveEdit(prize.id)}
                                      title="Simpan"
                                      className="text-emerald-600 hover:text-emerald-800"
                                    >
                                      <Check className="h-4 w-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingId(null)}
                                      title="Batal"
                                      className="text-slate-400 hover:text-slate-700"
                                    >
                                      <X className="h-4 w-4" />
                                    </button>
                                  </div>
                                ) : (
                                  <div className="inline-flex items-center gap-2 text-slate-400">
                                    <button
                                      type="button"
                                      onClick={() => startEdit(prize)}
                                      title="Edit hadiah"
                                      className="hover:text-slate-700"
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onDeletePrize(prize.id)}
                                      title="Hapus hadiah"
                                      className="hover:text-rose-600"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* 2. BLOK HADIAH BIASA */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-700">
                    Doorprize biasa
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    {regularPrizeItems.length} item ·{" "}
                    {regularPrizeItems.reduce((s, x) => s + x.totalQty, 0)} unit
                  </span>
                </div>

                <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-200/80">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 border-b border-slate-200/80 bg-slate-50 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                      <tr>
                        <th className="w-11 px-3.5 py-2.5">GP</th>
                        <th className="px-3.5 py-2.5">NAMA HADIAH</th>
                        <th className="px-3.5 py-2.5 text-center">AWAL / SISA</th>
                        <th className="px-3.5 py-2.5 text-right">AKSI</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {regularPrizeItems.length === 0 ? (
                        <tr>
                          <td
                            colSpan={4}
                            className="px-3.5 py-5 text-center text-slate-400"
                          >
                            {prizes.length === 0
                              ? "Belum ada hadiah. Tambah manual atau upload Excel/PDF."
                              : "Tidak ada hadiah biasa pada filter ini."}
                          </td>
                        </tr>
                      ) : (
                        regularPrizeItems.map((prize) => {
                          const isEditing = editingId === prize.id;
                          return (
                            <tr key={prize.id} className="hover:bg-slate-50/60">
                              <td className="px-3.5 py-2.5">
                                <input
                                  type="checkbox"
                                  checked={prize.isGrandPrize}
                                  onChange={() => onToggleGrandPrize(prize.id)}
                                  title="Jadikan Grand Prize"
                                  className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-[#5B4EE6]"
                                />
                              </td>
                              <td className="px-3.5 py-2.5 font-semibold text-slate-800">
                                {isEditing ? (
                                  <input
                                    type="text"
                                    value={editName}
                                    onChange={(e) => setEditName(e.target.value)}
                                    className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                                  />
                                ) : (
                                  prize.name
                                )}
                              </td>
                              <td className="px-3.5 py-2.5 text-center font-medium text-slate-500">
                                {isEditing ? (
                                  <input
                                    type="number"
                                    min={1}
                                    value={editQty}
                                    onChange={(e) => setEditQty(e.target.value)}
                                    className="w-16 rounded border border-slate-300 px-2 py-1 text-center text-xs"
                                  />
                                ) : (
                                  <>
                                    {prize.totalQty} /{" "}
                                    <span className="font-bold text-slate-800">
                                      {prize.remainingQty}
                                    </span>
                                  </>
                                )}
                              </td>
                              <td className="px-3.5 py-2.5 text-right">
                                {isEditing ? (
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => saveEdit(prize.id)}
                                      title="Simpan"
                                      className="text-emerald-600 hover:text-emerald-800"
                                    >
                                      <Check className="h-4 w-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingId(null)}
                                      title="Batal"
                                      className="text-slate-400 hover:text-slate-700"
                                    >
                                      <X className="h-4 w-4" />
                                    </button>
                                  </div>
                                ) : (
                                  <div className="inline-flex items-center gap-2 text-slate-400">
                                    <button
                                      type="button"
                                      onClick={() => startEdit(prize)}
                                      title="Edit hadiah"
                                      className="hover:text-slate-700"
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onDeletePrize(prize.id)}
                                      title="Hapus hadiah"
                                      className="hover:text-rose-600"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-800">
            <Star className="h-4 w-4 shrink-0 text-amber-500" />
            <span>
              <strong>Grand prize</strong> diundi terakhir untuk menutup acara lebih
              meriah.
            </span>
          </div>
        </section>
      </div>

      {/* Bottom Banner Gelap */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#1E1E38] px-6 py-4 text-white shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-emerald-400">
            <Check className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold">Semua siap untuk momen seru?</p>
            <p className="text-xs text-slate-300">
              {activeCount} peserta aktif dan {totalPrizeUnits} hadiah akan masuk ke
              undian.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onGoToStage}
          className="inline-flex items-center gap-2 rounded-xl bg-[#5B4EE6] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#4c40d4]"
        >
          Mulai acara
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}