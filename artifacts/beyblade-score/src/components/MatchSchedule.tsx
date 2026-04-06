import { useState } from "react";
import type { ArenaId, BracketSlot, GroupId, MatchRecord, SwissPairing, Tournament } from "@/lib/types";
import { SWISS_TOTAL_ROUNDS } from "@/lib/types";
import BracketDiagram from "./BracketDiagram";

interface Props {
  tournament: Tournament;
  matchHistory: MatchRecord[];
  busyArenas: { arena1: boolean; arena2: boolean };
  onPlayBracketMatch: (slot: BracketSlot, arenaId: ArenaId) => void;
  onPlaySwissMatch: (pairing: SwissPairing, groupId: GroupId, arenaId: ArenaId) => void;
}

const GROUP_COLORS: Record<GroupId, string> = { A: "#00e676", B: "#ff9100" };


function PairingRow({
  pairing, groupId, matchHistory, round, onPlay, busyArenas,
}: {
  pairing: SwissPairing; groupId: GroupId; matchHistory: MatchRecord[]; round: number;
  onPlay?: (arenaId: ArenaId) => void;
  busyArenas?: { arena1: boolean; arena2: boolean };
}) {
  const color = GROUP_COLORS[groupId];
  const isBye = !pairing.p2Id;

  const result = isBye ? null : matchHistory.find(
    (m) =>
      m.groupId === groupId &&
      ((m.bluePlayerId === pairing.p1Id && m.redPlayerId === pairing.p2Id) ||
        (m.bluePlayerId === pairing.p2Id && m.redPlayerId === pairing.p1Id))
  ) ?? null;

  const isDone = isBye || result !== null;
  const isDraw = result?.isDraw;
  const p1wins = !isDraw && result?.winnerId === pairing.p1Id;
  const p2wins = !isDraw && result?.winnerId === pairing.p2Id;

  const p1Score = result
    ? result.bluePlayerId === pairing.p1Id ? result.blueScore : result.redScore
    : null;
  const p2Score = result
    ? result.bluePlayerId === pairing.p2Id ? result.blueScore : result.redScore
    : null;

  const canPlay = !isDone && !isBye && !!onPlay;

  return (
    <div style={{
      borderRadius: 9,
      border: isDone ? `1px solid ${color}33` : canPlay ? `1px solid ${color}55` : "1px solid rgba(255,255,255,0.06)",
      background: isDone ? `${color}05` : canPlay ? `${color}08` : "rgba(255,255,255,0.02)",
      boxShadow: canPlay ? `0 0 10px ${color}18` : "none",
      overflow: "hidden",
    }}>
      {/* Players row */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px" }}>
        {/* P1 */}
        <div style={{
          flex: 1, textAlign: "right",
          fontFamily: "'Rajdhani',sans-serif", fontSize: 13, fontWeight: 700,
          color: isDone ? (p1wins ? "#00aaff" : isDraw ? "rgba(255,255,255,0.6)" : "rgba(255,255,255,0.3)") : "#fff",
        }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
            <span>{p1wins && "🏆 "}{pairing.p1Name}</span>
            {isDone && p1Score !== null && (
              <span style={{ fontFamily: "'Orbitron',monospace", fontSize: 14, fontWeight: 900, color: p1wins ? "#00aaff" : "rgba(255,255,255,0.3)" }}>
                {p1Score}
              </span>
            )}
          </div>
        </div>

        {/* VS / Score */}
        <div style={{
          textAlign: "center", fontFamily: "'Orbitron',monospace",
          fontSize: 9, color: isDone ? (isDraw ? "#ffd700" : "rgba(255,255,255,0.2)") : "rgba(255,255,255,0.2)",
          minWidth: 30, flexShrink: 0,
        }}>
          {isBye ? "BYE" : isDone ? (isDraw ? "SERI" : "—") : "VS"}
        </div>

        {/* P2 */}
        <div style={{
          flex: 1,
          fontFamily: "'Rajdhani',sans-serif", fontSize: 13, fontWeight: 700,
          color: isDone ? (p2wins ? "#ff2a2a" : isDraw ? "rgba(255,255,255,0.6)" : "rgba(255,255,255,0.3)") : isBye ? "rgba(255,255,255,0.15)" : "#fff",
        }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span>{isBye ? "— BYE —" : pairing.p2Name}{p2wins && " 🏆"}</span>
            {isDone && !isBye && p2Score !== null && (
              <span style={{ fontFamily: "'Orbitron',monospace", fontSize: 14, fontWeight: 900, color: p2wins ? "#ff2a2a" : "rgba(255,255,255,0.3)" }}>
                {p2Score}
              </span>
            )}
          </div>
        </div>

        {/* Status dot */}
        <div style={{
          width: 7, height: 7, borderRadius: "50%", flexShrink: 0,
          background: isDone ? color : "rgba(255,255,255,0.1)",
          boxShadow: isDone ? `0 0 6px ${color}` : "none",
        }} />
      </div>

      {/* Arena buttons — only for pending match in current round */}
      {canPlay && (
        <div style={{ display: "flex", gap: 0, borderTop: `1px solid ${color}22` }}>
          {(["arena1", "arena2"] as ArenaId[]).map((arenaId) => {
            const isBusy = busyArenas?.[arenaId] ?? false;
            const isArena1 = arenaId === "arena1";
            const accentColor = isArena1 ? "#ffd700" : "#c084fc";
            const bgNormal = isArena1 ? "rgba(255,215,0,0.07)" : "rgba(192,132,252,0.07)";
            const bgHover = isArena1 ? "rgba(255,215,0,0.18)" : "rgba(192,132,252,0.18)";
            return (
              <button
                key={arenaId}
                onClick={() => !isBusy && onPlay(arenaId)}
                disabled={isBusy}
                title={isBusy ? `${isArena1 ? "Arena 1" : "Arena 2"} sedang dipakai` : undefined}
                style={{
                  flex: 1, padding: "6px 4px",
                  border: "none",
                  borderRight: isArena1 ? `1px solid ${color}22` : "none",
                  background: isBusy ? "rgba(255,255,255,0.03)" : bgNormal,
                  color: isBusy ? "rgba(255,255,255,0.2)" : accentColor,
                  fontFamily: "'Orbitron',monospace", fontSize: 8, letterSpacing: 1,
                  cursor: isBusy ? "not-allowed" : "pointer",
                  transition: "background 0.15s",
                }}
                onMouseEnter={(e) => { if (!isBusy) e.currentTarget.style.background = bgHover; }}
                onMouseLeave={(e) => { if (!isBusy) e.currentTarget.style.background = bgNormal; }}
              >
                {isBusy ? `● ${isArena1 ? "ARENA 1" : "ARENA 2"} BERJALAN` : `⚔ ${isArena1 ? "ARENA 1" : "ARENA 2"}`}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}


export default function MatchSchedule({ tournament, matchHistory, busyArenas, onPlayBracketMatch, onPlaySwissMatch }: Props) {
  const stage = tournament.stage;
  const [viewRound, setViewRound] = useState(tournament.currentRound);
  const roundsGenerated = tournament.roundsGenerated ?? 1;
  const bracket = tournament.bracket ?? {};

  // Sync viewRound when currentRound changes
  const displayRound = Math.min(viewRound, roundsGenerated);

  function getGroupPairings(groupId: GroupId, round: number): SwissPairing[] {
    return tournament.swissRounds?.[`${groupId}_${round}`] ?? [];
  }

  function groupProgress(groupId: GroupId, round: number) {
    const pairings = getGroupPairings(groupId, round);
    const total = pairings.filter((p) => p.p2Id !== null).length + pairings.filter((p) => !p.p2Id).length;
    const done = pairings.filter((p) => {
      if (!p.p2Id) return true; // bye = done
      return matchHistory.some(
        (m) =>
          m.groupId === groupId &&
          ((m.bluePlayerId === p.p1Id && m.redPlayerId === p.p2Id) ||
            (m.bluePlayerId === p.p2Id && m.redPlayerId === p.p1Id))
      );
    }).length;
    return { done, total };
  }

  // Count bracket rounds done (dynamic — works for all bracket sizes)
  const bracketSlotsDone = Object.values(bracket).filter((m) => m?.winnerId).length;
  const totalBracketSlots = Object.keys(bracket).length;

  return (
    <div className="panel" style={{ gridColumn: "1 / -1" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 8 }}>
        <div className="panel-title" style={{ margin: 0 }}>JADWAL PERTANDINGAN</div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {stage === "group" && (
            <div style={{ fontSize: 10, fontFamily: "'Orbitron',monospace", color: "#00aaff", letterSpacing: 1 }}>
              SWISS · RONDE {tournament.currentRound}/{tournament.totalRounds ?? SWISS_TOTAL_ROUNDS}
            </div>
          )}
          {stage === "finals" && (
            <div style={{ fontSize: 10, fontFamily: "'Orbitron',monospace", color: "#ffd700", letterSpacing: 1 }}>
              {bracketSlotsDone}/{totalBracketSlots} SELESAI
            </div>
          )}
        </div>
      </div>

      {/* ─── GROUP STAGE: Swiss Rounds ─── */}
      <div style={{ marginBottom: stage === "finals" ? 24 : 0 }}>
        <div style={{
          display: "flex", alignItems: "center", gap: 8, marginBottom: 12, flexWrap: "wrap",
        }}>
          <span style={{ fontFamily: "'Orbitron',monospace", fontSize: 10, color: "rgba(255,255,255,0.5)", letterSpacing: 2 }}>
            GRUP STAGE · SWISS
          </span>
          {/* Round tabs */}
          <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
            {Array.from({ length: roundsGenerated }, (_, i) => i + 1).map((r) => {
              const isActive = displayRound === r;
              const pA = groupProgress("A", r);
              const pB = groupProgress("B", r);
              const allDone = pA.done === pA.total && pB.done === pB.total;
              return (
                <button key={r} onClick={() => setViewRound(r)} style={{
                  padding: "4px 12px", borderRadius: 8,
                  border: `1px solid ${isActive ? "rgba(0,170,255,0.5)" : "rgba(255,255,255,0.1)"}`,
                  background: isActive ? "rgba(0,170,255,0.15)" : "transparent",
                  color: isActive ? "#00aaff" : allDone ? "rgba(255,255,255,0.5)" : "rgba(255,255,255,0.25)",
                  fontFamily: "'Orbitron',monospace", fontSize: 9, letterSpacing: 1, cursor: "pointer",
                  display: "flex", alignItems: "center", gap: 4,
                }}>
                  R{r}
                  {allDone && <span style={{ color: "#00e676", fontSize: 8 }}>✓</span>}
                </button>
              );
            })}
            {Array.from({ length: (tournament.totalRounds ?? SWISS_TOTAL_ROUNDS) - roundsGenerated }, (_, i) => i + roundsGenerated + 1).map((r) => (
              <button key={r} disabled style={{
                padding: "4px 12px", borderRadius: 8,
                border: "1px solid rgba(255,255,255,0.05)", background: "transparent",
                color: "rgba(255,255,255,0.12)", fontFamily: "'Orbitron',monospace", fontSize: 9, letterSpacing: 1, cursor: "not-allowed",
              }}>R{r}</button>
            ))}
          </div>
        </div>

        {/* Group columns for current display round */}
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
          {(["A", "B"] as GroupId[]).map((gid) => {
            const color = GROUP_COLORS[gid];
            const pairings = getGroupPairings(gid, displayRound);
            const { done, total } = groupProgress(gid, displayRound);
            return (
              <div key={gid} style={{ flex: 1, minWidth: 280 }}>
                <div style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  marginBottom: 8, padding: "7px 12px",
                  border: `1px solid ${color}33`, borderRadius: 10, background: `${color}08`,
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div style={{
                      width: 28, height: 28, borderRadius: "50%",
                      border: `2px solid ${color}`, background: `${color}22`,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontFamily: "'Orbitron',monospace", fontSize: 12, fontWeight: 900, color,
                    }}>{gid}</div>
                    <span style={{ fontFamily: "'Orbitron',monospace", fontSize: 10, color, letterSpacing: 2 }}>GRUP {gid}</span>
                  </div>
                  <span style={{ fontFamily: "'Orbitron',monospace", fontSize: 10, color: "rgba(255,255,255,0.4)" }}>
                    <span style={{ color }}>{done}</span>/{total}
                  </span>
                </div>
                {/* Progress bar */}
                <div style={{ width: "100%", height: 2, background: "rgba(255,255,255,0.06)", borderRadius: 2, marginBottom: 8, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${total > 0 ? (done / total) * 100 : 0}%`, background: color, borderRadius: 2, transition: "width 0.4s" }} />
                </div>

                {pairings.length === 0 ? (
                  <div className="empty-text" style={{ fontSize: 11 }}>Belum ada pairings untuk ronde ini.</div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {pairings.map((p, i) => (
                      <PairingRow
                        key={i} pairing={p} groupId={gid} matchHistory={matchHistory} round={displayRound}
                        busyArenas={busyArenas}
                        onPlay={displayRound === tournament.currentRound
                          ? (arenaId) => onPlaySwissMatch(p, gid, arenaId)
                          : undefined}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ─── FINAL STAGE: Bracket Diagram ─── */}
      {stage === "finals" && (
        <div>
          {/* Header banner */}
          <div style={{
            display: "flex", alignItems: "center", gap: 10, marginBottom: 16,
            padding: "10px 16px", borderRadius: 12,
            border: "1px solid rgba(255,215,0,0.2)", background: "rgba(255,215,0,0.04)",
          }}>
            <span style={{ fontSize: 18 }}>🏆</span>
            <div>
              <div style={{ fontFamily: "'Orbitron',monospace", fontSize: 11, color: "#ffd700", letterSpacing: 2 }}>
                FINAL STAGE · BAGAN PERTANDINGAN
              </div>
              <div style={{ fontSize: 10, color: "rgba(255,255,255,0.35)", marginTop: 2 }}>
                {(tournament.finalistsPerGroup ?? 2) === 1
                  ? "2 pemain · Grand Final langsung"
                  : (tournament.finalistsPerGroup ?? 2) === 2
                    ? "4 pemain · Double Elimination — LB finalist harus menang 2× untuk juara"
                    : (tournament.finalistsPerGroup ?? 2) === 3
                      ? "6 pemain · Preliminary + Double Elimination"
                      : "8 pemain · Quarter-final + Double Elimination"}
              </div>
            </div>
            {tournament.champion && (
              <div style={{ marginLeft: "auto", padding: "6px 16px", borderRadius: 100, background: "rgba(255,215,0,0.15)", border: "1px solid #ffd70066", color: "#ffd700", fontFamily: "'Orbitron',monospace", fontSize: 10, letterSpacing: 1 }}>
                🏆 {tournament.championName}
              </div>
            )}
          </div>

          {/* Bracket Diagram */}
          <BracketDiagram
            tournament={tournament}
            matchHistory={matchHistory}
            busyArenas={busyArenas}
            onPlay={onPlayBracketMatch}
          />

          {/* ─── PODIUM — hanya tampil ketika turnamen selesai ─── */}
          {tournament.status === "finished" && (tournament.championName || tournament.secondName || tournament.thirdName) && (
            <div style={{
              marginTop: 24,
              border: "1px solid rgba(255,215,0,0.25)",
              borderRadius: 16,
              background: "rgba(255,215,0,0.04)",
              overflow: "hidden",
            }}>
              {/* Header podium */}
              <div style={{
                padding: "12px 20px",
                borderBottom: "1px solid rgba(255,215,0,0.15)",
                background: "rgba(255,215,0,0.07)",
                display: "flex", alignItems: "center", gap: 10,
              }}>
                <span style={{ fontSize: 20 }}>🏆</span>
                <span style={{
                  fontFamily: "'Orbitron',monospace",
                  fontSize: 12, fontWeight: 900, letterSpacing: 3, color: "#ffd700",
                  textShadow: "0 0 20px rgba(255,215,0,0.4)",
                }}>
                  HASIL AKHIR TURNAMEN
                </span>
              </div>

              {/* Podium cards */}
              <div style={{ display: "flex", gap: 0, flexWrap: "wrap" }}>
                {[
                  {
                    rank: 1, label: "JUARA 1", icon: "🥇",
                    id: tournament.champion, name: tournament.championName,
                    color: "#ffd700", bg: "rgba(255,215,0,0.08)",
                    border: "rgba(255,215,0,0.3)", height: 100,
                  },
                  {
                    rank: 2, label: "JUARA 2", icon: "🥈",
                    id: tournament.second, name: tournament.secondName,
                    color: "#c0c0c0", bg: "rgba(192,192,192,0.05)",
                    border: "rgba(192,192,192,0.2)", height: 80,
                  },
                  {
                    rank: 3, label: "JUARA 3", icon: "🥉",
                    id: tournament.third, name: tournament.thirdName,
                    color: "#cd7f32", bg: "rgba(205,127,50,0.05)",
                    border: "rgba(205,127,50,0.2)", height: 65,
                  },
                ].map(({ rank, label, icon, name, color, bg, border, height }) => (
                  <div key={rank} style={{
                    flex: "1 1 200px",
                    padding: "20px 16px",
                    background: bg,
                    borderRight: rank < 3 ? "1px solid rgba(255,255,255,0.06)" : "none",
                    display: "flex", flexDirection: "column", alignItems: "center",
                    gap: 8, position: "relative", overflow: "hidden",
                  }}>
                    {/* Rank bar accent */}
                    <div style={{
                      position: "absolute", bottom: 0, left: "50%",
                      transform: "translateX(-50%)",
                      width: 40, height: height,
                      background: `linear-gradient(to top, ${color}22, transparent)`,
                      borderRadius: "4px 4px 0 0",
                      pointerEvents: "none",
                    }} />

                    {/* Icon */}
                    <div style={{ fontSize: 32 }}>{icon}</div>

                    {/* Rank label */}
                    <div style={{
                      fontFamily: "'Orbitron',monospace",
                      fontSize: 8, letterSpacing: 3, fontWeight: 700,
                      color: `${color}99`,
                      border: `1px solid ${border}`,
                      padding: "2px 10px", borderRadius: 5,
                    }}>
                      {label}
                    </div>

                    {/* Name */}
                    {name ? (
                      <div style={{
                        fontFamily: "'Orbitron',monospace",
                        fontSize: 14, fontWeight: 900, letterSpacing: 1,
                        color, textAlign: "center",
                        textShadow: `0 0 16px ${color}66`,
                        maxWidth: 200,
                        overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                      }}>
                        {name.toUpperCase()}
                      </div>
                    ) : (
                      <div style={{
                        fontSize: 11, color: "rgba(255,255,255,0.2)",
                        fontFamily: "'Orbitron',monospace", letterSpacing: 1,
                      }}>
                        —
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* GF explanation */}
          <div style={{ marginTop: 16, padding: "10px 14px", borderRadius: 10, background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
            <div style={{ fontFamily: "'Orbitron',monospace", fontSize: 9, letterSpacing: 2, color: "rgba(255,255,255,0.3)", marginBottom: 4 }}>
              ATURAN GRAND FINAL
            </div>
            <div style={{ fontSize: 11, color: "rgba(255,255,255,0.45)", lineHeight: 1.6 }}>
              Jika <span style={{ color: "#00aaff" }}>Winners Bracket finalist</span> menang GF1 → langsung juara.<br />
              Jika <span style={{ color: "#ff9100" }}>Losers Bracket finalist</span> menang GF1 → Grand Final 2 dimainkan (reset).<br />
              Pemenang GF2 = 🏆 Juara Turnamen.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
