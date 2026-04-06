export type ArenaId = "arena1" | "arena2";
export type TournamentStatus = "idle" | "running" | "finished";
export type TournamentStage = "group" | "finals";
export type GroupId = "A" | "B";
export type BracketSlot =
  // 6-player preliminary
  | "PRE1" | "PRE2"
  // 8-player quarter-finals (WB)
  | "WB_QF1" | "WB_QF2" | "WB_QF3" | "WB_QF4"
  // 8-player losers bracket
  | "LB_QF1" | "LB_QF2" | "LB_R2_1" | "LB_R2_2" | "LB_SF"
  // shared slots (4- and 8-player)
  | "WB_SF1" | "WB_SF2" | "LB_R1" | "WB_F" | "LB_F"
  // grand final
  | "GF1" | "GF2";

export const SWISS_TOTAL_ROUNDS = 6;

export interface Player {
  id: string;
  name: string;
  groupId?: GroupId;
  beyblades: [string, string, string];
  createdAt: number;
}

export interface MatchRecord {
  id: string;
  arenaId: ArenaId;
  groupId?: GroupId;
  stage?: TournamentStage;
  bracketSlot?: BracketSlot;
  swissRound?: number;
  matchNumber: number;
  bluePlayerId: string;
  blueName: string;
  blueScore: number;
  redPlayerId: string;
  redName: string;
  redScore: number;
  winnerId: string | null;
  winnerName: string | null;
  isDraw: boolean;
  finishedAt: number;
  actionLog?: ActionLog[];
}

export interface CurrentMatch {
  arenaId: ArenaId;
  groupId?: GroupId;
  stage?: TournamentStage;
  bracketSlot?: BracketSlot;
  swissRound?: number;
  bluePlayerId: string;
  blueName: string;
  redPlayerId: string;
  redName: string;
  blueScore: number;
  redScore: number;
  matchNumber: number;
  actionLog: ActionLog[];
}

export interface ActionLog {
  id: string;
  team: "blue" | "red";
  teamName: string;
  reason: string;
  delta: number;
  blueAfter: number;
  redAfter: number;
  time: string;
}

export interface SwissPairing {
  p1Id: string;
  p1Name: string;
  p2Id: string | null;
  p2Name: string | null;
}

export interface BracketMatch {
  p1Id: string | null;
  p1Name: string | null;
  p2Id: string | null;
  p2Name: string | null;
  winnerId: string | null;
  winnerName: string | null;
  loserId: string | null;
  loserName: string | null;
}

export interface Tournament {
  status: TournamentStatus;
  stage: TournamentStage;
  name?: string;
  startedAt: number | null;
  stoppedAt: number | null;
  currentRound: number;
  roundsGenerated: number;
  totalRounds: number;
  finalistsPerGroup: number;
  swissRounds: Record<string, SwissPairing[]>;
  bracket: Partial<Record<BracketSlot, BracketMatch>>;
  champion: string | null;
  championName: string | null;
  second: string | null;
  secondName: string | null;
  third: string | null;
  thirdName: string | null;
}

export interface HallOfFameEntry {
  id: string;
  name: string;
  champion: string | null;
  championName: string | null;
  championBeyblades?: [string, string, string];
  second: string | null;
  secondName: string | null;
  secondBeyblades?: [string, string, string];
  third: string | null;
  thirdName: string | null;
  thirdBeyblades?: [string, string, string];
  startedAt: number;
  endedAt: number;
  totalRounds: number;
  totalMatches: number;
  players: { id: string; name: string }[];
  matchHistory: Omit<MatchRecord, "id">[];
}
