"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { ArrowLeft, ArrowRight, Maximize2, Square } from "lucide-react";
import { Participant, Prize, WinnerRecord } from "@/types/doorprize";

interface DrawStageProps {
  participants: Participant[];
  prizes: Prize[];
  winners: WinnerRecord[];
  onRecordWinner: (participantNumber: number, prizeId: string) => void;
  onBackToPrep: () => void;
  onGoToRecap: () => void;
}

export default function DrawStage({
  participants,
  prizes,
  winners,
  onRecordWinner,
  onBackToPrep,
  onGoToRecap,
}: DrawStageProps) {
  const [isGrandPrizeMode, setIsGrandPrizeMode] = useState<boolean>(false);
  const [selectedPrizeId, setSelectedPrizeId] = useState<string>("");
  // Mengunci hadiah yang sedang diundi agar namanya tidak berubah sebelum klik "Undian selanjutnya"
  const [lockedPrizeId, setLockedPrizeId] = useState<string | null>(null);
  const [isRolling, setIsRolling] = useState<boolean>(false);
  const [roundFinished, setRoundFinished] = useState<boolean>(false);
  const [digits, setDigits] = useState<[string, string, string]>([
    "0",
    "0",
    "0",
  ]);
  const [lastAnnouncement, setLastAnnouncement] = useState<string>("");

  const intervalRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const currentCandidateRef = useRef<number | null>(null);

  const availablePrizes = prizes.filter(
    (p) => p.remainingQty > 0 && p.isGrandPrize === isGrandPrizeMode
  );

  // Jika sedang mengundi atau baru saja selesai 1 ronde, pakai hadiah yang dikunci
  const activePrize = lockedPrizeId
    ? prizes.find((p) => p.id === lockedPrizeId) || null
    : availablePrizes.find((p) => p.id === selectedPrizeId) ||
      availablePrizes[0] ||
      null;

  const eligibleParticipants = participants.filter((p) => {
    if (p.status === "taken_out") return false;
    if (p.status === "won_grand") return false;
    if (p.status === "won_regular") return false;
    return true;
  });

  const takenOutCount = participants.filter(
    (p) => p.status === "taken_out"
  ).length;

  const formatThreeDigits = (num: number): [string, string, string] => {
    const str = String(num).padStart(3, "0");
    return [str[0], str[1], str[2]];
  };

  const cleanupTimers = () => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  const finalizeWinner = useCallback(() => {
    cleanupTimers();
    setIsRolling(false);
    setRoundFinished(true);

    const prizeToAward = activePrize;
    if (!prizeToAward || eligibleParticipants.length === 0) return;

    const chosenNumber =
      currentCandidateRef.current ??
      eligibleParticipants[
        Math.floor(Math.random() * eligibleParticipants.length)
      ].number;

    setDigits(formatThreeDigits(chosenNumber));
    setLastAnnouncement(
      `Selamat Nomor ${String(chosenNumber).padStart(3, "0")} memenangkan ${
        prizeToAward.name
      }!`
    );

    confetti({
      particleCount: 110,
      spread: 75,
      origin: { y: 0.6 },
    });

    onRecordWinner(chosenNumber, prizeToAward.id);
  }, [activePrize, eligibleParticipants, onRecordWinner]);

  const startDraw = () => {
    if (isRolling) {
      finalizeWinner();
      return;
    }

    if (!activePrize) {
      alert("Tidak ada hadiah yang tersedia di mode ini.");
      return;
    }

    if (eligibleParticipants.length === 0) {
      alert("Tidak ada peserta eligible yang tersisa untuk diundi.");
      return;
    }

    // Kunci hadiah untuk ronde ini agar nama hadiah tidak berubah saat rolling
    setLockedPrizeId(activePrize.id);
    setIsRolling(true);
    setRoundFinished(false);
    setLastAnnouncement("");

    intervalRef.current = window.setInterval(() => {
      const randomItem =
        eligibleParticipants[
          Math.floor(Math.random() * eligibleParticipants.length)
        ];
      currentCandidateRef.current = randomItem.number;
      setDigits(formatThreeDigits(randomItem.number));
    }, 65);

    timeoutRef.current = window.setTimeout(() => {
      finalizeWinner();
    }, 5000);
  };

  // Dipanggil saat tombol "Undian selanjutnya" diklik
  // Dipanggil saat tombol "Undian selanjutnya" diklik:
  // langsung pindah ke hadiah berikutnya yang masih tersedia (tidak menunggu stok 0 dulu)
  const handleNextRound = () => {
    const prevPrize = prizes.find((p) => p.id === lockedPrizeId);

    setRoundFinished(false);
    setLastAnnouncement("");
    setDigits(["0", "0", "0"]);
    setLockedPrizeId(null);

    if (availablePrizes.length === 0) {
      setSelectedPrizeId("");
      return;
    }

    const currentIdx = prevPrize
      ? availablePrizes.findIndex((p) => p.id === prevPrize.id)
      : -1;

    if (currentIdx !== -1 && availablePrizes.length > 1) {
      const nextIdx = (currentIdx + 1) % availablePrizes.length;
      setSelectedPrizeId(availablePrizes[nextIdx].id);
    } else if (currentIdx === -1) {
      // Jika hadiah sebelumnya baru saja habis stoknya, ambil item di posisi yang sama atau pertama
      setSelectedPrizeId(availablePrizes[0].id);
    }
  };

  useEffect(() => {
    return () => cleanupTimers();
  }, []);

  return (
    <div className="space-y-6">
      {/* Header & Stepper */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold tracking-wider text-[#5B4EE6] uppercase">
            PANGGUNG UNDIAN
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Saatnya berbagi keberuntungan.
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Pilih hadiah, mulai undian, dan rayakan pemenangnya.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
          <span className="px-2 py-1">1 Persiapan</span>
          <span>—</span>
          <span className="rounded-lg bg-[#EEF0FF] px-3 py-1.5 font-semibold text-[#5B4EE6]">
            2 Undian
          </span>
          <span>—</span>
          <span className="px-2 py-1">3 Selesai</span>
        </div>
      </div>

      {/* Bar Kontrol Putih */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white px-5 py-3.5 shadow-2xs">
        <button
          type="button"
          disabled={isRolling}
          onClick={onBackToPrep}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 hover:text-[#5B4EE6] disabled:opacity-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke persiapan
        </button>

        <div className="flex items-center gap-3 border-slate-200 sm:border-l sm:pl-5">
          <div>
            <p className="text-xs font-bold text-slate-800">Mode Grand Prize</p>
            <p className="text-[11px] text-slate-400">
              Hadiah utama di akhir acara
            </p>
          </div>
          <button
            type="button"
            role="switch"
            disabled={isRolling || roundFinished}
            aria-checked={isGrandPrizeMode}
            onClick={() => {
              setIsGrandPrizeMode(!isGrandPrizeMode);
              setSelectedPrizeId("");
              setLockedPrizeId(null);
              setDigits(["0", "0", "0"]);
            }}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors disabled:opacity-50 ${
              isGrandPrizeMode ? "bg-amber-500" : "bg-slate-200"
            }`}
          >
            <span
              className={`mt-0.5 inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                isGrandPrizeMode ? "translate-x-5.5" : "translate-x-0.5"
              }`}
            />
          </button>
        </div>

        <div className="min-w-[220px] flex-1 sm:max-w-xs">
          <label className="block text-[10px] font-medium text-slate-400">
            Pilih hadiah
          </label>
          <select
            disabled={isRolling || roundFinished}
            value={activePrize?.id || ""}
            onChange={(e) => {
              setSelectedPrizeId(e.target.value);
              setDigits(["0", "0", "0"]);
              setLastAnnouncement("");
            }}
            className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-[#5B4EE6] focus:outline-none disabled:opacity-60"
          >
            {availablePrizes.length === 0 ? (
              <option value="">Tidak ada hadiah tersedia</option>
            ) : (
              availablePrizes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (Sisa {p.remainingQty})
                </option>
              ))
            )}
          </select>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!document.fullscreenElement) {
              document.documentElement.requestFullscreen().catch(() => {});
            } else {
              document.exitFullscreen().catch(() => {});
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          Layar penuh
          <Maximize2 className="h-3.5 w-3.5 text-slate-500" />
        </button>
      </div>

      {/* Stage Utama + Sidebar */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="flex flex-col justify-between rounded-3xl bg-[#1E1E38] p-7 text-white shadow-md lg:col-span-8">
          <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-slate-300 uppercase">
            <span className="inline-flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full ${
                  isGrandPrizeMode ? "bg-amber-400" : "bg-[#7C71F5]"
                }`}
              />
              {isGrandPrizeMode ? "SESI GRAND PRIZE" : "SESI DOORPRIZE"}
            </span>
            <span>UNDIAN KE-{String(winners.length + 1).padStart(2, "0")}</span>
          </div>

          {/* 1. Nama Hadiah -> 2. Kotak 000 -> 3. Tombol Undi / Undian Selanjutnya */}
          <div className="my-8 flex flex-col items-center text-center">
            <p className="text-[11px] font-semibold tracking-widest text-slate-400 uppercase">
              {roundFinished ? "PEMENANG HADIAH" : "HADIAH YANG DIUNDI"}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2.5">
              <h2 className="text-2xl font-extrabold text-white sm:text-3xl">
                {activePrize ? activePrize.name : "Pilih Hadiah"}
              </h2>
              {activePrize && (
                <span className="rounded-md bg-white/10 px-2.5 py-1 text-xs font-medium text-slate-200">
                  Sisa {activePrize.remainingQty} dari {activePrize.totalQty}
                </span>
              )}
            </div>

            {/* Kotak Digit (000 kalau belum dimulai) */}
            <div className="my-8 grid grid-cols-3 gap-3 sm:gap-4">
              {digits.map((digit, i) => (
                <div
                  key={i}
                  className={`flex h-28 w-22 items-center justify-center rounded-2xl border text-5xl font-extrabold tracking-tight shadow-inner transition sm:h-36 sm:w-28 sm:text-7xl ${
                    roundFinished
                      ? "border-amber-300/60 bg-white/10 text-amber-300"
                      : "border-white/10 bg-white/5 text-white"
                  }`}
                >
                  {digit}
                </div>
              ))}
            </div>

            <p className="mb-4 text-xs font-medium text-slate-200">
              {roundFinished && lastAnnouncement
                ? lastAnnouncement
                : isRolling
                ? "Mengacak nomor peserta..."
                : "Siap diundi — tekan UNDI SEKARANG"}
            </p>

            {!roundFinished ? (
              <button
                type="button"
                onClick={startDraw}
                disabled={!activePrize || eligibleParticipants.length === 0}
                className={`inline-flex items-center gap-2 rounded-xl px-8 py-3.5 text-sm font-bold text-white shadow-lg transition disabled:cursor-not-allowed disabled:opacity-40 ${
                  isRolling
                    ? "bg-rose-600 hover:bg-rose-500"
                    : "bg-[#5B4EE6] shadow-[#5B4EE6]/30 hover:bg-[#4c40d4]"
                }`}
              >
                {isRolling ? (
                  <>
                    <Square className="h-4 w-4 fill-current" />
                    STOP
                  </>
                ) : (
                  <>
                    UNDI SEKARANG
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNextRound}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-8 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
              >
                Undian selanjutnya
                <ArrowRight className="h-4 w-4" />
              </button>
            )}

            <p className="mt-3 text-[11px] text-slate-400">
              {roundFinished
                ? 'Klik "Undian selanjutnya" untuk kembali ke 000 dan lanjut ke hadiah berikutnya.'
                : "Berhenti otomatis setelah 5 detik atau tekan STOP."}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 text-xs text-slate-400">
            <span>
              <strong className="text-white">
                {eligibleParticipants.length}
              </strong>{" "}
              nomor dalam pool undian
            </span>
            <span>Acak • Tanpa pengulangan</span>
          </div>
        </section>

        {/* Sidebar Kanan */}
        <aside className="space-y-5 lg:col-span-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Peserta eligible
              </h3>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Aktif
              </span>
            </div>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">
              {eligibleParticipants.length}{" "}
              <span className="text-xs font-normal text-slate-400">
                nomor siap diundi
              </span>
            </p>
            <p className="mt-2 text-[11px] text-slate-400">
              {participants.length} terdaftar · {takenOutCount} take out ·{" "}
              {winners.length} pemenang
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Pemenang terakhir
                </h3>
                <p className="text-[11px] text-slate-400">
                  Momen beruntung yang baru saja terjadi.
                </p>
              </div>
              <span className="rounded-lg bg-[#EEF0FF] px-2 py-0.5 text-xs font-bold text-[#5B4EE6]">
                {winners.length}
              </span>
            </div>

            <div className="mt-4 space-y-2.5">
              {winners.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-400">
                  Belum ada pemenang yang keluar.
                </p>
              ) : (
                winners.slice(0, 5).map((w, idx) => (
                  <div
                    key={w.id}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-2.5"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-11 items-center justify-center rounded-lg bg-[#EEF0FF] text-xs font-extrabold text-[#5B4EE6]">
                        {String(w.participantNumber).padStart(3, "0")}
                      </span>
                      <div>
                        <p className="text-xs font-bold text-slate-800">
                          {w.prizeName}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {idx === 0 ? "Pemenang terbaru" : "Nomor terkunci"}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] text-slate-400">{w.wonAt}</span>
                  </div>
                ))
              )}
            </div>

            <button
              type="button"
              onClick={onGoToRecap}
              className="mt-4 inline-flex w-full items-center justify-center gap-1.5 pt-2 text-xs font-semibold text-[#5B4EE6] hover:underline"
            >
              Lihat semua pemenang
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </aside>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <span>
          <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Perubahan tersimpan otomatis · Nomor pemenang tidak akan diundi kembali.
        </span>
        <span>{takenOutCount} nomor take out tidak diikutkan</span>
      </div>
    </div>
  );
}