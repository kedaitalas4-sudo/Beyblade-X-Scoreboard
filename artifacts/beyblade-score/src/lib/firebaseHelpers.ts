import { ref, push, set, remove, update, onValue, off } from "firebase/database";
import { db } from "./firebase";
import type { ArenaId, GroupId, Player, MatchRecord, CurrentMatch, ActionLog, SwissPairing, BracketSlot, BracketMatch, Tournament, HallOfFameEntry } from "./types";
import { SWISS_TOTAL_ROUNDS } from "./types";

// ─── Players ──────────────────────────────────────────────────────────────────

function normalizeBeyblades(raw: unknown): [string, string, string] {
  if (Array.isArray(raw)) return raw as [string, string, string];
  const o = raw as Record<number, string> | null | undefined;
  return [o?.[0] ?? "", o?.[1] ?? "", o?.[2] ?? ""];
}

export function subscribeToPlayers(callback: (players: Player[]) => void) {
  const r = ref(db, "players");
  const handler = onValue(r, (snap) => {
    const val = snap.val() || {};
    const players: Player[] = Object.entries(val).map(([id, data]) => {
      const d = data as Omit<Player, "id">;
      return { id, ...d, beyblades: normalizeBeyblades(d.beyblades) };
    });
    players.sort((a, b) => a.createdAt - b.createdAt);
    callback(players);
  });
  return () => off(r, "value", handler);
}

export function addPlayer(name: string, beyblades: [string, string, string] = ["", "", ""]) {
  return push(ref(db, "players"), { name, beyblades, createdAt: Date.now() });
}

export function removePlayer(id: string) {
  return remove(ref(db, `players/${id}`));
}

export function updatePlayer(id: string, name: string, beyblades: [string, string, string]) {
  return update(ref(db, `players/${id}`), { name, beyblades });
}

// ─── Match History ─────────────────────────────────────────────────────────────

function normalizeActionLog(raw: unknown): ActionLog[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw as ActionLog[];
  return Object.values(raw as Record<string, ActionLog>);
}

export function subscribeToMatchHistory(callback: (matches: MatchRecord[]) => void) {
  const r = ref(db, "matchHistory");
  const handler = onValue(r, (snap) => {
    const val = snap.val() || {};
    const matches: MatchRecord[] = Object.entries(val).map(([id, data]) => {
      const d = data as Omit<MatchRecord, "id">;
      return { id, ...d, actionLog: normalizeActionLog((d as Record<string, unknown>).actionLog) };
    });
    matches.sort((a, b) => b.finishedAt - a.finishedAt);
    callback(matches);
  });
  return () => off(r, "value", handler);
}

function stripUndef(obj: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));
}

export async function saveMatchRecord(record: Omit<MatchRecord, "id">) {
  return push(ref(db, "matchHistory"), stripUndef(record as Record<string, unknown>));
}

export async function clearAllMatchHistory() {
  return remove(ref(db, "matchHistory"));
}

// ─── Arenas ────────────────────────────────────────────────────────────────────

export function subscribeToArena(arenaId: ArenaId, callback: (match: CurrentMatch | null) => void) {
  const r = ref(db, `arenas/${arenaId}`);
  const handler = onValue(r, (snap) => {
    callback(snap.val() ? (snap.val() as CurrentMatch) : null);
  });
  return () => off(r, "value", handler);
}

export async function setArenaMatch(arenaId: ArenaId, match: CurrentMatch) {
  return set(ref(db, `arenas/${arenaId}`), stripUndef(match as Record<string, unknown>));
}

export async function updateArenaScore(arenaId: ArenaId, blueScore: number, redScore: number, actionLog: ActionLog[]) {
  return update(ref(db, `arenas/${arenaId}`), { blueScore, redScore, actionLog });
}

export async function clearArenaMatch(arenaId: ArenaId) {
  return remove(ref(db, `arenas/${arenaId}`));
}

// ─── Tournament ────────────────────────────────────────────────────────────────

export function subscribeToTournament(callback: (t: Tournament | null) => void) {
  const r = ref(db, "tournament");
  const handler = onValue(r, (snap) => {
    const val = snap.val();
    if (!val) { callback(null); return; }
    // Normalize swissRounds: Firebase may return object instead of array
    const rawRounds = (val.swissRounds || {}) as Record<string, Record<string, SwissPairing>>;
    const swissRounds: Record<string, SwissPairing[]> = {};
    for (const key of Object.keys(rawRounds)) {
      const rd = rawRounds[key];
      swissRounds[key] = typeof rd === "object" ? (Object.values(rd) as SwissPairing[]) : [];
    }
    callback({ ...val, swissRounds } as Tournament);
  });
  return () => off(r, "value", handler);
}

// ─── Swiss Pairing ─────────────────────────────────────────────────────────────

type Standing = { id: string; name: string; wins: number; score: number; hadBye: boolean };

/**
 * Backtracking Swiss pairing.
 * Tries every combination to find a complete set of non-rematch pairs.
 * Returns null only if truly impossible (e.g. all opponents already played).
 */
function pairBacktrack(
  pool: Standing[],
  played: Set<string>,
): SwissPairing[] | null {
  if (pool.length === 0) return [];

  // Odd player: assign bye to the lowest-ranked player who hasn't had one yet
  if (pool.length === 1) {
    return [{ p1Id: pool[0].id, p1Name: pool[0].name, p2Id: null, p2Name: null }];
  }

  const [first, ...rest] = pool;

  // Try each candidate in order (sorted by standing, so closest-ranked first)
  for (let i = 0; i < rest.length; i++) {
    const opp = rest[i];
    if (played.has(`${first.id}|${opp.id}`)) continue; // skip rematch

    // Try pairing first with opp
    const remaining = rest.filter((_, j) => j !== i);
    const sub = pairBacktrack(remaining, played);
    if (sub !== null) {
      return [
        { p1Id: first.id, p1Name: first.name, p2Id: opp.id, p2Name: opp.name },
        ...sub,
      ];
    }
  }

  // Backtracking failed — no non-rematch complete pairing possible from this state.
  // This means the caller should try a different earlier pairing.
  return null;
}

function computeSwissPairings(
  groupPlayers: Player[],
  groupHistory: MatchRecord[],
  byedIds: Set<string> = new Set(),
): SwissPairing[] {
  // Compute standings within group (wins desc, then total score desc)
  // byedIds players get +1 win (automatic bye win)
  const standings: Standing[] = groupPlayers.map((p) => {
    const ms = groupHistory.filter((m) => m.bluePlayerId === p.id || m.redPlayerId === p.id);
    const matchWins = ms.filter((m) => m.winnerId === p.id).length;
    const byeWin = byedIds.has(p.id) ? 1 : 0;
    const wins = matchWins + byeWin;
    const score = ms.reduce((s, m) => s + (m.bluePlayerId === p.id ? m.blueScore : m.redScore), 0);
    const hadBye = byedIds.has(p.id);
    return { id: p.id, name: p.name, wins, score, hadBye };
  }).sort((a, b) => b.wins !== a.wins ? b.wins - a.wins : b.score - a.score);

  // Build played-set from all group history (hard rematch prevention)
  const played = new Set<string>();
  groupHistory.forEach((m) => {
    if (m.bluePlayerId && m.redPlayerId) {
      played.add(`${m.bluePlayerId}|${m.redPlayerId}`);
      played.add(`${m.redPlayerId}|${m.bluePlayerId}`);
    }
  });

  // Handle odd group: give bye to lowest-ranked player who hasn't had one
  let pool = [...standings];
  let byePlayer: Standing | null = null;

  if (pool.length % 2 === 1) {
    // Find the lowest-ranked player without a bye yet; fallback to absolute lowest
    const byeIdx = (() => {
      for (let i = pool.length - 1; i >= 0; i--) {
        if (!pool[i].hadBye) return i;
      }
      return pool.length - 1;
    })();
    byePlayer = pool[byeIdx];
    pool = pool.filter((_, i) => i !== byeIdx);
  }

  // Run backtracking on the even pool
  const result = pairBacktrack(pool, played);

  const pairings: SwissPairing[] = result ?? (() => {
    // Truly no non-rematch solution (very small group, many rounds played).
    // Fall back to greedy but minimize rematches.
    const greedy: SwissPairing[] = [];
    const p = [...pool];
    while (p.length >= 2) {
      const a = p.shift()!;
      let idx = p.findIndex((b) => !played.has(`${a.id}|${b.id}`));
      if (idx === -1) idx = 0;
      const b = p.splice(idx, 1)[0];
      greedy.push({ p1Id: a.id, p1Name: a.name, p2Id: b.id, p2Name: b.name });
    }
    return greedy;
  })();

  // Add bye entry at the end if needed
  if (byePlayer) {
    pairings.push({ p1Id: byePlayer.id, p1Name: byePlayer.name, p2Id: null, p2Name: null });
  }

  return pairings;
}

// ─── Start / Stop / Reset ─────────────────────────────────────────────────────

export async function startTournament(
  players: Player[],
  totalRounds: number = SWISS_TOTAL_ROUNDS,
  name: string = "Turnamen",
  finalistsPerGroup: number = 2,
) {
  // Randomly shuffle then split: first half → A, rest → B
  const shuffled = [...players].sort(() => Math.random() - 0.5);
  const half = Math.ceil(shuffled.length / 2);
  const assignments: Record<string, GroupId> = {};
  shuffled.forEach((p, i) => { assignments[p.id] = i < half ? "A" : "B"; });

  // Batch-write groupId to each player
  const batchUpdates: Record<string, GroupId> = {};
  for (const [playerId, groupId] of Object.entries(assignments)) {
    batchUpdates[`players/${playerId}/groupId`] = groupId;
  }
  await update(ref(db), batchUpdates);

  // Generate round 1 Swiss pairings for each group
  const swissRounds: Record<string, Record<string, SwissPairing>> = {};
  for (const groupId of ["A", "B"] as GroupId[]) {
    const group = shuffled.filter((p) => assignments[p.id] === groupId);
    const pairings = computeSwissPairings(group, []);
    const obj: Record<string, SwissPairing> = {};
    pairings.forEach((p, i) => { obj[i] = p; });
    swissRounds[`${groupId}_1`] = obj;
  }

  return set(ref(db, "tournament"), {
    status: "running",
    stage: "group",
    name: name.trim() || "Turnamen",
    startedAt: Date.now(),
    stoppedAt: null,
    currentRound: 1,
    roundsGenerated: 1,
    totalRounds,
    finalistsPerGroup,
    swissRounds,
    bracket: {},
    champion: null,
    championName: null,
  });
}

export async function generateNextSwissRound(players: Player[], matchHistory: MatchRecord[], tournament: Tournament) {
  const nextRound = tournament.roundsGenerated + 1;
  const maxRounds = tournament.totalRounds ?? SWISS_TOTAL_ROUNDS;
  if (nextRound > maxRounds) return;

  const updates: Record<string, unknown> = {
    "tournament/currentRound": nextRound,
    "tournament/roundsGenerated": nextRound,
  };

  for (const groupId of ["A", "B"] as GroupId[]) {
    const groupPlayers = players.filter((p) => p.groupId === groupId);
    const groupHistory = matchHistory.filter((m) => m.groupId === groupId && (m.stage === "group" || !m.stage));

    // Collect which players have already received a bye in any previous round
    const byedIds = new Set<string>();
    for (let r = 1; r < nextRound; r++) {
      const roundPairings = tournament.swissRounds?.[`${groupId}_${r}`] ?? [];
      for (const p of roundPairings) {
        if (!p.p2Id) byedIds.add(p.p1Id);
      }
    }

    const pairings = computeSwissPairings(groupPlayers, groupHistory, byedIds);
    const obj: Record<string, SwissPairing> = {};
    pairings.forEach((p, i) => { obj[i] = p; });
    updates[`tournament/swissRounds/${groupId}_${nextRound}`] = obj;
  }

  return update(ref(db), updates);
}

// ─── Finals ────────────────────────────────────────────────────────────────────

/** Count how many bye wins a player received in a given group's swissRounds. */
function countByeWins(playerId: string, groupId: GroupId, swissRounds?: Tournament["swissRounds"]): number {
  if (!swissRounds) return 0;
  let count = 0;
  for (const [key, pairings] of Object.entries(swissRounds)) {
    if (!key.startsWith(`${groupId}_`)) continue;
    const arr = Array.isArray(pairings) ? pairings : Object.values(pairings as Record<string, SwissPairing>);
    for (const p of arr) {
      if (!p.p2Id && p.p1Id === playerId) count++;
    }
  }
  return count;
}

function computeGroupStandings(
  groupPlayers: Player[],
  groupHistory: MatchRecord[],
  groupId: GroupId,
  swissRounds?: Tournament["swissRounds"],
) {
  return groupPlayers.map((p) => {
    const ms = groupHistory.filter((m) => m.bluePlayerId === p.id || m.redPlayerId === p.id);
    const matchWins = ms.filter((m) => m.winnerId === p.id).length;
    const byeWinCount = countByeWins(p.id, groupId, swissRounds);
    const wins = matchWins + byeWinCount;
    const losses = ms.filter((m) => !m.isDraw && m.winnerId !== null && m.winnerId !== p.id).length;
    const score = ms.reduce((s, m) => s + (m.bluePlayerId === p.id ? m.blueScore : m.redScore), 0);
    return { player: p, wins, losses, score };
  }).sort((a, b) => b.wins !== a.wins ? b.wins - a.wins : b.score - a.score);
}

export async function advanceToFinals(players: Player[], matchHistory: MatchRecord[], tournament: Tournament) {
  const fpg = tournament.finalistsPerGroup ?? 2;

  const getGroup = (gid: GroupId) => {
    const gPlayers = players.filter((p) => p.groupId === gid);
    const gHistory = matchHistory.filter((m) => m.groupId === gid && (m.stage === "group" || !m.stage));
    return computeGroupStandings(gPlayers, gHistory, gid, tournament.swissRounds);
  };

  const standA = getGroup("A");
  const standB = getGroup("B");

  const em = (): BracketMatch => ({
    p1Id: null, p1Name: null, p2Id: null, p2Name: null,
    winnerId: null, winnerName: null, loserId: null, loserName: null,
  });

  // ── 1 per group → direct Grand Final ─────────────────────────────────────
  if (fpg === 1) {
    const a1 = standA[0]?.player;
    const b1 = standB[0]?.player;
    if (!a1 || !b1) return;
    const bracket: Partial<Record<BracketSlot, BracketMatch>> = {
      GF1: { ...em(), p1Id: a1.id, p1Name: a1.name, p2Id: b1.id, p2Name: b1.name },
    };
    return update(ref(db), { "tournament/stage": "finals", "tournament/bracket": bracket });
  }

  // ── 2 per group → 4-player double elimination ─────────────────────────────
  if (fpg === 2) {
    const a1 = standA[0]?.player, a2 = standA[1]?.player;
    const b1 = standB[0]?.player, b2 = standB[1]?.player;
    if (!a1 || !a2 || !b1 || !b2) return;

    // Seeding: WB_SF1 = A1 vs B2, WB_SF2 = B1 vs A2 (cross-seed)
    const bracket: Partial<Record<BracketSlot, BracketMatch>> = {
      WB_SF1: { ...em(), p1Id: a1.id, p1Name: a1.name, p2Id: b2.id, p2Name: b2.name },
      WB_SF2: { ...em(), p1Id: b1.id, p1Name: b1.name, p2Id: a2.id, p2Name: a2.name },
      WB_F: em(), LB_R1: em(), LB_F: em(), GF1: em(),
    };
    return update(ref(db), { "tournament/stage": "finals", "tournament/bracket": bracket });
  }

  // ── 3 per group → 6-player: preliminary + 4-player double elimination ─────
  if (fpg === 3) {
    const a1 = standA[0]?.player, a2 = standA[1]?.player, a3 = standA[2]?.player;
    const b1 = standB[0]?.player, b2 = standB[1]?.player, b3 = standB[2]?.player;
    if (!a1 || !a2 || !a3 || !b1 || !b2 || !b3) return;

    // PRE1: A2 vs B3 → winner to WB_SF1 p2 (vs A1)
    // PRE2: B2 vs A3 → winner to WB_SF2 p2 (vs B1)
    // A1 & B1 get byes (auto-seeded as p1 in WB Semis)
    const bracket: Partial<Record<BracketSlot, BracketMatch>> = {
      PRE1:  { ...em(), p1Id: a2.id, p1Name: a2.name, p2Id: b3.id, p2Name: b3.name },
      PRE2:  { ...em(), p1Id: b2.id, p1Name: b2.name, p2Id: a3.id, p2Name: a3.name },
      WB_SF1: { ...em(), p1Id: a1.id, p1Name: a1.name },  // p2 set when PRE1 done
      WB_SF2: { ...em(), p1Id: b1.id, p1Name: b1.name },  // p2 set when PRE2 done
      WB_F: em(), LB_R1: em(), LB_F: em(), GF1: em(),
    };
    return update(ref(db), { "tournament/stage": "finals", "tournament/bracket": bracket });
  }

  // ── 4 per group → 8-player: quarter-final + double elimination ────────────
  {
    const a1 = standA[0]?.player, a2 = standA[1]?.player,
          a3 = standA[2]?.player, a4 = standA[3]?.player;
    const b1 = standB[0]?.player, b2 = standB[1]?.player,
          b3 = standB[2]?.player, b4 = standB[3]?.player;
    if (!a1 || !a2 || !a3 || !a4 || !b1 || !b2 || !b3 || !b4) return;

    // WB Quarter-final cross-seeding:
    //   QF1: A1 vs B4  |  QF2: B1 vs A4  |  QF3: A2 vs B3  |  QF4: B2 vs A3
    // WB Semi:
    //   SF1 = QF1w vs QF4w  |  SF2 = QF2w vs QF3w  (cross to vary groups)
    // LB QF (QF losers):
    //   LB_QF1 = QF1L vs QF2L  |  LB_QF2 = QF3L vs QF4L
    // LB R2 (LB QF winners vs WB SF losers, cross-seeded):
    //   LB_R2_1 = LB_QF1w vs WB_SF2L  |  LB_R2_2 = LB_QF2w vs WB_SF1L
    const bracket: Partial<Record<BracketSlot, BracketMatch>> = {
      WB_QF1: { ...em(), p1Id: a1.id, p1Name: a1.name, p2Id: b4.id, p2Name: b4.name },
      WB_QF2: { ...em(), p1Id: b1.id, p1Name: b1.name, p2Id: a4.id, p2Name: a4.name },
      WB_QF3: { ...em(), p1Id: a2.id, p1Name: a2.name, p2Id: b3.id, p2Name: b3.name },
      WB_QF4: { ...em(), p1Id: b2.id, p1Name: b2.name, p2Id: a3.id, p2Name: a3.name },
      WB_SF1: em(), WB_SF2: em(),
      LB_QF1: em(), LB_QF2: em(),
      WB_F: em(),
      LB_R2_1: em(), LB_R2_2: em(),
      LB_SF: em(),
      LB_F: em(),
      GF1: em(),
    };
    return update(ref(db), { "tournament/stage": "finals", "tournament/bracket": bracket });
  }
}

export async function completeBracketMatch(
  slot: BracketSlot,
  winnerId: string,
  winnerName: string,
  loserId: string | null,
  loserName: string | null,
  isWBFinalistWin?: boolean,
  bracket?: Partial<Record<BracketSlot, BracketMatch>>,
) {
  const updates: Record<string, unknown> = {
    [`tournament/bracket/${slot}/winnerId`]: winnerId,
    [`tournament/bracket/${slot}/winnerName`]: winnerName,
    [`tournament/bracket/${slot}/loserId`]: loserId,
    [`tournament/bracket/${slot}/loserName`]: loserName,
  };

  const em = () => ({ p1Id: null, p1Name: null, p2Id: null, p2Name: null, winnerId: null, winnerName: null, loserId: null, loserName: null });
  const is8p = bracket != null && "WB_QF1" in bracket;

  switch (slot) {
    case "PRE1":
      // Winner → WB_SF1 p2; loser is eliminated (no LB for preliminary losers)
      updates["tournament/bracket/WB_SF1/p2Id"] = winnerId;
      updates["tournament/bracket/WB_SF1/p2Name"] = winnerName;
      break;
    case "PRE2":
      // Winner → WB_SF2 p2; loser eliminated
      updates["tournament/bracket/WB_SF2/p2Id"] = winnerId;
      updates["tournament/bracket/WB_SF2/p2Name"] = winnerName;
      break;
    // 8-player WB Quarter-finals
    case "WB_QF1":
      updates["tournament/bracket/WB_SF1/p1Id"] = winnerId;
      updates["tournament/bracket/WB_SF1/p1Name"] = winnerName;
      updates["tournament/bracket/LB_QF1/p1Id"] = loserId;
      updates["tournament/bracket/LB_QF1/p1Name"] = loserName;
      break;
    case "WB_QF2":
      // QF1+QF2 winners form WB_SF1 (top half); losers go to LB_QF1
      updates["tournament/bracket/WB_SF1/p2Id"] = winnerId;
      updates["tournament/bracket/WB_SF1/p2Name"] = winnerName;
      updates["tournament/bracket/LB_QF1/p2Id"] = loserId;
      updates["tournament/bracket/LB_QF1/p2Name"] = loserName;
      break;
    case "WB_QF3":
      // QF3+QF4 winners form WB_SF2 (bottom half); losers go to LB_QF2
      updates["tournament/bracket/WB_SF2/p1Id"] = winnerId;
      updates["tournament/bracket/WB_SF2/p1Name"] = winnerName;
      updates["tournament/bracket/LB_QF2/p1Id"] = loserId;
      updates["tournament/bracket/LB_QF2/p1Name"] = loserName;
      break;
    case "WB_QF4":
      updates["tournament/bracket/WB_SF2/p2Id"] = winnerId;
      updates["tournament/bracket/WB_SF2/p2Name"] = winnerName;
      updates["tournament/bracket/LB_QF2/p2Id"] = loserId;
      updates["tournament/bracket/LB_QF2/p2Name"] = loserName;
      break;
    // 8-player LB Quarter-finals
    case "LB_QF1":
      updates["tournament/bracket/LB_R2_1/p1Id"] = winnerId;
      updates["tournament/bracket/LB_R2_1/p1Name"] = winnerName;
      break;
    case "LB_QF2":
      updates["tournament/bracket/LB_R2_2/p1Id"] = winnerId;
      updates["tournament/bracket/LB_R2_2/p1Name"] = winnerName;
      break;
    // 8-player LB Round 2
    case "LB_R2_1":
      updates["tournament/bracket/LB_SF/p1Id"] = winnerId;
      updates["tournament/bracket/LB_SF/p1Name"] = winnerName;
      break;
    case "LB_R2_2":
      updates["tournament/bracket/LB_SF/p2Id"] = winnerId;
      updates["tournament/bracket/LB_SF/p2Name"] = winnerName;
      break;
    // 8-player LB Semi-final
    case "LB_SF":
      updates["tournament/bracket/LB_F/p1Id"] = winnerId;
      updates["tournament/bracket/LB_F/p1Name"] = winnerName;
      break;
    case "WB_SF1":
      updates["tournament/bracket/WB_F/p1Id"] = winnerId;
      updates["tournament/bracket/WB_F/p1Name"] = winnerName;
      if (is8p) {
        // 8p: WB_SF1 loser drops to LB_R2_2 p2 (cross-seeded with LB_QF2 winner)
        updates["tournament/bracket/LB_R2_2/p2Id"] = loserId;
        updates["tournament/bracket/LB_R2_2/p2Name"] = loserName;
      } else {
        updates["tournament/bracket/LB_R1/p1Id"] = loserId;
        updates["tournament/bracket/LB_R1/p1Name"] = loserName;
      }
      break;
    case "WB_SF2":
      updates["tournament/bracket/WB_F/p2Id"] = winnerId;
      updates["tournament/bracket/WB_F/p2Name"] = winnerName;
      if (is8p) {
        // 8p: WB_SF2 loser drops to LB_R2_1 p2 (cross-seeded with LB_QF1 winner)
        updates["tournament/bracket/LB_R2_1/p2Id"] = loserId;
        updates["tournament/bracket/LB_R2_1/p2Name"] = loserName;
      } else {
        updates["tournament/bracket/LB_R1/p2Id"] = loserId;
        updates["tournament/bracket/LB_R1/p2Name"] = loserName;
      }
      break;
    case "LB_R1":
      updates["tournament/bracket/LB_F/p1Id"] = winnerId;
      updates["tournament/bracket/LB_F/p1Name"] = winnerName;
      break;
    case "WB_F":
      updates["tournament/bracket/GF1/p1Id"] = winnerId;
      updates["tournament/bracket/GF1/p1Name"] = winnerName;
      updates["tournament/bracket/LB_F/p2Id"] = loserId;
      updates["tournament/bracket/LB_F/p2Name"] = loserName;
      break;
    case "LB_F":
      updates["tournament/bracket/GF1/p2Id"] = winnerId;
      updates["tournament/bracket/GF1/p2Name"] = winnerName;
      // Juara 3 = loser of LB Final
      if (loserId) {
        updates["tournament/third"] = loserId;
        updates["tournament/thirdName"] = loserName;
      }
      break;
    case "GF1": {
      if (isWBFinalistWin) {
        // WB finalist won GF1 → champion directly, no GF2
        updates["tournament/champion"] = winnerId;
        updates["tournament/championName"] = winnerName;
        // Juara 2 = LB finalist (loser of GF1)
        if (loserId) {
          updates["tournament/second"] = loserId;
          updates["tournament/secondName"] = loserName;
        }
        updates["tournament/status"] = "finished";
        updates["tournament/stoppedAt"] = Date.now();
      } else {
        // LB finalist won GF1 → need GF2 (bracket reset)
        updates["tournament/bracket/GF2"] = {
          ...em(),
          p1Id: winnerId, p1Name: winnerName,   // LB finalist continues
          p2Id: loserId, p2Name: loserName,      // WB finalist gets second chance
        };
      }
      break;
    }
    case "GF2":
      // Winner of GF2 is the tournament champion
      updates["tournament/champion"] = winnerId;
      updates["tournament/championName"] = winnerName;
      // Juara 2 = loser of GF2
      if (loserId) {
        updates["tournament/second"] = loserId;
        updates["tournament/secondName"] = loserName;
      }
      updates["tournament/status"] = "finished";
      updates["tournament/stoppedAt"] = Date.now();
      break;
  }

  return update(ref(db), updates);
}

export async function stopTournament() {
  return update(ref(db, "tournament"), { status: "finished", stoppedAt: Date.now() });
}

export async function resetTournament() {
  return remove(ref(db, "tournament"));
}

// ─── Hall of Fame ──────────────────────────────────────────────────────────────

export function subscribeToHallOfFame(callback: (entries: HallOfFameEntry[]) => void) {
  const r = ref(db, "hallOfFame");
  const handler = onValue(r, (snap) => {
    const val = snap.val() || {};
    const entries: HallOfFameEntry[] = Object.entries(val).map(([id, data]) => {
      const d = data as Omit<HallOfFameEntry, "id">;
      const rawHistory = (d as Record<string, unknown>).matchHistory;
      const matchHistory: Omit<MatchRecord, "id">[] = rawHistory
        ? Array.isArray(rawHistory)
          ? rawHistory
          : Object.values(rawHistory as Record<string, Omit<MatchRecord, "id">>)
        : [];
      const rawPlayers = (d as Record<string, unknown>).players;
      const players = rawPlayers
        ? Array.isArray(rawPlayers)
          ? rawPlayers
          : Object.values(rawPlayers as Record<string, { id: string; name: string }>)
        : [];
      function normBeyArr(raw: unknown): [string, string, string] | undefined {
        if (!raw) return undefined;
        if (Array.isArray(raw)) return raw as [string, string, string];
        const r = raw as Record<number, string>;
        return [r[0] ?? "", r[1] ?? "", r[2] ?? ""];
      }
      return {
        ...d, id, matchHistory, players,
        championBeyblades: normBeyArr((d as Record<string, unknown>).championBeyblades),
        secondBeyblades: normBeyArr((d as Record<string, unknown>).secondBeyblades),
        thirdBeyblades: normBeyArr((d as Record<string, unknown>).thirdBeyblades),
      } as HallOfFameEntry;
    });
    entries.sort((a, b) => b.startedAt - a.startedAt);
    callback(entries);
  });
  return () => off(r, "value", handler);
}

export async function archiveTournament(
  tournament: Tournament,
  matchHistory: MatchRecord[],
  players: Player[],
) {
  if (!tournament.startedAt) return;
  function normBeys(p?: Player): [string, string, string] | undefined {
    if (!p) return undefined;
    const b = p.beyblades;
    if (Array.isArray(b) && b.some((x) => x.trim())) return b;
    const r = b as unknown as Record<number, string>;
    const arr: [string, string, string] = [r?.[0] ?? "", r?.[1] ?? "", r?.[2] ?? ""];
    return arr.some((x) => x.trim()) ? arr : undefined;
  }
  const championPlayer = players.find((p) => p.id === tournament.champion);
  const secondPlayer   = players.find((p) => p.id === tournament.second);
  const thirdPlayer    = players.find((p) => p.id === tournament.third);

  const entry = stripUndef({
    name: tournament.name || "Turnamen",
    champion: tournament.champion ?? null,
    championName: tournament.championName ?? null,
    championBeyblades: normBeys(championPlayer) ?? null,
    second: tournament.second ?? null,
    secondName: tournament.secondName ?? null,
    secondBeyblades: normBeys(secondPlayer) ?? null,
    third: tournament.third ?? null,
    thirdName: tournament.thirdName ?? null,
    thirdBeyblades: normBeys(thirdPlayer) ?? null,
    startedAt: tournament.startedAt,
    endedAt: tournament.stoppedAt || Date.now(),
    totalRounds: tournament.totalRounds ?? null,
    totalMatches: matchHistory.length,
    players: players.map((p) => ({ id: p.id, name: p.name })),
    matchHistory: matchHistory.map(({ id: _id, ...rest }) =>
      stripUndef(rest as Record<string, unknown>)
    ),
  });
  return push(ref(db, "hallOfFame"), entry);
}

export async function archiveAndResetTournament(
  tournament: Tournament,
  matchHistory: MatchRecord[],
  players: Player[],
) {
  if (matchHistory.length > 0) {
    await archiveTournament(tournament, matchHistory, players);
  }
  await remove(ref(db, "tournament"));
  await remove(ref(db, "matchHistory"));
}
