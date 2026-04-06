import { useState } from "react";
import { setArenaMatch } from "@/lib/firebaseHelpers";
import type { ArenaId, BracketSlot, CurrentMatch, GroupId, MatchRecord, Tournament } from "@/lib/types";

interface PendingMatch {
  label: string;
  sublabel?: string;
  p1Id: string;
  p1Name: string;
  p2Id: string;
  p2Name: string;
  groupId?: GroupId;
  bracketSlot?: BracketSlot;
  accentColor: string;
}

interface Props {
  tournament: Tournament;
  matchHistory: MatchRecord[];
  arena1: CurrentMatch | null;
  arena2: CurrentMatch | null;
  suggestedArenaId: ArenaId;
  onClose: () => void;
}

const arenaLabel: Record<ArenaId, string> = { arena1: "ARENA 1", arena2: "ARENA 2" };
const arenaAccent: Record<ArenaId, string> = { arena1: "#ffd700", arena2: "#c084fc" };
const GROUP_COLORS: Record<GroupId, string> = { A: "#00e676", B: "#ff9100" };
const BRACKET_LABELS: Partial<Record<BracketSlot, string>> = {
  WB_QF1: "WB Quarter-Final 1", WB_QF2: "WB Quarter-Final 2",
  WB_QF3: "WB Quarter-Final 3", WB_QF4: "WB Quarter-Final 4",
  LB_QF1: "LB Quarter-Final 1", LB_QF2: "LB Quarter-Final 2",
  LB_R2_1: "LB Ronde 2A", LB_R2_2: "LB Ronde 2B",
  WB_SF1: "WB Semi-Final 1", WB_SF2: "WB Semi-Final 2",
  LB_SF: "LB Semi-Final",
  WB_F: "Winners Final", LB_R1: "LB Round 1",
  LB_F: "Losers Final", GF1: "Grand Final", GF2: "Grand Final 2 (Reset)",
};

function hasBeenPlayed(p1Id: string, p2Id: string, history: MatchRecord[], groupId?: GroupId, swissRound?: number) {
  return history.some((m) => {
    const sameMatch =
      (m.bluePlayerId === p1Id && m.redPlayerId === p2Id) ||
      (m.bluePlayerId === p2Id && m.redPlayerId === p1Id);
    if (!sameMatch) return false;
    if (groupId && m.groupId !== groupId) return false;
    if (swissRound && m.swissRound !== swissRound) return false;
    return true;
  });
}

function isPlayerBusy(playerId: string, arena1: CurrentMatch | null, arena2: CurrentMatch | null): boolean {
  const inArena = (a: CurrentMatch | null) =>
    !!a && (a.bluePlayerId === playerId || a.redPlayerId === playerId);
  return inArena(arena1) || inArena(arena2);
}

export default function PendingMatchesModal({
  tournament, matchHistory, arena1, arena2, suggestedArenaId, onClose,
}: Props) {
  const [starting, setStarting] = useState<string | null>(null);
  const currentRound = tournament.currentRound ?? 1;
  const stage = tournament.stage;

  // ── Build pending match list ──────────────────────────────────────────────
  const pending: PendingMatch[] = [];

  if (stage === "group") {
    for (const gid of ["A", "B"] as GroupId[]) {
      const pairings = tournament.swissRounds?.[`${gid}_${currentRound}`] ?? [];
      for (const p of pairings) {
        if (!p.p2Id || !p.p2Name) continue;
        if (hasBeenPlayed(p.p1Id, p.p2Id, matchHistory, gid, currentRound)) continue;
        if (isPlayerBusy(p.p1Id, arena1, arena2)) continue;
        if (isPlayerBusy(p.p2Id, arena1, arena2)) continue;
        pending.push({
          label: `Grup ${gid}`,
          sublabel: `Ronde ${currentRound}`,
          p1Id: p.p1Id, p1Name: p.p1Name,
          p2Id: p.p2Id, p2Name: p.p2Name,
          groupId: gid,
          accentColor: GROUP_COLORS[gid],
        });
      }
    }
  } else if (stage === "finals") {
    const bracket = tournament.bracket ?? {};
    const slotOrder: BracketSlot[] = [
      "WB_QF1", "WB_QF2", "WB_QF3", "WB_QF4",
      "LB_QF1", "LB_QF2",
      "WB_SF1", "WB_SF2", "LB_R1",
      "LB_R2_1", "LB_R2_2",
      "WB_F", "LB_SF",
      "LB_F", "GF1", "GF2",
    ];
    for (const slot of slotOrder) {
      const m = bracket[slot];
      if (!m || !m.p1Id || !m.p2Id || m.winnerId) continue;
      if (isPlayerBusy(m.p1Id, arena1, arena2)) continue;
      if (isPlayerBusy(m.p2Id, arena1, arena2)) continue;
      pending.push({
        label: BRACKET_LABELS[slot] ?? slot,
        p1Id: m.p1Id, p1Name: m.p1Name!,
        p2Id: m.p2Id, p2Name: m.p2Name!,
        bracketSlot: slot,
        accentColor: "#ffd700",
      });
    }
  }

  const matchNumber = matchHistory.length + 1;
  const suggestAccent = arenaAccent[suggestedArenaId];
  const arena1Busy = !!arena1;
  const arena2Busy = !!arena2;

  async function startMatch(pm: PendingMatch, arenaId: ArenaId, num: number) {
    const key = `${pm.p1Id}|${pm.p2Id}|${arenaId}`;
    setStarting(key);
    const match: CurrentMatch = {
      arenaId,
      bluePlayerId: pm.p1Id,
      blueName: pm.p1Name,
      redPlayerId: pm.p2Id,
      redName: pm.p2Name,
      blueScore: 0, redScore: 0,
      matchNumber: num,
      actionLog: [],
      ...(stage === "group" ? { stage: "group", groupId: pm.groupId, swissRound: currentRound } : {}),
      ...(stage === "finals" ? { stage: "finals", bracketSlot: pm.bracketSlot } : {}),
    };
    await setArenaMatch(arenaId, match);
    setStarting(null);
    onClose();
  }

  return (
    <div
      className="modal-wrap open"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="modal"
        style={{
          maxWidth: 560,
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          maxHeight: "90vh",
        }}
      >
        {/* ── FIXED HEADER ──────────────────────────────────────────────── */}
        <div style={{ padding: "20px 20px 14px", flexShrink: 0 }}>
          <div style={{ textAlign: "center", marginBottom: 14 }}>
            <div style={{
              fontFamily: "'Orbitron',monospace",
              fontSize: 14, fontWeight: 900, letterSpacing: 3,
              color: suggestAccent,
              textShadow: `0 0 20px ${suggestAccent}55`,
              marginBottom: 4,
            }}>
              PILIH PERTANDINGAN BERIKUTNYA
            </div>
            <div style={{ fontSize: 10, color: "rgba(255,255,255,0.35)", letterSpacing: 1, fontFamily: "'Orbitron',monospace" }}>
              {stage === "group" ? `SWISS RONDE ${currentRound}` : "FINAL STAGE"}
              {" · "}
              {pending.length} pertandingan tersedia
            </div>
          </div>

          {/* Arena status chips */}
          <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
            {(["arena1", "arena2"] as ArenaId[]).map((aid) => {
              const busy = aid === "arena1" ? arena1Busy : arena2Busy;
              const acc = arenaAccent[aid];
              const isSuggested = aid === suggestedArenaId;
              return (
                <div key={aid} style={{
                  padding: "4px 14px", borderRadius: 100,
                  border: `1px solid ${busy ? "rgba(255,255,255,0.1)" : acc + "55"}`,
                  background: busy ? "rgba(255,255,255,0.03)" : `${acc}11`,
                  color: busy ? "rgba(255,255,255,0.25)" : acc,
                  fontFamily: "'Orbitron',monospace", fontSize: 8, letterSpacing: 2,
                  display: "flex", alignItems: "center", gap: 5,
                }}>
                  <span style={{
                    width: 6, height: 6, borderRadius: "50%",
                    background: busy ? "rgba(255,255,255,0.2)" : acc,
                    boxShadow: !busy ? `0 0 6px ${acc}` : "none",
                    flexShrink: 0,
                  }} />
                  {arenaLabel[aid]}
                  {busy ? " · BERJALAN" : isSuggested ? " · BEBAS ★" : " · BEBAS"}
                </div>
              );
            })}
          </div>

          <div style={{ height: 1, background: "rgba(255,255,255,0.07)", marginTop: 14 }} />
        </div>

        {/* ── SCROLLABLE MATCH LIST ──────────────────────────────────────── */}
        <div style={{
          flex: 1,
          overflowY: "auto",
          padding: "12px 20px",
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}>
          {pending.length === 0 ? (
            <div style={{ textAlign: "center", padding: "40px 0" }}>
              <div style={{ fontSize: 28, marginBottom: 8 }}>✓</div>
              <div style={{ fontFamily: "'Orbitron',monospace", fontSize: 11, color: "#00e676", letterSpacing: 2, marginBottom: 6 }}>
                SEMUA SELESAI
              </div>
              <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)" }}>
                Tidak ada pertandingan tersisa di ronde ini.
              </div>
            </div>
          ) : pending.map((pm, idx) => {
            const acc = pm.accentColor;
            return (
              <div key={idx} style={{
                border: `1px solid ${acc}33`,
                borderRadius: 12,
                background: `${acc}07`,
                overflow: "hidden",
                flexShrink: 0,
              }}>
                {/* Match info */}
                <div style={{ padding: "12px 14px 10px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 10 }}>
                    <span style={{
                      padding: "2px 8px", borderRadius: 5,
                      border: `1px solid ${acc}44`, background: `${acc}15`,
                      color: acc, fontFamily: "'Orbitron',monospace", fontSize: 8, letterSpacing: 1,
                    }}>
                      {pm.label}
                    </span>
                    {pm.sublabel && (
                      <span style={{ fontSize: 9, color: "rgba(255,255,255,0.3)", fontFamily: "'Orbitron',monospace" }}>
                        {pm.sublabel}
                      </span>
                    )}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{
                      flex: 1, fontFamily: "'Orbitron',monospace",
                      fontSize: 13, fontWeight: 700, color: "#00aaff",
                      overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                    }}>
                      {pm.p1Name}
                    </span>
                    <span style={{
                      color: "rgba(255,255,255,0.3)", fontFamily: "'Orbitron',monospace",
                      fontSize: 11, flexShrink: 0,
                    }}>
                      VS
                    </span>
                    <span style={{
                      flex: 1, fontFamily: "'Orbitron',monospace",
                      fontSize: 13, fontWeight: 700, color: "#ff2a2a",
                      textAlign: "right",
                      overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                    }}>
                      {pm.p2Name}
                    </span>
                  </div>
                </div>

                {/* Arena buttons */}
                <div style={{
                  display: "flex", gap: 8,
                  padding: "10px 14px",
                  borderTop: `1px solid ${acc}22`,
                  background: "rgba(0,0,0,0.15)",
                }}>
                  {(["arena1", "arena2"] as ArenaId[]).map((aid) => {
                    const busy = aid === "arena1" ? arena1Busy : arena2Busy;
                    const acc2 = arenaAccent[aid];
                    const key = `${pm.p1Id}|${pm.p2Id}|${aid}`;
                    const isLoading = starting === key;
                    const isSuggested = aid === suggestedArenaId && !busy;
                    return (
                      <button
                        key={aid}
                        disabled={busy || !!starting}
                        onClick={() => startMatch(pm, aid, matchNumber + idx)}
                        style={{
                          flex: 1,
                          padding: "12px 8px",
                          fontFamily: "'Orbitron',monospace",
                          fontSize: 10, letterSpacing: 1.5, fontWeight: 700,
                          display: "flex", flexDirection: "column",
                          alignItems: "center", justifyContent: "center", gap: 3,
                          background: busy
                            ? "rgba(255,255,255,0.03)"
                            : isSuggested
                            ? `linear-gradient(135deg, ${acc2}44, ${acc2}22)`
                            : `linear-gradient(135deg, ${acc2}28, ${acc2}12)`,
                          border: busy
                            ? "1px solid rgba(255,255,255,0.08)"
                            : isSuggested
                            ? `2px solid ${acc2}bb`
                            : `1px solid ${acc2}55`,
                          borderRadius: 10,
                          color: busy ? "rgba(255,255,255,0.2)" : acc2,
                          cursor: busy ? "not-allowed" : "pointer",
                          transition: "all 0.15s",
                          boxShadow: !busy && isSuggested ? `0 0 14px ${acc2}44` : "none",
                        }}
                      >
                        {busy ? (
                          <>
                            <span style={{ fontSize: 16 }}>⏸</span>
                            <span style={{ fontSize: 8, letterSpacing: 1 }}>BERJALAN</span>
                            <span style={{ fontSize: 9, opacity: 0.7 }}>{arenaLabel[aid]}</span>
                          </>
                        ) : isLoading ? (
                          <>
                            <span style={{ fontSize: 16 }}>⚡</span>
                            <span style={{ fontSize: 8 }}>MEMULAI...</span>
                          </>
                        ) : (
                          <>
                            <span style={{ fontSize: 20 }}>▶</span>
                            <span style={{ fontSize: 11 }}>{arenaLabel[aid]}</span>
                            {isSuggested && (
                              <span style={{ fontSize: 7, opacity: 0.8, letterSpacing: 1 }}>★ DISARANKAN</span>
                            )}
                          </>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* ── FIXED FOOTER ──────────────────────────────────────────────── */}
        <div style={{
          flexShrink: 0,
          padding: "12px 20px 18px",
          borderTop: "1px solid rgba(255,255,255,0.07)",
          display: "flex",
          justifyContent: "center",
        }}>
          <button
            className="btn-secondary"
            onClick={onClose}
            style={{ fontSize: 10, padding: "9px 32px" }}
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
