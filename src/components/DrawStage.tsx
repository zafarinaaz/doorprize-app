"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import confetti from "canvas-confetti";
import {
  ArrowLeft,
  ArrowRight,
  Layers,
  Maximize2,
  Minimize2,
  Sparkles,
  Square,
} from "lucide-react";
import { Participant, Prize, WinnerRecord } from "@/types/doorprize";

interface DrawStageProps {
  participants: Participant[];
  prizes: Prize[];
  winners: WinnerRecord[];
  onRecordWinner: (participantNumber: number, prizeId: string) => void;
  onBackToPrep: () => void;
  onGoToRecap: () => void;
}

interface BatchSlot {
  slotIndex: number;
  prizeId: string;
  prizeName: string;
  isGrandPrize: boolean;
  winnerNumber: number;
  revealed: boolean;
}

function WinnerRevealCard({
  index,
  prizeName,
  winnerNumber,
  compact = false,
  fullscreen = false,
}: {
  index: number;
  prizeName: string;
  winnerNumber: number;
  compact?: boolean;
  fullscreen?: boolean;
}) {
  return (
    <div
      data-node-id="54:754"
      data-name="Promotion card"
      className={`winner-reveal-card relative flex items-center justify-center ${
        compact ? "winner-reveal-card--compact " : ""
      }${
        compact
          ? "h-[215px] w-[210px] max-w-full"
          : "h-[min(430px,56dvh)] w-[min(350px,88vw)]"
      }`}
      style={
        fullscreen
          ? { height: "clamp(190px, calc(74dvh - 137px), 430px)" }
          : undefined
      }
    >
      <div
        className="absolute inset-x-[8%] bottom-0 rounded-[18px] border-[5px] border-[#f59e0b] bg-white shadow-[8px_10px_24px_rgba(0,0,0,0.30)]"
        style={{ height: compact ? "68%" : "70%" }}
        data-node-id="I54:754;30:3"
        data-name="White card"
      >
        <div className="winner-reveal-card__offer absolute inset-x-0 bottom-[12px] flex flex-col items-center px-3 text-center text-[#111322]">
          <p className={`winner-reveal-card__index font-plus-jakarta font-medium ${compact ? "text-sm leading-none" : "text-2xl leading-5"}`}>
            #{index}
          </p>
          <p
            className={`winner-reveal-card__prize mt-2 max-w-full font-plus-jakarta font-medium ${
              compact ? "text-xl leading-tight" : "text-3xl leading-8 sm:text-5xl sm:leading-10"
            }`}
          >
            {prizeName}
          </p>
          <p
            className={`winner-reveal-card__number mt-1 font-plus-jakarta font-bold ${
              compact ? "text-5xl leading-none" : "text-7xl leading-[1.1] sm:text-8xl sm:leading-[99.63px]"
            }`}
          >
            {winnerNumber}
          </p>
        </div>
      </div>

      <Image
        src="/images/gift-box-opened.svg"
        alt=""
        aria-hidden="true"
        width={320}
        height={220}
        unoptimized
        className={`pointer-events-none absolute z-10 object-contain ${
          compact
            ? "-top-1 left-1/2 h-[118px] w-[178px] -translate-x-1/2"
            : fullscreen
              ? "-top-2 left-1/2 h-[clamp(80px,calc(43dvh-107px),220px)] w-[clamp(116px,calc(62dvh-154px),320px)] -translate-x-1/2"
            : "-top-2 left-1/2 h-[min(220px,29dvh)] w-[min(320px,82vw)] -translate-x-1/2"
        }`}
      />

      <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden" aria-hidden="true">
        <span className="absolute left-[4%] top-[24%] h-2 w-2 rounded-full bg-pink-500" />
        <span className="absolute right-[8%] top-[32%] h-3 w-3 rounded-full bg-pink-500" />
        <span className="absolute left-[12%] bottom-[23%] h-2 w-2 rounded-full bg-yellow-400" />
        <span className="absolute right-[12%] bottom-[17%] h-2 w-2 rounded-full bg-orange-500" />
      </div>
    </div>
  );
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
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
  const [drawMode, setDrawMode] = useState<"single" | "batch">("single");
  const [selectedPrizeId, setSelectedPrizeId] = useState<string>("");
  const [lockedPrizeId, setLockedPrizeId] = useState<string | null>(null);

  const [isRolling, setIsRolling] = useState<boolean>(false);
  const [roundFinished, setRoundFinished] = useState<boolean>(false);
  const [digits, setDigits] = useState<[string, string, string]>([
    "0",
    "0",
    "0",
  ]);
  const [lastAnnouncement, setLastAnnouncement] = useState<string>("");

  // State khusus mode "Sekaligus banyak" (advent card grid)
  const [batchSlots, setBatchSlots] = useState<BatchSlot[]>([]);
  const [revealedCount, setRevealedCount] = useState<number>(0);

  // Fullscreen khusus layer gelap
  const [isStageFullscreen, setIsStageFullscreen] = useState<boolean>(false);
  const stageContainerRef = useRef<HTMLElement | null>(null);

  const intervalRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const revealIntervalRef = useRef<number | null>(null);
  const currentCandidateRef = useRef<number | null>(null);
  const plannedBatchRef = useRef<BatchSlot[]>([]);

  const availablePrizes = prizes.filter(
    (p) => p.remainingQty > 0 && p.isGrandPrize === isGrandPrizeMode
  );

  const totalAvailableUnitsInMode = availablePrizes.reduce(
    (acc, p) => acc + p.remainingQty,
    0
  );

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

  const isSingleDrawLanding =
    !isStageFullscreen && drawMode === "single" && !roundFinished;

  const isSingleWinnerReveal = drawMode === "single" && roundFinished;

  const isBatchLanding =
    !isStageFullscreen &&
    drawMode === "batch" &&
    batchSlots.length === 0 &&
    !roundFinished;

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
    if (revealIntervalRef.current !== null) {
      window.clearInterval(revealIntervalRef.current);
      revealIntervalRef.current = null;
    }
  };

  const triggerStageConfetti = useCallback(
    (particleCount: number, spread: number) => {
      const fullscreenContainer =
        document.fullscreenElement as HTMLElement | null;
      const target = fullscreenContainer || document.body;
      const canvas = document.createElement("canvas");

      canvas.style.position = fullscreenContainer ? "absolute" : "fixed";
      canvas.style.inset = "0";
      canvas.style.width = "100%";
      canvas.style.height = "100%";
      canvas.style.pointerEvents = "none";
      canvas.style.zIndex = "9999";

      target.appendChild(canvas);

      const stageConfetti = confetti.create(canvas, {
        resize: true,
        useWorker: false,
      });

      stageConfetti({
        particleCount,
        spread,
        startVelocity: 48,
        gravity: 0.9,
        scalar: 1.15,
        ticks: 220,
        colors: ["#ff1744", "#ffb703", "#ff7a00", "#10b981", "#ffffff"],
        origin: { x: 0.5, y: 0.6 },
      });

      window.setTimeout(() => canvas.remove(), 3500);
    },
    []
  );

  // Sinkronkan status fullscreen khusus layer undian gelap
  useEffect(() => {
    const handleFsChange = () => {
      setIsStageFullscreen(
        document.fullscreenElement === stageContainerRef.current
      );
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => document.removeEventListener("fullscreenchange", handleFsChange);
  }, []);

  const toggleStageFullscreen = async () => {
    try {
      if (document.fullscreenElement === stageContainerRef.current) {
        await document.exitFullscreen();
      } else if (stageContainerRef.current) {
        await stageContainerRef.current.requestFullscreen();
      }
    } catch {
      // Fallback visual jika browser membatasi fullscreen API
      setIsStageFullscreen((prev) => !prev);
    }
  };

  // Perbaikan bug: Toggle Grand Prize bisa diklik kapan saja selama tidak sedang berputar
  const handleToggleGrandPrizeMode = () => {
    if (isRolling) return;
    cleanupTimers();
    const nextMode = !isGrandPrizeMode;
    setIsGrandPrizeMode(nextMode);
    setSelectedPrizeId("");
    setLockedPrizeId(null);
    setRoundFinished(false);
    setLastAnnouncement("");
    setDigits(["0", "0", "0"]);
    setBatchSlots([]);
    setRevealedCount(0);
    plannedBatchRef.current = [];
  };

  const handleSwitchDrawMode = (nextMode: "single" | "batch") => {
    if (isRolling) return;
    cleanupTimers();
    setDrawMode(nextMode);
    setLockedPrizeId(null);
    setRoundFinished(false);
    setLastAnnouncement("");
    setDigits(["0", "0", "0"]);
    setBatchSlots([]);
    setRevealedCount(0);
    plannedBatchRef.current = [];
  };

  // Mulai membuka kartu satu per satu ala kalender advent setelah rolling berhenti
  const startAdventReveal = useCallback(
    (slots: BatchSlot[]) => {
      if (slots.length === 0) {
        setIsRolling(false);
        setRoundFinished(true);
        return;
      }

      let currentIdx = 0;
      setRevealedCount(0);

      const revealNextCard = () => {
        if (currentIdx >= slots.length) {
          if (revealIntervalRef.current !== null) {
            window.clearInterval(revealIntervalRef.current);
            revealIntervalRef.current = null;
          }
          setIsRolling(false);
          setRoundFinished(true);
          setLastAnnouncement(
            `Selesai! Seluruh ${slots.length} pembagian pemenang telah dibuka.`
          );
          return;
        }

        const revealIndex = currentIdx;
        const targetSlot = slots[revealIndex];
        currentIdx += 1;
        setBatchSlots((prev) =>
          prev.map((s, idx) =>
            idx === revealIndex ? { ...s, revealed: true } : s
          )
        );
        setRevealedCount(revealIndex + 1);
        setDigits(formatThreeDigits(targetSlot.winnerNumber));
        onRecordWinner(targetSlot.winnerNumber, targetSlot.prizeId);
      };

      // Buka kartu pertama langsung, lalu lanjut berurutan tiap 320ms
      revealNextCard();
      revealIntervalRef.current = window.setInterval(revealNextCard, 320);
    },
    [onRecordWinner]
  );

  const finalizeSingleWinner = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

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

    onRecordWinner(chosenNumber, prizeToAward.id);
  }, [activePrize, eligibleParticipants, onRecordWinner]);

  useEffect(() => {
    if (
      drawMode === "single" &&
      roundFinished &&
      lastAnnouncement.startsWith("Selamat Nomor")
    ) {
      triggerStageConfetti(110, 75);
    }
  }, [drawMode, lastAnnouncement, roundFinished, triggerStageConfetti]);

  const stopBatchRollingAndReveal = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    startAdventReveal(plannedBatchRef.current);
  }, [startAdventReveal]);

  const startDraw = () => {
    if (isRolling) {
      if (drawMode === "single") {
        finalizeSingleWinner();
      } else {
        stopBatchRollingAndReveal();
      }
      return;
    }

    if (eligibleParticipants.length === 0) {
      alert("Tidak ada peserta eligible yang tersisa untuk diundi.");
      return;
    }

    // MODE SATUAN
    if (drawMode === "single") {
      if (!activePrize) {
        alert("Tidak ada hadiah yang tersedia di mode ini.");
        return;
      }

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
        finalizeSingleWinner();
      }, 5000);
      return;
    }

    // MODE SEKALIGUS BANYAK (semua sisa unit di mode aktif)
    if (availablePrizes.length === 0 || totalAvailableUnitsInMode === 0) {
      alert("Tidak ada hadiah tersisa di mode ini.");
      return;
    }

    const maxWinnersToPick = Math.min(
      totalAvailableUnitsInMode,
      eligibleParticipants.length
    );

    const shuffledWinners = shuffleArray(eligibleParticipants)
      .slice(0, maxWinnersToPick)
      .map((p) => p.number);

    const expandedSlots: BatchSlot[] = [];
    let winnerCursor = 0;

    for (const prize of availablePrizes) {
      for (let u = 0; u < prize.remainingQty; u++) {
        if (winnerCursor >= shuffledWinners.length) break;
        expandedSlots.push({
          slotIndex: expandedSlots.length,
          prizeId: prize.id,
          prizeName: prize.name,
          isGrandPrize: prize.isGrandPrize,
          winnerNumber: shuffledWinners[winnerCursor],
          revealed: false,
        });
        winnerCursor += 1;
      }
    }

    plannedBatchRef.current = expandedSlots;
    setBatchSlots(expandedSlots);
    setRevealedCount(0);
    setIsRolling(true);
    setRoundFinished(false);
    setLastAnnouncement(
      `Mengacak ${expandedSlots.length} pemenang sekaligus...`
    );

    intervalRef.current = window.setInterval(() => {
      const randomItem =
        eligibleParticipants[
          Math.floor(Math.random() * eligibleParticipants.length)
        ];
      currentCandidateRef.current = randomItem.number;
      setDigits(formatThreeDigits(randomItem.number));
    }, 65);

    timeoutRef.current = window.setTimeout(() => {
      stopBatchRollingAndReveal();
    }, 5000);
  };

  // Klik "Undian selanjutnya": reset ke 000 dan langsung geser ke hadiah berikutnya
  const handleNextRound = () => {
    const prevPrize = prizes.find((p) => p.id === lockedPrizeId);

    setRoundFinished(false);
    setLastAnnouncement("");
    setDigits(["0", "0", "0"]);
    setLockedPrizeId(null);
    setBatchSlots([]);
    setRevealedCount(0);
    plannedBatchRef.current = [];

    if (drawMode === "single" && availablePrizes.length > 0) {
      const currentIdx = prevPrize
        ? availablePrizes.findIndex((p) => p.id === prevPrize.id)
        : -1;

      if (currentIdx !== -1 && availablePrizes.length > 1) {
        const nextIdx = (currentIdx + 1) % availablePrizes.length;
        setSelectedPrizeId(availablePrizes[nextIdx].id);
      } else {
        setSelectedPrizeId(availablePrizes[0].id);
      }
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

        {/* Toggle Mode Grand Prize (bisa diklik kapan saja selama tidak rolling) */}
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
            disabled={isRolling}
            aria-checked={isGrandPrizeMode}
            onClick={handleToggleGrandPrizeMode}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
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

        {/* Toggle Undian Satuan vs Sekaligus Banyak */}
        <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs">
          <button
            type="button"
            disabled={isRolling}
            onClick={() => handleSwitchDrawMode("single")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition disabled:opacity-50 ${
              drawMode === "single"
                ? "bg-[#5B4EE6] text-white shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Satuan
          </button>
          <button
            type="button"
            disabled={isRolling}
            onClick={() => handleSwitchDrawMode("batch")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition disabled:opacity-50 ${
              drawMode === "batch"
                ? "bg-[#5B4EE6] text-white shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Sekaligus banyak
          </button>
        </div>

        {/* Dropdown Pilih Hadiah (aktif di mode Satuan) */}
        {drawMode === "single" ? (
          <div className="min-w-[200px] flex-1 sm:max-w-xs">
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
        ) : (
          <div className="rounded-lg bg-slate-50 px-3 py-1.5 text-xs">
            <span className="text-slate-500">Total diundi: </span>
            <strong className="text-slate-900">
              {Math.min(totalAvailableUnitsInMode, eligibleParticipants.length)}{" "}
              pemenang
            </strong>
          </div>
        )}
      </div>

      {/* Stage Utama + Sidebar */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* LAYER GELAP YANG BISA FULLSCREEN SENDIRI */}
        <section
          ref={stageContainerRef}
          className={`relative flex flex-col justify-between text-white shadow-md lg:col-span-8 ${
            isStageFullscreen
              ? "fixed inset-0 z-50 h-dvh w-screen overflow-hidden rounded-none bg-[#11121f] p-5 sm:p-8"
              : isBatchLanding || isSingleDrawLanding
                ? "min-h-[460px] overflow-hidden rounded-3xl bg-[#11121f] p-7 sm:min-h-[540px]"
                : isSingleWinnerReveal
                  ? "rounded-3xl bg-[#11121f] p-7"
                : "rounded-3xl bg-[#1E1E38] p-7"
          }`}
        >
          {(isStageFullscreen ||
            isBatchLanding ||
            isSingleDrawLanding ||
            isSingleWinnerReveal) && (
            <>
              {!isSingleWinnerReveal && (
                <Image
                  src="/images/gift-box-red.svg"
                  alt=""
                  aria-hidden="true"
                  width={588}
                  height={412}
                  unoptimized
                  className={`pointer-events-none absolute z-0 hidden h-auto select-none sm:block ${
                    isStageFullscreen
                      ? "bottom-[-3rem] left-[-3rem] w-[min(36vw,390px)]"
                      : "bottom-[-2rem] left-[-2rem] w-[min(26vw,300px)]"
                  }`}
                />
              )}
              <Image
                src="/images/gift-box-blue.svg"
                alt=""
                aria-hidden="true"
                width={669}
                height={399}
                unoptimized
                className={`pointer-events-none absolute z-0 hidden h-auto select-none sm:block ${
                  isSingleWinnerReveal
                    ? "bottom-[-1rem] left-[-1.5rem] w-[min(26vw,250px)]"
                    : isStageFullscreen
                      ? "bottom-[-1.5rem] left-[39%] w-[min(30vw,330px)]"
                      : "bottom-[-1rem] left-[39%] w-[min(22vw,250px)]"
                }`}
              />
            </>
          )}

          <div
            className={`text-[11px] font-semibold tracking-wider text-slate-300 uppercase ${
              isStageFullscreen
                ? "relative z-20 grid w-full grid-cols-[1fr_auto_1fr] items-center gap-2"
                : "relative flex flex-wrap items-center justify-between gap-2"
            }`}
          >
            <span className="inline-flex items-center gap-2 text-[10px] sm:text-xs">
              {!isStageFullscreen &&
                !isBatchLanding &&
                !isSingleDrawLanding && (
                <span
                  className={`h-2 w-2 rounded-full ${
                    isGrandPrizeMode ? "bg-amber-400" : "bg-[#7C71F5]"
                  }`}
                />
              )}
              {drawMode === "single"
                ? "UNDIAN SATUAN"
                : "UNDIAN SEKALI BANYAK"}
            </span>

            {drawMode === "single" && !roundFinished && (
              <h2
                className={`whitespace-nowrap text-sm font-bold text-white sm:text-lg ${
                  isStageFullscreen
                    ? "justify-self-center"
                    : "absolute left-1/2 -translate-x-1/2"
                }`}
              >
                {isGrandPrizeMode ? "GRANDPRIZE" : "DOORPRIZE"}
              </h2>
            )}

            <div className={`flex items-center gap-3 ${isStageFullscreen ? "justify-self-end" : ""}`}>
              <button
                type="button"
                onClick={toggleStageFullscreen}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-2 text-[10px] font-semibold text-slate-900 transition hover:bg-slate-100 sm:px-4 sm:text-xs"
              >
                {isStageFullscreen ? (
                  <>
                    <Minimize2 className="h-3.5 w-3.5" />
                    Keluar Layar Penuh
                  </>
                ) : (
                  <>
                    <Maximize2 className="h-3.5 w-3.5" />
                    Layar Penuh
                  </>
                )}
              </button>
            </div>
          </div>

          <div
            className={
              isStageFullscreen
                ? "relative z-10 flex min-h-0 w-full flex-1 flex-col items-center justify-center overflow-hidden text-center"
                : isBatchLanding ||
                    isSingleDrawLanding ||
                    isSingleWinnerReveal
                  ? "relative z-10 flex min-h-0 w-full flex-1 flex-col items-center justify-center text-center"
                : "my-6 flex flex-col items-center text-center"
            }
          >
            {drawMode === "single" ? (
              <>
                {!roundFinished && (
                  <>
                    <p className="text-[11px] font-semibold tracking-widest text-slate-400 uppercase">
                      {roundFinished ? "PEMENANG HADIAH" : "HADIAH YANG DIUNDI"}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2.5">
                      <h2
                        className="text-[clamp(1.75rem,4vw,3rem)] font-extrabold uppercase text-white"
                      >
                        {activePrize ? activePrize.name : "Pilih Hadiah"}
                      </h2>
                      {activePrize &&
                        !isStageFullscreen &&
                        !isSingleDrawLanding && (
                          <span className="rounded-md bg-white/10 px-2.5 py-1 text-xs font-medium text-slate-200">
                            Sisa {activePrize.remainingQty} dari{" "}
                            {activePrize.totalQty}
                          </span>
                      )}
                    </div>
                  </>
                )}

                {/* Kotak Digit 000 / Kartu Pemenang */}
                {roundFinished ? (
                  <>
                    <div className="mb-1 text-center">
                      <h2 className="text-3xl font-bold text-white sm:text-5xl">
                        {isGrandPrizeMode ? "GRANDPRIZE" : "DOORPRIZE"}
                      </h2>
                      <p className="mt-1 text-xs font-medium text-white sm:text-sm">
                        Kartu Terbuka: {String(winners.length).padStart(2, "0")}
                        /{participants.length}
                      </p>
                    </div>
                    <div
                      className={`flex w-full justify-center ${
                        isStageFullscreen ? "my-1 sm:my-2" : "my-7"
                      }`}
                    >
                      <WinnerRevealCard
                        fullscreen={isStageFullscreen}
                        index={winners.length}
                        prizeName={activePrize?.name || "Hadiah"}
                        winnerNumber={Number(digits.join(""))}
                      />
                    </div>
                  </>
                ) : (
                  <div
                    className="my-5 grid grid-cols-3 gap-3 sm:my-8 sm:gap-[18px]"
                  >
                    {digits.map((digit, i) => (
                      <div
                        key={i}
                        className="flex h-[min(21vw,21vh,160px)] w-[min(21vw,21vh,160px)] items-center justify-center rounded-[18px] border border-[#5144df] bg-[#201f4d] text-[clamp(4rem,9vw,6.25rem)] font-extrabold tracking-tight text-white shadow-[inset_0_2px_16px_rgba(0,0,0,0.12)] transition"
                      >
                        {digit}
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <>
                <h2
                  className={`font-extrabold text-white ${
                    isStageFullscreen
                      ? `${
                          drawMode === "batch" &&
                          batchSlots.length === 0 &&
                          !isRolling
                            ? "mb-12 "
                            : ""
                        }text-[clamp(2.5rem,5vw,4.5rem)] leading-none`
                      : isBatchLanding
                        ? "mb-9 text-[clamp(3rem,7vw,5rem)] leading-none"
                      : "mt-1.5 text-2xl sm:text-3xl"
                  }`}
                >
                  {isGrandPrizeMode ? "GRANDPRIZE" : "PEMENANG DOORPRIZE BIASA"}
                </h2>

                {/* Kotak Rolling Utama di Atas */}
                {batchSlots.length === 0 ? (
                  null
                ) : (
                  <div className="my-5 flex items-center gap-3 text-xs text-slate-300">
                    <span>
                      Terbuka:{" "}
                      <strong className="text-amber-300">
                        {revealedCount} / {batchSlots.length}
                      </strong>{" "}
                      kartu
                    </span>
                  </div>
                )}

                {/* Grid Kartu Kalender Advent */}
                {batchSlots.length > 0 && (
                  <div
                    className={`scrollbar-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden mt-10 grid w-full justify-center gap-x-3 gap-y-12 overflow-y-auto px-2 pb-8 [grid-template-columns:repeat(auto-fit,minmax(150px,210px))] ${
                      isStageFullscreen
                        ? "max-h-[calc(100dvh-180px)]"
                        : "max-h-[390px]"
                    }`}
                  >
                    {batchSlots.map((slot, idx) => (
                      <div
                        key={slot.slotIndex}
                        className="flex items-center justify-center"
                      >
                        {slot.revealed ? (
                          <WinnerRevealCard
                            compact
                            index={idx + 1}
                            prizeName={slot.prizeName}
                            winnerNumber={slot.winnerNumber}
                          />
                        ) : (
                          <div className="flex h-[215px] w-full max-w-[210px] items-center justify-center rounded-[18px] border-[5px] border-white/20 bg-white/5">
                            <span className="text-2xl font-bold tracking-[0.35em] text-slate-400">•••</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {!(
              isStageFullscreen &&
              drawMode === "batch" &&
              !isRolling &&
              !roundFinished
            ) &&
              !(isStageFullscreen && drawMode === "single" && roundFinished) &&
              (isStageFullscreen ||
                isSingleDrawLanding ||
                isRolling ||
                Boolean(lastAnnouncement)) &&
              !isSingleWinnerReveal && (
              <p
                className={`text-xs font-medium text-slate-200 ${
                  isStageFullscreen || isSingleDrawLanding
                    ? "mb-4 mt-4"
                    : "mb-4"
                }`}
              >
                {lastAnnouncement ||
                  (isRolling
                    ? "Mengacak nomor peserta..."
                    : isStageFullscreen || isSingleDrawLanding
                      ? "Berhenti otomatis setelah 5 detik"
                      : "Siap diundi — tekan UNDI SEKARANG")}
              </p>
            )}

            {!roundFinished ? (
              <button
                type="button"
                onClick={startDraw}
                disabled={
                  eligibleParticipants.length === 0 ||
                  (drawMode === "batch" && isRolling) ||
                  (drawMode === "single"
                    ? !activePrize
                    : totalAvailableUnitsInMode === 0)
                }
                className={`inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-sm font-bold shadow-lg transition disabled:cursor-not-allowed disabled:opacity-40 ${
                  isRolling
                    ? "bg-rose-600 text-white hover:bg-rose-500"
                    : "bg-[#f59e0b] text-[#11121f] shadow-amber-500/20 hover:bg-[#fbbf24]"
                }`}
              >
                {isRolling ? (
                  drawMode === "single" ? (
                    <>
                      <Square className="h-4 w-4 fill-current" />
                      STOP
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 animate-pulse" />
                      MENGUNDI...
                    </>
                  )
                ) : (
                  <>
                    UNDI SEKARANG
                    {!isBatchLanding &&
                      !isSingleDrawLanding &&
                      !(isStageFullscreen &&
                        drawMode === "single" &&
                        !roundFinished) && (
                      <ArrowRight className="h-4 w-4" />
                    )}
                  </>
                )}
              </button>
            ) : drawMode === "single" ? (
              <button
                type="button"
                onClick={handleNextRound}
                className="inline-flex items-center justify-center rounded-full bg-emerald-500 px-6 py-3 text-xs font-bold text-slate-950 uppercase shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
              >
                UNDIAN SELANJUTNYA
              </button>
            ) : null}

            {!isStageFullscreen &&
              !isBatchLanding &&
              !isSingleDrawLanding &&
              !isSingleWinnerReveal && (
              <p className="mt-3 text-[11px] text-slate-400">
                {roundFinished
                  ? drawMode === "single"
                    ? 'Klik "Undian selanjutnya" untuk reset ke 000 dan lanjut ke ronde berikutnya.'
                    : "Seluruh hadiah yang tersedia telah dibagikan."
                  : drawMode === "single"
                    ? "Berhenti otomatis setelah 5 detik atau tekan STOP."
                    : "Hasil akan dibuka otomatis setelah pengundian selesai."}
              </p>
            )}
          </div>

          <div
            className={`flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 text-xs text-slate-400 ${
              isStageFullscreen ||
              isBatchLanding ||
              isSingleDrawLanding ||
              isSingleWinnerReveal
                ? "hidden"
                : ""
            }`}
          >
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