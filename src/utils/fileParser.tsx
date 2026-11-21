import * as XLSX from "xlsx";
import * as pdfjsLib from "pdfjs-dist";

export interface ImportedPrizeItem {
  name: string;
  quantity: number;
  isGrandPrize: boolean;
}

function cleanText(val: unknown): string {
  return String(val ?? "").replace(/\s+/g, " ").trim();
}

function isIgnoredRow(name: string, rawCells: string[]): boolean {
  const lowerName = name.toLowerCase();
  const joined = rawCells.join(" ").toLowerCase();

  if (!name) return true;
  if (/^\d+$/.test(name)) return true; // cegah nomor urut "01", "02" jadi nama hadiah
  if (lowerName.startsWith("total")) return true;
  if (lowerName.startsWith("ringkasan")) return true;
  if (lowerName.includes("daftar hadiah doorprize")) return true;
  if (joined.includes("total keseluruhan hadiah")) return true;

  return false;
}

function parseRowsToPrizes(rows: unknown[][]): ImportedPrizeItem[] {
  let headerRowIndex = -1;
  let nameCol = -1;
  let qtyCol = -1;
  let gpCol = -1;

  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    if (!Array.isArray(row)) continue;

    const cells = row.map((c) => cleanText(c).toLowerCase());
    const foundName = cells.findIndex(
      (c) => c === "nama hadiah" || c === "hadiah" || c === "nama item" || c === "item"
    );
    const foundQty = cells.findIndex(
      (c) => c === "jumlah" || c === "qty" || c === "stok" || c === "unit"
    );

    if (foundName !== -1 && foundQty !== -1) {
      headerRowIndex = r;
      nameCol = foundName;
      qtyCol = foundQty;
      gpCol = cells.findIndex(
        (c) =>
          c === "kategori" ||
          c === "keterangan grand prize" ||
          c === "grand prize" ||
          c === "gp"
      );
      break;
    }
  }

  // Jika tidak ada header eksplisit, asumsikan format: [No (opsional), Nama Hadiah, Jumlah, Kategori (opsional)]
  const startRow = headerRowIndex !== -1 ? headerRowIndex + 1 : 0;
  const items: ImportedPrizeItem[] = [];

  for (let r = startRow; r < rows.length; r++) {
    const row = rows[r];
    if (!Array.isArray(row) || row.length === 0) continue;

    const rawCells = row.map(cleanText);
    if (rawCells.every((c) => c === "")) continue;

    let name = "";
    let qty = 1;
    let isGrandPrize = false;

    if (headerRowIndex !== -1 && nameCol !== -1 && qtyCol !== -1) {
      name = rawCells[nameCol] || "";
      const qtyMatch = (rawCells[qtyCol] || "").match(/\d+/);
      qty = qtyMatch ? Math.max(1, Number(qtyMatch[0])) : 1;

      if (gpCol !== -1) {
        const gpVal = (rawCells[gpCol] || "").toLowerCase();
        isGrandPrize = gpVal.includes("grand prize") || /\bgp\b/.test(gpVal);
      }
    } else {
      const nonEmpty = rawCells.filter(Boolean);
      if (nonEmpty.length < 2) continue;

      const hasLeadingNo = /^\d+$/.test(nonEmpty[0]) && nonEmpty.length >= 3;
      name = hasLeadingNo ? nonEmpty[1] : nonEmpty[0];
      const qtyRaw = hasLeadingNo ? nonEmpty[2] : nonEmpty[1];
      const qtyMatch = (qtyRaw || "").match(/\d+/);
      qty = qtyMatch ? Math.max(1, Number(qtyMatch[0])) : 1;

      const tailText = nonEmpty.slice(hasLeadingNo ? 3 : 2).join(" ").toLowerCase();
      isGrandPrize = tailText.includes("grand prize") || /\bgp\b/.test(tailText);
    }

    if (isIgnoredRow(name, rawCells)) {
      // Jika ketemu baris total di bagian bawah tabel, hentikan pembacaan seterusnya
      if (name.toLowerCase().startsWith("total")) {
        break;
      }
      continue;
    }

    items.push({
      name,
      quantity: qty,
      isGrandPrize,
    });
  }

  return items;
}

export async function parsePrizesFromFile(file: File): Promise<ImportedPrizeItem[]> {
  const ext = file.name.split(".").pop()?.toLowerCase() || "";

  if (["xlsx", "xls", "csv"].includes(ext)) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: "array" });
    const sheetName =
      workbook.SheetNames.find((s) => s.toLowerCase().includes("daftar hadiah")) ||
      workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      defval: "",
      blankrows: false,
    });
    return parseRowsToPrizes(rows);
  }

  if (ext === "pdf") {
    if (typeof window !== "undefined" && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
      pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;
    }

    const buffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
    const rows: string[][] = [];

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      const linesByY = new Map<number, { x: number; str: string }[]>();

      for (const item of textContent.items) {
        if ("str" in item && "transform" in item) {
          const text = cleanText(item.str);
          if (!text) continue;
          const yKey = Math.round(item.transform[5] / 5) * 5;
          const xPos = item.transform[4];
          const list = linesByY.get(yKey) || [];
          list.push({ x: xPos, str: text });
          linesByY.set(yKey, list);
        }
      }

      const sortedYs = Array.from(linesByY.keys()).sort((a, b) => b - a);
      for (const y of sortedYs) {
        const lineParts = (linesByY.get(y) || [])
          .sort((a, b) => a.x - b.x)
          .map((p) => p.str);
        if (lineParts.length > 0) {
          rows.push(lineParts);
        }
      }
    }

    return parseRowsToPrizes(rows);
  }

  throw new Error("Format file tidak didukung. Gunakan .xlsx, .xls, .csv, atau .pdf.");
}