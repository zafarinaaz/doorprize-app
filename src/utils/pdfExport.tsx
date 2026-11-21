import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { Participant, Prize, WinnerRecord } from "@/types/doorprize";

export function exportRecapToPdf(
  participants: Participant[],
  prizes: Prize[],
  winners: WinnerRecord[]
): void {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const nowStr = new Date().toLocaleString("id-ID");

  doc.setFontSize(16);
  doc.setTextColor(30, 30, 56);
  doc.text("LAPORAN REKAP UNDIAN DOORPRIZE (undi.in)", 14, 18);

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Dicetak pada: ${nowStr} | Total Peserta: ${participants.length}`, 14, 24);

  // 1. Daftar Pemenang
  doc.setFontSize(12);
  doc.setTextColor(30, 30, 56);
  doc.text("1. Daftar Pemenang", 14, 34);

  const winnerRows =
    winners.length > 0
      ? winners.map((w, idx) => [
          String(idx + 1).padStart(2, "0"),
          String(w.participantNumber).padStart(3, "0"),
          w.prizeName,
          w.isGrandPrize ? "Grand Prize" : "Doorprize Biasa",
          w.wonAt,
        ])
      : [["-", "-", "Belum ada pemenang", "-", "-"]];

  autoTable(doc, {
    startY: 38,
    head: [["No.", "No. Undian", "Nama Hadiah", "Kategori", "Waktu"]],
    body: winnerRows,
    styles: { fontSize: 9 },
    headStyles: { fillColor: [91, 78, 230] },
  });

  // 2. Nomor yang Di-Take Out
  const afterWinnersY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 60;
  const takenOutNumbers = participants
    .filter((p) => p.status === "taken_out")
    .map((p) => String(p.number).padStart(3, "0"));

  doc.setFontSize(12);
  doc.setTextColor(30, 30, 56);
  doc.text(
    `2. Nomor yang Di-Take Out (${takenOutNumbers.length} nomor)`,
    14,
    afterWinnersY + 10
  );

  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  const takeOutText =
    takenOutNumbers.length > 0
      ? takenOutNumbers.join(", ")
      : "Tidak ada nomor yang di-take out.";
  const splitTakeOut = doc.splitTextToSize(takeOutText, 182);
  doc.text(splitTakeOut, 14, afterWinnersY + 16);

  const afterTakeOutY = afterWinnersY + 16 + splitTakeOut.length * 5;

  // 3. Sisa Hadiah
  doc.setFontSize(12);
  doc.setTextColor(30, 30, 56);
  doc.text("3. Sisa Hadiah", 14, afterTakeOutY + 8);

  const remainingRows = prizes.map((p) => [
    p.name,
    p.isGrandPrize ? "Grand Prize" : "Biasa",
    String(p.totalQty),
    String(p.remainingQty),
    p.remainingQty > 0 ? "Tersedia" : "Habis",
  ]);

  autoTable(doc, {
    startY: afterTakeOutY + 12,
    head: [["Nama Hadiah", "Kategori", "Awal", "Sisa", "Status"]],
    body:
      remainingRows.length > 0
        ? remainingRows
        : [["Belum ada data hadiah", "-", "-", "-", "-"]],
    styles: { fontSize: 9 },
    headStyles: { fillColor: [30, 30, 56] },
  });

  doc.save("rekap-doorprize.pdf");
}