import { Participant, Prize, WinnerRecord } from "@/types/doorprize";

const STORAGE_KEY = "undi_in_state_v1";
const FILE_DB_NAME = "undi_in_files_v1";
const FILE_STORE_NAME = "imported_prize_files";

export interface DoorprizeState {
  participants: Participant[];
  prizes: Prize[];
  winners: WinnerRecord[];
}

export interface ImportedPrizeFileInfo {
  id: string;
  name: string;
  type: string;
  size: number;
  lastModified: number;
  importedAt: number;
}

interface ImportedPrizeFileRecord extends ImportedPrizeFileInfo {
  fileData: Blob;
}

function openImportedFilesDatabase(): Promise<IDBDatabase> {
  if (typeof window === "undefined" || !window.indexedDB) {
    return Promise.reject(
      new Error("Penyimpanan file browser tidak tersedia.")
    );
  }

  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(FILE_DB_NAME, 1);

    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(FILE_STORE_NAME)) {
        database.createObjectStore(FILE_STORE_NAME, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error || new Error("Gagal membuka penyimpanan file."));
    request.onblocked = () =>
      reject(new Error("Penyimpanan file sedang diblokir oleh tab lain."));
  });
}

function runImportedFilesTransaction<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return openImportedFilesDatabase().then(
    (database) =>
      new Promise((resolve, reject) => {
        const transaction = database.transaction(FILE_STORE_NAME, mode);
        const request = run(transaction.objectStore(FILE_STORE_NAME));
        let result: T;

        request.onsuccess = () => {
          result = request.result;
        };
        request.onerror = () => {
          database.close();
          reject(request.error || new Error("Gagal mengakses file tersimpan."));
        };
        transaction.oncomplete = () => {
          database.close();
          resolve(result);
        };
        transaction.onerror = () => {
          database.close();
          reject(
            transaction.error || new Error("Gagal menyimpan perubahan file.")
          );
        };
        transaction.onabort = () => {
          database.close();
          reject(
            transaction.error || new Error("Penyimpanan file dibatalkan.")
          );
        };
      })
  );
}

export function createInitialParticipants(count: number): Participant[] {
  const safeCount = Math.max(1, Math.min(9999, Math.floor(count)));
  return Array.from({ length: safeCount }, (_, idx) => ({
    number: idx + 1,
    status: "active",
  }));
}

export function getFreshInitialState(): DoorprizeState {
  return {
    participants: createInitialParticipants(77),
    prizes: [],
    winners: [],
  };
}

export function loadDoorprizeState(): DoorprizeState | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;

  let parsed: DoorprizeState;
  try {
    parsed = JSON.parse(raw) as DoorprizeState;
  } catch {
    throw new Error(
      "Data tersimpan tidak dapat dibaca. Reset data untuk memulai kembali."
    );
  }

  if (
    !Array.isArray(parsed.participants) ||
    !Array.isArray(parsed.prizes) ||
    !Array.isArray(parsed.winners)
  ) {
    throw new Error(
      "Format data tersimpan tidak valid. Reset data untuk memulai kembali."
    );
  }

  return parsed;
}

export function saveDoorprizeState(state: DoorprizeState): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function clearDoorprizeState(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(STORAGE_KEY);
}

export async function saveImportedPrizeFile(
  file: File
): Promise<ImportedPrizeFileInfo> {
  const info: ImportedPrizeFileInfo = {
    id: `import-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: file.name,
    type: file.type,
    size: file.size,
    lastModified: file.lastModified,
    importedAt: Date.now(),
  };
  const record: ImportedPrizeFileRecord = {
    ...info,
    fileData: file.slice(0, file.size, file.type),
  };

  await runImportedFilesTransaction("readwrite", (store) =>
    store.put(record)
  );
  return info;
}

export async function loadImportedPrizeFiles(): Promise<
  ImportedPrizeFileInfo[]
> {
  const records = await runImportedFilesTransaction(
    "readonly",
    (store) => store.getAll() as IDBRequest<ImportedPrizeFileRecord[]>
  );
  return records
    .map(({ id, name, type, size, lastModified, importedAt }) => ({
      id,
      name,
      type,
      size,
      lastModified,
      importedAt,
    }))
    .sort((a, b) => b.importedAt - a.importedAt);
}

export async function getImportedPrizeFile(id: string): Promise<File | null> {
  const record = await runImportedFilesTransaction(
    "readonly",
    (store) => store.get(id) as IDBRequest<ImportedPrizeFileRecord | undefined>
  );
  if (!record) return null;

  return new File([record.fileData], record.name, {
    type: record.type,
    lastModified: record.lastModified,
  });
}

export async function clearImportedPrizeFiles(): Promise<void> {
  await runImportedFilesTransaction("readwrite", (store) => store.clear());
}