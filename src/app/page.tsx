"use client";

import React, { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import PrepDashboard from "@/components/PrepDashboard";
import DrawStage from "@/components/DrawStage";
import RecapReport from "@/components/RecapReport";
import { ActiveTab, Participant, Prize, WinnerRecord } from "@/types/doorprize";
import {
  clearDoorprizeState,
  clearImportedPrizeFiles,
  createInitialParticipants,
  getFreshInitialState,
  loadDoorprizeState,
  saveDoorprizeState,
} from "@/utils/storage";

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("prep");
  const [hydrated, setHydrated] = useState<boolean>(false);
  const [persistenceBlocked, setPersistenceBlocked] = useState<boolean>(false);
  const [persistenceError, setPersistenceError] = useState<string | null>(null);
  const [prepDashboardKey, setPrepDashboardKey] = useState<number>(0);
  const [participants, setParticipants] = useState<Participant[]>(() =>
    createInitialParticipants(77)
  );
  const [prizes, setPrizes] = useState<Prize[]>([]);
  const [winners, setWinners] = useState<WinnerRecord[]>([]);

  useEffect(() => {
    try {
      const saved = loadDoorprizeState();
      if (saved) {
        setParticipants(saved.participants);
        setPrizes(saved.prizes);
        setWinners(saved.winners);
      }
    } catch (error) {
      setPersistenceBlocked(true);
      setPersistenceError(
        error instanceof Error
          ? error.message
          : "Data tersimpan tidak dapat dimuat. Reset data untuk memulai kembali."
      );
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated || persistenceBlocked) return;
    try {
      saveDoorprizeState({ participants, prizes, winners });
    } catch (error) {
      setPersistenceError(
        error instanceof Error
          ? `Perubahan belum tersimpan di browser: ${error.message}`
          : "Perubahan belum tersimpan di browser."
      );
    }
  }, [hydrated, participants, persistenceBlocked, prizes, winners]);

  const handleGenerateParticipants = (count: number) => {
    setParticipants(createInitialParticipants(count));
    setWinners([]);
  };

  const handleToggleTakeOut = (num: number) => {
    setParticipants((prev) =>
      prev.map((p) => {
        if (p.number !== num) return p;
        if (p.status === "won_grand" || p.status === "won_regular") return p;
        return {
          ...p,
          status: p.status === "taken_out" ? "active" : "taken_out",
        };
      })
    );
  };

  const handleAddPrize = (
    name: string,
    qty: number,
    isGrandPrize = false
  ) => {
    const newPrize: Prize = {
      id: `prize-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name,
      totalQty: qty,
      remainingQty: qty,
      isGrandPrize,
    };
    setPrizes((prev) => [...prev, newPrize]);
  };

  const handleImportPrizes = (
    items: { name: string; quantity: number; isGrandPrize: boolean }[]
  ) => {
    const mapped: Prize[] = items.map((item, idx) => ({
      id: `imp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      name: item.name,
      totalQty: item.quantity,
      remainingQty: item.quantity,
      isGrandPrize: item.isGrandPrize,
    }));
    setPrizes((prev) => [...prev, ...mapped]);
  };

  const handleToggleGrandPrize = (prizeId: string) => {
    setPrizes((prev) =>
      prev.map((p) =>
        p.id === prizeId ? { ...p, isGrandPrize: !p.isGrandPrize } : p
      )
    );
  };

  const handleUpdatePrize = (
    prizeId: string,
    name: string,
    totalQty: number
  ) => {
    setPrizes((prev) =>
      prev.map((p) => {
        if (p.id !== prizeId) return p;
        const diff = totalQty - p.totalQty;
        const nextRemaining = Math.max(0, p.remainingQty + diff);
        return {
          ...p,
          name,
          totalQty,
          remainingQty: Math.min(totalQty, nextRemaining),
        };
      })
    );
  };

  const handleDeletePrize = (prizeId: string) => {
    setPrizes((prev) => prev.filter((p) => p.id !== prizeId));
  };

  const handleRecordWinner = (participantNumber: number, prizeId: string) => {
    const targetPrize = prizes.find((p) => p.id === prizeId);
    if (!targetPrize || targetPrize.remainingQty <= 0) return;

    const now = new Date();
    const wonAt = `${String(now.getHours()).padStart(2, "0")}.${String(
      now.getMinutes()
    ).padStart(2, "0")}`;

    const record: WinnerRecord = {
      id: `win-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      participantNumber,
      prizeId: targetPrize.id,
      prizeName: targetPrize.name,
      isGrandPrize: targetPrize.isGrandPrize,
      wonAt,
    };

    setWinners((prev) => [record, ...prev]);
    setPrizes((prev) =>
      prev.map((p) =>
        p.id === prizeId
          ? { ...p, remainingQty: Math.max(0, p.remainingQty - 1) }
          : p
      )
    );
    setParticipants((prev) =>
      prev.map((p) =>
        p.number === participantNumber
          ? {
              ...p,
              status: targetPrize.isGrandPrize ? "won_grand" : "won_regular",
            }
          : p
      )
    );
  };

  const handleResetAll = async () => {
    try {
      await clearImportedPrizeFiles();
      clearDoorprizeState();
      const fresh = getFreshInitialState();
      setParticipants(fresh.participants);
      setPrizes(fresh.prizes);
      setWinners(fresh.winners);
      setPersistenceBlocked(false);
      setPersistenceError(null);
      setPrepDashboardKey((key) => key + 1);
      setActiveTab("prep");
    } catch (error) {
      setPersistenceError(
        error instanceof Error
          ? `Gagal menghapus data browser: ${error.message}`
          : "Gagal menghapus data browser."
      );
    }
  };

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F9FB] text-sm font-medium text-slate-500">
        Memuat data tersimpan di browser...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FB]">
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onResetAll={handleResetAll}
      />
      {persistenceError && (
        <p
          role="alert"
          className="fixed bottom-4 right-4 z-[100] max-w-md rounded-xl border border-rose-200 bg-white px-4 py-3 text-sm font-medium text-rose-700 shadow-lg"
        >
          {persistenceError}
        </p>
      )}
      <main className="mx-auto max-w-7xl px-6 py-8">
        {activeTab === "prep" && (
          <PrepDashboard
            key={prepDashboardKey}
            participants={participants}
            prizes={prizes}
            onGenerateParticipants={handleGenerateParticipants}
            onToggleTakeOut={handleToggleTakeOut}
            onAddPrize={handleAddPrize}
            onImportPrizes={handleImportPrizes}
            onToggleGrandPrize={handleToggleGrandPrize}
            onUpdatePrize={handleUpdatePrize}
            onDeletePrize={handleDeletePrize}
            onGoToStage={() => setActiveTab("stage")}
          />
        )}
        {activeTab === "stage" && (
          <DrawStage
            participants={participants}
            prizes={prizes}
            winners={winners}
            onRecordWinner={handleRecordWinner}
            onBackToPrep={() => setActiveTab("prep")}
            onGoToRecap={() => setActiveTab("recap")}
          />
        )}
        {activeTab === "recap" && (
          <RecapReport
            participants={participants}
            prizes={prizes}
            winners={winners}
          />
        )}
      </main>
    </div>
  );
}