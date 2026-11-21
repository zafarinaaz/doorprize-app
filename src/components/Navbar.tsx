"use client";

import React from "react";
import { RotateCcw } from "lucide-react";
import { ActiveTab } from "@/types/doorprize";

interface NavbarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onResetAll: () => void;
}

export default function Navbar({
  activeTab,
  onSelectTab,
  onResetAll,
}: NavbarProps) {
  const tabs: { id: ActiveTab; label: string }[] = [
    { id: "prep", label: "Persiapan" },
    { id: "stage", label: "Layar undian" },
    {
      id: "recap",
      label: activeTab === "recap" ? "Rekap & laporan" : "Riwayat pemenang",
    },
  ];

  const handleResetClick = () => {
    const ok = window.confirm(
      "Reset seluruh data mulai dari awal (nomor kembali aktif, daftar hadiah & pemenang dikosongkan)?"
    );
    if (ok) {
      onResetAll();
    }
  };

  return (
    <header className="border-b border-slate-200/80 bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="text-xl font-extrabold tracking-tight text-[#5B4EE6]">
            undi.in
          </span>
          <span className="text-slate-300">/</span>
          <span className="text-sm font-medium text-slate-500">
            Workspace panitia
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          <nav className="flex items-center gap-1.5">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
                    isActive
                      ? "bg-[#EEF0FF] font-semibold text-[#5B4EE6]"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5 border-l border-slate-200 pl-4">
            <button
              type="button"
              onClick={handleResetClick}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset awal
            </button>
            <span className="hidden rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 sm:inline-block">
              Panitia
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}