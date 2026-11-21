"use client";

import React, { useState } from "react";
import {
  Download,
  Hash,
  CheckCircle2,
  MinusCircle,
  Diamond,
  Search,
} from "lucide-react";
import { Participant, Prize, WinnerRecord } from "@/types/doorprize";

interface RecapReportProps {
  participants: Participant[];
  prizes: Prize[];
  winners: WinnerRecord[];
}

export default function RecapReport({
  participants,
  prizes,
  winners,
}: RecapReportProps) {
  const [query, setQuery] = useState<string>("");
  const [categoryFilter, setCategoryFilter] = useState<"all" | "gp" | "regular">(
    "all"
  );

  const takenOutNumbers = participants
    .filter((p) => p.status === "taken_out")
    .map((p) => p.number);

  const totalPrizeUnits = prizes.reduce((acc, p) => acc + p.totalQty, 0);
  const remainingPrizeUnits = prizes.reduce((acc, p) => acc + p.remainingQty, 0);
  const distributedUnits = totalPrizeUnits - remainingPrizeUnits;

  const filterWinner = (w: WinnerRecord) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      String(w.participantNumber).padStart(3, "0").includes(q) ||
      String(w.participantNumber).includes(q) ||
      w.prizeName.toLowerCase().includes(q)
    );
  };

  const grandWinners = winners.filter((w) => w.isGrandPrize && filterWinner(w));
  const regularWinners = winners.filter(
    (w) => !w.isGrandPrize && filterWinner(w)
  );

  return (
    <div className="space-y-6">
      {/* Header & Tombol Unduh PDF */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold tracking-wider text-[#5B4EE6] uppercase">
            MONITORING & LAPORAN
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Rekap momen keberuntungan.
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Pantau hasil undian dan unduh seluruh rekap acara dalam satu laporan.
          </p>
        </div>

        <div className="text-right">
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-xl bg-[#5B4EE6] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#4c40d4]"
          >
            <Download className="h-4 w-4" />
            Unduh Laporan PDF
          </button>
          <p className="mt-1.5 text-[11px] text-slate-400">
            Seluruh data acara · siap dicetak
          </p>
        </div>
      </div>

      {/* 4 Kartu Ringkasan */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF0FF] text-[#5B4EE6]">
            <Hash className="h-5 w-5" />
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
            <p className="text-xs font-medium text-slate-500">Pemenang</p>
            <p className="text-2xl font-extrabold text-slate-900">
              {winners.length}{" "}
              <span className="text-xs font-normal text-slate-400">
                hadiah telah terbagi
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
                tidak hadir
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <Diamond className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Sisa hadiah</p>
            <p className="text-2xl font-extrabold text-slate-900">
              {remainingPrizeUnits}{" "}
              <span className="text-xs font-normal text-slate-400">
                dari {totalPrizeUnits} unit
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Bar Pencarian & Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[260px] flex-1">
          <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nomor peserta atau nama hadiah di seluruh rekap..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-4 pl-10 text-xs text-slate-800 shadow-2xs focus:border-[#5B4EE6] focus:outline-none"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) =>
            setCategoryFilter(e.target.value as "all" | "gp" | "regular")
          }
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 shadow-2xs"
        >
          <option value="all">Semua kategori</option>
          <option value="gp">Grand Prize</option>
          <option value="regular">Doorprize biasa</option>
        </select>

        <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-700">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Acara berlangsung
        </span>
      </div>

      {/* Konten 2 Kolom (Kiri 8, Kanan 4) */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Kiri: Daftar Pemenang */}
        <div className="space-y-4 lg:col-span-8">
          <section className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Daftar pemenang
                </h2>
                <p className="text-xs text-slate-400">
                  Nomor pemenang terkunci dan tidak diundi kembali.
                </p>
              </div>
              <span className="rounded-lg bg-[#EEF0FF] px-2.5 py-1 text-xs font-bold text-[#5B4EE6]">
                {winners.length} pemenang
              </span>
            </div>

            {/* Sub-bagian Grand Prize */}
            {(categoryFilter === "all" || categoryFilter === "gp") && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-amber-600">Grand Prize</h3>
                  <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                    {grandWinners.length} pemenang
                  </span>
                </div>

                {grandWinners.length === 0 ? (
                  <div className="flex items-center gap-3 rounded-xl border border-amber-200/70 bg-amber-50/40 p-4">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100/80 text-amber-600">
                      <Diamond className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-800">
                        Momen utama masih menanti.
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Belum ada Grand Prize yang diundi pada sesi ini.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-xl border border-amber-200">
                    <table className="w-full text-left text-xs">
                      <tbody className="divide-y divide-amber-100">
                        {grandWinners.map((w, idx) => (
                          <tr key={w.id} className="bg-amber-50/20">
                            <td className="w-12 px-4 py-3 text-slate-400">
                              {String(idx + 1).padStart(2, "0")}
                            </td>
                            <td className="w-28 px-4 py-3">
                              <span className="rounded-md bg-amber-100 px-2 py-1 font-extrabold text-amber-800">
                                {String(w.participantNumber).padStart(3, "0")}
                              </span>
                            </td>
                            <td className="px-4 py-3 font-semibold text-slate-800">
                              {w.prizeName}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                                Grand Prize
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Sub-bagian Doorprize Biasa */}
            {(categoryFilter === "all" || categoryFilter === "regular") && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-800">
                    Doorprize biasa
                  </h3>
                  <span className="rounded-md bg-[#EEF0FF] px-2 py-0.5 text-[11px] font-semibold text-[#5B4EE6]">
                    {regularWinners.length} pemenang
                  </span>
                </div>

                <div className="overflow-hidden rounded-xl border border-slate-200/80">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200/80 bg-slate-50/70 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                      <tr>
                        <th className="w-12 px-4 py-2.5">NO.</th>
                        <th className="w-32 px-4 py-2.5">NOMOR UNDIAN</th>
                        <th className="px-4 py-2.5">NAMA HADIAH</th>
                        <th className="px-4 py-2.5 text-right">KATEGORI</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {regularWinners.length === 0 ? (
                        <tr>
                          <td
                            colSpan={4}
                            className="px-4 py-6 text-center text-slate-400"
                          >
                            Belum ada pemenang doorprize biasa.
                          </td>
                        </tr>
                      ) : (
                        regularWinners.map((w, idx) => (
                          <tr key={w.id} className="hover:bg-slate-50/60">
                            <td className="px-4 py-3 text-slate-400">
                              {String(idx + 1).padStart(2, "0")}
                            </td>
                            <td className="px-4 py-3">
                              <span className="rounded-md bg-[#EEF0FF] px-2.5 py-1 font-extrabold text-[#5B4EE6]">
                                {String(w.participantNumber).padStart(3, "0")}
                              </span>
                            </td>
                            <td className="px-4 py-3 font-semibold text-slate-800">
                              {w.prizeName}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <span className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                                Biasa
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400">
              <span>Menampilkan seluruh {winners.length} pemenang</span>
              <span>Urutan: waktu kemenangan ↑</span>
            </div>
          </section>

          {/* Banner Hijau Simpan Otomatis */}
          <div className="flex items-center gap-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/70 px-5 py-3.5 text-emerald-900">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <div>
              <p className="text-xs font-bold">Hasil undian tersimpan otomatis</p>
              <p className="text-[11px] text-emerald-700">
                Rekap dapat diakses kapan saja, termasuk saat acara berlangsung.
              </p>
            </div>
          </div>
        </div>

        {/* Kanan: Nomor Take Out & Sisa Hadiah */}
        <aside className="space-y-5 lg:col-span-4">
          {/* Nomor Take Out */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Nomor take out
                </h3>
                <p className="text-[11px] text-slate-400">
                  Peserta tidak hadir dan tidak diikutkan undian.
                </p>
              </div>
              <span className="rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-600">
                {takenOutNumbers.length} nomor
              </span>
            </div>

            <div className="mt-3.5 flex flex-wrap gap-2">
              {takenOutNumbers.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Tidak ada nomor take out.
                </p>
              ) : (
                takenOutNumbers.map((num) => (
                  <span
                    key={num}
                    className="rounded-lg border border-rose-200 bg-rose-50/80 px-2.5 py-1 text-xs font-bold text-rose-500 line-through"
                  >
                    {String(num).padStart(3, "0")}
                  </span>
                ))
              )}
            </div>

            <p className="mt-3 text-[11px] text-slate-400">
              Pemulihan nomor tersedia di halaman Persiapan.
            </p>
          </div>

          {/* Sisa Hadiah */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Sisa hadiah</h3>
                <p className="text-[11px] text-slate-400">
                  {prizes.filter((p) => p.remainingQty > 0).length} jenis hadiah
                  masih tersedia untuk diundi.
                </p>
              </div>
              <span className="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">
                {remainingPrizeUnits} unit
              </span>
            </div>

            <table className="mt-4 w-full text-left text-xs">
              <thead className="border-b border-slate-100 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                <tr>
                  <th className="py-2">NAMA HADIAH</th>
                  <th className="py-2 text-center">KATEGORI</th>
                  <th className="py-2 text-right">SISA / AWAL</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {prizes.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 font-semibold text-slate-800">
                      {p.name}
                    </td>
                    <td className="py-2.5 text-center">
                      {p.isGrandPrize ? (
                        <span className="rounded bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-600">
                          GP
                        </span>
                      ) : (
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                          Biasa
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 text-right font-bold text-slate-800">
                      {p.remainingQty}
                      <span className="font-normal text-slate-400">
                        /{p.totalQty}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Progress Bar Hadiah Terbagi */}
            <div className="mt-4 border-t border-slate-100 pt-3">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-400">Hadiah telah terbagi</span>
                <span className="font-bold text-slate-700">
                  {distributedUnits} dari {totalPrizeUnits}
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-[#5B4EE6]"
                  style={{
                    width: `${
                      totalPrizeUnits > 0
                        ? Math.round((distributedUnits / totalPrizeUnits) * 100)
                        : 0
                    }%`,
                  }}
                />
              </div>
              <p className="mt-2 text-[10px] text-slate-400">GP = Grand Prize</p>
            </div>
          </div>
        </aside>
      </div>

      {/* Footer Bawah */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-4 text-xs text-slate-400">
        <span>
          Laporan PDF mencakup daftar pemenang, seluruh nomor take out, dan sisa
          hadiah.
        </span>
        <span>undi.in / Rekap acara</span>
      </div>
    </div>
  );
}