import { Participant, Prize, WinnerRecord } from "@/types/doorprize";

const STORAGE_KEY = "undi_in_state_v1";

export interface DoorprizeState {
  participants: Participant[];
  prizes: Prize[];
  winners: WinnerRecord[];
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
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DoorprizeState;
    if (
      Array.isArray(parsed.participants) &&
      Array.isArray(parsed.prizes) &&
      Array.isArray(parsed.winners)
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveDoorprizeState(state: DoorprizeState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Abaikan jika quota penuh
  }
}

export function clearDoorprizeState(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Abaikan
  }
}