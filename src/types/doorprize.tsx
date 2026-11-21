export type ActiveTab = "prep" | "stage" | "recap";

export type ParticipantStatus =
  | "active"
  | "taken_out"
  | "won_grand"
  | "won_regular";

export interface Participant {
  number: number; // 1 sampai N
  status: ParticipantStatus;
}

export interface Prize {
  id: string;
  name: string;
  totalQty: number;
  remainingQty: number;
  isGrandPrize: boolean;
}

export interface WinnerRecord {
  id: string;
  participantNumber: number;
  prizeId: string;
  prizeName: string;
  isGrandPrize: boolean;
  wonAt: string;
}