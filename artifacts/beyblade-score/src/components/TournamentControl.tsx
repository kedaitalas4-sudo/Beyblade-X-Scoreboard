import { useState } from "react";
import {
  startTournament, stopTournament, archiveAndResetTournament,
  generateNextSwissRound, advanceToFinals,
} from "@/lib/firebaseHelpers";
import type { GroupId, MatchRecord, Tournament, Player } from "@/lib/types";
import { SWISS_TOTAL_ROUNDS } from "@/lib/types";

interface Props {
  tournament: Tournament | null;
  players: Player[];
  matchHistory: MatchRecord[];
}

const GROUP_COLORS: Record<GroupId, string> = { A: "#00e676", B: "#ff9100" };

function isRoundComplete(t: Tournament, history: MatchRecord[], round: number): boolean {
  for (const gid of ["A", "B"] as GroupId[]) {
    const pairings = t.swissRounds?.[`${gid}_${round}`] ?? [];
    for (const p of pairings) {
      if (!p.p2Id) continue; // bye
      const done = history.some(
        (m) =>
          m.groupId === gid &&
          ((m.bluePlayerId === p.p1Id && m.redPlayerId === p.p2Id) ||
            (m.bluePlayerId === p.p2Id && m.redPlayerId === p.p1Id))
      );
      if (!done) return false;
    }
  }
  return true;
}

function countGroupPending(t: Tournament, history: MatchRecord[], round: number, gid: GroupId): number {
  const pairings = t.swissRounds?.[`${gid}_${round}`] ?? [];
  return pairings.filter((p) => {
    if (!p.p2Id) return false;
    return !history.some(
      (m) =>
        m.groupId === gid &&
        ((m.bluePlayerId === p.p1Id && m.redPlayerId === p.p2Id) ||
          (m.bluePlayerId === p.p2Id && m.redPlayerId === p.p1Id))
    );
  }).length;
}

export default function TournamentControl({ tournament, players, matchHistory }: Props) {
  const [loading, setLoading] = useState(false);
  const [confirmStop, setConfirmStop] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [showStartModal, setShowStartModal] = useState(false);
  const [selectedRounds, setSelectedRounds] = useState(SWISS_TOTAL_ROUNDS);
  const [tournamentName, setTournamentName] = useState("");
  const [selectedFinalists, setSelectedFinalists] = useState(2);

  const status = tournament?.status ?? "idle";
  const isRunning = status === "running";
  const isFinished = status === "finished";
  const isIdle = status === "idle";
  const stage = tournament?.stage ?? "group";
  const currentRound = tournament?.currentRound ?? 1;
  const roundsGenerated = tournament?.roundsGenerated ?? 0;

  const roundComplete = isRunning && stage === "group"
    ? isRoundComplete(tournament!, matchHistory, currentRound)
    : false;

  const totalRounds = tournament?.totalRounds ?? SWISS_TOTAL_ROUNDS;
  const isLastRound = currentRound >= totalRounds;
  const canAdvanceToFinals = roundComplete && isLastRound;
  const canAdvanceRound = roundComplete && !isLastRound && roundsGenerated === currentRound;

  const pendingA = isRunning && stage === "group" ? countGroupPending(tournament!, matchHistory, currentRound, "A") : 0;
  const pendingB = isRunning && stage === "group" ? countGroupPending(tournament!, matchHistory, currentRound, "B") : 0;
  const totalPending = pendingA + pendingB;

  const startTime = tournament?.startedAt
    ? new Date(tournament.startedAt).toLocaleString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })
    : null;

  async function handleStart() {
    if (players.length < 2) return;
    setLoading(true);
    setShowStartModal(false);
    await startTournament(players, selectedRounds, tournamentName.trim() || "Turnamen Beyblade X", selectedFinalists);
    setLoading(false);
  }

  async function handleNextRound() {
    if (!tournament) return;
    setLoading(true);
    await generateNextSwissRound(players, matchHistory, tournament);
    setLoading(false);
  }

  async function handleAdvanceToFinals() {
    if (!tournament) return;
    setLoading(true);
    await advanceToFinals(players, matchHistory, tournament);
    setLoading(false);
  }

  async function handleStop() {
    setLoading(true);
    await stopTournament();
    setConfirmStop(false);
    setLoading(false);
  }

  async function handleReset() {
    if (!tournament) return;
    setLoading(true);
    await archiveAndResetTournament(tournament, matchHistory, players);
    setConfirmReset(false);
    setLoading(false);
  }

  const borderColor = isRunning
    ? stage === "finals" ? "rgba(255,215,0,0.35)" : "rgba(0,255,120,0.25)"
    : isFinished ? "rgba(255,215,0,0.25)" : "rgba(255,255,255,0.1)";
  const bgColor = isRunning
    ? stage === "finals" ? "rgba(255,215,0,0.04)" : "rgba(0,255,120,0.04)"
    : isFinished ? "rgba(255,215,0,0.04)" : "rgba(255,255,255,0.02)";
  const dotColor = isRunning
    ? stage === "finals" ? "#ffd700" : "#00ff78"
    : isFinished ? "#ffd700" : "rgba(255,255,255,0.2)";

  return (
    <>
    <div style={{
      maxWidth: 1200, width: "100%", margin: "0 auto",
      padding: "14px 20px",
      border: `1px solid ${borderColor}`,
      borderRadius: 16,
      background: bgColor,
      display: "flex",
      alignItems: "center",
      gap: 16,
      flexWrap: "wrap",
    }}>
      {/* Status indicator */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 220 }}>
        <div style={{
          width: 10, height: 10, borderRadius: "50%",
          background: dotColor,
          boxShadow: isRunning || isFinished ? `0 0 12px ${dotColor}` : "none",
          animation: isRunning ? "pulse 1.5s ease-in-out infinite" : "none",
          flexShrink: 0,
        }} />
        <div>
          {/* Main status line */}
          <div style={{
            fontFamily: "'Orbitron',monospace",
            fontSize: 11, letterSpacing: 2, fontWeight: 700,
            color: isRunning ? dotColor : isFinished ? "#ffd700" : "rgba(255,255,255,0.4)",
          }}>
            {isIdle && "TURNAMEN BELUM DIMULAI"}
            {isRunning && stage === "group" && `${tournament?.name ?? "TURNAMEN"} · SWISS RONDE ${currentRound}/${totalRounds}`}
            {isRunning && stage === "finals" && `${tournament?.name ?? "TURNAMEN"} · FINAL STAGE`}
            {isFinished && (tournament?.champion ? `🏆 ${tournament.championName} — JUARA 1` : `${tournament?.name ?? "TURNAMEN"} · SELESAI`)}
          </div>
          {/* Sub-info */}
          <div style={{ fontSize: 10, color: "rgba(255,255,255,0.35)", marginTop: 2 }}>
            {isIdle && (players.length < 2
              ? "Minimal 2 pemain untuk memulai turnamen"
              : `${players.length} pemain · Grup & jadwal Swiss dibuat otomatis saat mulai`)}
            {isRunning && stage === "group" && startTime && (
              roundComplete
                ? `✓ Ronde ${currentRound} selesai ${isLastRound ? "— siap ke Final Stage!" : `— siap ke Ronde ${currentRound + 1}`}`
                : `${totalPending} pertandingan tersisa · Ronde ${currentRound}/${totalRounds}`
            )}
            {isRunning && stage === "finals" && "Top 4 pemain grup — double elimination"}
            {isFinished && startTime && `Dimulai ${startTime}`}
          </div>

          {/* Podium badges saat finished */}
          {isFinished && (tournament?.secondName || tournament?.thirdName) && (
            <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
              {tournament.secondName && (
                <div style={{
                  display: "flex", alignItems: "center", gap: 4,
                  padding: "2px 10px", borderRadius: 5,
                  border: "1px solid rgba(192,192,192,0.3)", background: "rgba(192,192,192,0.06)",
                  fontSize: 9, fontFamily: "'Orbitron',monospace", color: "#c0c0c0",
                }}>
                  🥈 {tournament.secondName}
                </div>
              )}
              {tournament.thirdName && (
                <div style={{
                  display: "flex", alignItems: "center", gap: 4,
                  padding: "2px 10px", borderRadius: 5,
                  border: "1px solid rgba(205,127,50,0.3)", background: "rgba(205,127,50,0.06)",
                  fontSize: 9, fontFamily: "'Orbitron',monospace", color: "#cd7f32",
                }}>
                  🥉 {tournament.thirdName}
                </div>
              )}
            </div>
          )}

          {/* Group round badges */}
          {isRunning && stage === "group" && !roundComplete && (
            <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
              {(["A", "B"] as GroupId[]).map((g) => {
                const pending = g === "A" ? pendingA : pendingB;
                const color = GROUP_COLORS[g];
                return (
                  <div key={g} style={{
                    display: "flex", alignItems: "center", gap: 4,
                    padding: "2px 8px", borderRadius: 5,
                    border: `1px solid ${color}44`, background: `${color}0d`,
                    fontSize: 9, fontFamily: "'Orbitron',monospace", color,
                  }}>
                    <span>GRP {g}</span>
                    <span style={{ opacity: 0.6 }}>·</span>
                    <span>{pending} sisa</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>

        {/* Start tournament */}
        {isIdle && (
          <button
            onClick={() => players.length >= 2 && setShowStartModal(true)}
            disabled={loading || players.length < 2}
            style={{
              padding: "10px 24px",
              fontFamily: "'Orbitron',monospace",
              fontSize: 11, letterSpacing: 2, fontWeight: 700,
              background: players.length >= 2 ? "linear-gradient(90deg, #00c853, #00ff78, #00c853)" : "rgba(255,255,255,0.05)",
              border: `1px solid ${players.length >= 2 ? "rgba(0,255,120,0.5)" : "rgba(255,255,255,0.1)"}`,
              color: players.length >= 2 ? "#000" : "rgba(255,255,255,0.2)",
              borderRadius: 10,
              cursor: players.length >= 2 ? "pointer" : "not-allowed",
              boxShadow: players.length >= 2 ? "0 0 20px rgba(0,255,120,0.3)" : "none",
            }}
          >
            {loading ? "..." : "▶ MULAI TURNAMEN"}
          </button>
        )}

        {/* Advance to next Swiss round */}
        {isRunning && stage === "group" && canAdvanceRound && (
          <button
            onClick={handleNextRound}
            disabled={loading}
            style={{
              padding: "10px 22px",
              fontFamily: "'Orbitron',monospace",
              fontSize: 11, letterSpacing: 1.5, fontWeight: 700,
              background: "linear-gradient(90deg, #0066ff, #00aaff)",
              border: "1px solid rgba(0,170,255,0.5)",
              color: "#fff",
              borderRadius: 10, cursor: "pointer",
              boxShadow: "0 0 18px rgba(0,170,255,0.3)",
            }}
          >
            {loading ? "..." : `▶ MULAI RONDE ${currentRound + 1}`}
          </button>
        )}

        {/* Advance to finals */}
        {isRunning && stage === "group" && canAdvanceToFinals && (
          <button
            onClick={handleAdvanceToFinals}
            disabled={loading || players.filter(p => p.groupId === "A").length < 2 || players.filter(p => p.groupId === "B").length < 2}
            style={{
              padding: "10px 22px",
              fontFamily: "'Orbitron',monospace",
              fontSize: 11, letterSpacing: 1.5, fontWeight: 700,
              background: "linear-gradient(90deg, #b8860b, #ffd700, #b8860b)",
              border: "1px solid rgba(255,215,0,0.6)",
              color: "#000",
              borderRadius: 10, cursor: "pointer",
              boxShadow: "0 0 20px rgba(255,215,0,0.35)",
              animation: "pulse 1.5s ease-in-out infinite",
            }}
          >
            {loading ? "..." : "🏆 LANJUT KE FINAL STAGE"}
          </button>
        )}

        {/* Stop tournament */}
        {isRunning && !confirmStop && (
          <button
            onClick={() => setConfirmStop(true)}
            style={{
              padding: "10px 20px",
              fontFamily: "'Orbitron',monospace",
              fontSize: 10, letterSpacing: 1,
              background: "rgba(255,42,42,0.1)",
              border: "1px solid rgba(255,42,42,0.35)",
              color: "#ff6b6b",
              borderRadius: 10, cursor: "pointer",
            }}
          >
            ■ STOP
          </button>
        )}

        {confirmStop && (
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", fontFamily: "'Orbitron',monospace" }}>Yakin stop?</span>
            <button onClick={handleStop} disabled={loading}
              style={{ padding: "8px 14px", background: "rgba(255,42,42,0.2)", border: "1px solid #ff2a2a", color: "#ff2a2a", borderRadius: 8, cursor: "pointer", fontSize: 11, fontFamily: "'Orbitron',monospace" }}>
              {loading ? "..." : "Ya"}
            </button>
            <button onClick={() => setConfirmStop(false)}
              style={{ padding: "8px 12px", background: "transparent", border: "1px solid rgba(255,255,255,0.15)", color: "rgba(255,255,255,0.5)", borderRadius: 8, cursor: "pointer", fontSize: 11 }}>
              Batal
            </button>
          </div>
        )}

        {/* Reset */}
        {(isRunning || isFinished) && !confirmStop && !confirmReset && (
          <button onClick={() => setConfirmReset(true)}
            style={{
              padding: "10px 16px",
              fontFamily: "'Orbitron',monospace",
              fontSize: 10, letterSpacing: 1,
              background: "transparent",
              border: "1px solid rgba(255,255,255,0.1)",
              color: "rgba(255,255,255,0.3)",
              borderRadius: 10, cursor: "pointer",
            }}>
            ↺ Reset
          </button>
        )}

        {confirmReset && (
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", fontFamily: "'Orbitron',monospace" }}>Simpan ke Hall of Fame & reset?</span>
            <button onClick={handleReset} disabled={loading}
              style={{ padding: "8px 14px", background: "rgba(255,42,42,0.2)", border: "1px solid #ff2a2a", color: "#ff2a2a", borderRadius: 8, cursor: "pointer", fontSize: 11, fontFamily: "'Orbitron',monospace" }}>
              {loading ? "..." : "Ya"}
            </button>
            <button onClick={() => setConfirmReset(false)}
              style={{ padding: "8px 12px", background: "transparent", border: "1px solid rgba(255,255,255,0.15)", color: "rgba(255,255,255,0.5)", borderRadius: 8, cursor: "pointer", fontSize: 11 }}>
              Batal
            </button>
          </div>
        )}
      </div>
    </div>

    {/* ── MODAL: Konfigurasi Ronde ── */}
    {showStartModal && (
      <div
        onClick={() => setShowStartModal(false)}
        style={{
          position: "fixed", inset: 0, zIndex: 1000,
          background: "rgba(0,0,0,0.75)",
          display: "flex", alignItems: "center", justifyContent: "center",
          backdropFilter: "blur(6px)",
        }}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            width: "min(420px, 90vw)",
            background: "#0e0e1a",
            border: "1px solid rgba(0,255,120,0.3)",
            borderRadius: 18,
            boxShadow: "0 0 60px rgba(0,255,120,0.15), 0 20px 60px rgba(0,0,0,0.6)",
            padding: "28px 28px 24px",
            display: "flex", flexDirection: "column", gap: 22,
          }}
        >
          {/* Header */}
          <div style={{ textAlign: "center" }}>
            <div style={{
              fontFamily: "'Orbitron',monospace",
              fontSize: 16, fontWeight: 900, letterSpacing: 3,
              color: "#00ff78",
              textShadow: "0 0 20px rgba(0,255,120,0.5)",
              marginBottom: 6,
            }}>
              ▶ MULAI TURNAMEN
            </div>
            <div style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", letterSpacing: 1 }}>
              {players.length} pemain · 2 grup · Swiss sistem
            </div>
          </div>

          {/* Divider */}
          <div style={{ height: 1, background: "rgba(255,255,255,0.06)" }} />

          {/* Tournament Name Input */}
          <div>
            <div style={{
              fontFamily: "'Orbitron',monospace",
              fontSize: 10, letterSpacing: 2,
              color: "rgba(255,255,255,0.4)",
              marginBottom: 8,
            }}>
              NAMA TURNAMEN
            </div>
            <input
              type="text"
              value={tournamentName}
              onChange={(e) => setTournamentName(e.target.value)}
              placeholder="Turnamen Beyblade X"
              maxLength={60}
              style={{
                width: "100%", boxSizing: "border-box",
                padding: "10px 14px",
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(0,255,120,0.3)",
                borderRadius: 10,
                color: "#fff",
                fontFamily: "'Rajdhani',sans-serif",
                fontSize: 15, fontWeight: 600,
                outline: "none",
              }}
            />
          </div>

          {/* Round selector */}
          <div>
            <div style={{
              fontFamily: "'Orbitron',monospace",
              fontSize: 10, letterSpacing: 2,
              color: "rgba(255,255,255,0.4)",
              textAlign: "center", marginBottom: 14,
            }}>
              JUMLAH RONDE GRUP STAGE
            </div>

            {/* +/- control */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 20, marginBottom: 16 }}>
              <button
                onClick={() => setSelectedRounds((r) => Math.max(2, r - 1))}
                style={{
                  width: 44, height: 44, borderRadius: "50%",
                  background: "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.15)",
                  color: "#fff", fontSize: 22, cursor: "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontFamily: "'Orbitron',monospace",
                }}
              >−</button>

              <div style={{ textAlign: "center" }}>
                <div style={{
                  fontFamily: "'Orbitron',monospace",
                  fontSize: 52, fontWeight: 900,
                  color: "#00ff78",
                  textShadow: "0 0 30px rgba(0,255,120,0.6)",
                  lineHeight: 1,
                }}>
                  {selectedRounds}
                </div>
                <div style={{ fontSize: 10, color: "rgba(255,255,255,0.3)", marginTop: 4, letterSpacing: 1 }}>RONDE</div>
              </div>

              <button
                onClick={() => setSelectedRounds((r) => Math.min(12, r + 1))}
                style={{
                  width: 44, height: 44, borderRadius: "50%",
                  background: "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.15)",
                  color: "#fff", fontSize: 22, cursor: "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontFamily: "'Orbitron',monospace",
                }}
              >+</button>
            </div>

            {/* Preset buttons */}
            <div style={{ display: "flex", gap: 6, justifyContent: "center", flexWrap: "wrap" }}>
              {[2, 4, 6, 8, 10, 12].map((n) => (
                <button
                  key={n}
                  onClick={() => setSelectedRounds(n)}
                  style={{
                    padding: "5px 14px", borderRadius: 8,
                    border: `1px solid ${selectedRounds === n ? "rgba(0,255,120,0.6)" : "rgba(255,255,255,0.1)"}`,
                    background: selectedRounds === n ? "rgba(0,255,120,0.15)" : "transparent",
                    color: selectedRounds === n ? "#00ff78" : "rgba(255,255,255,0.35)",
                    fontFamily: "'Orbitron',monospace",
                    fontSize: 10, letterSpacing: 1, cursor: "pointer",
                    transition: "all 0.15s",
                  }}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          {/* Finalists per group selector */}
          <div>
            <div style={{
              fontFamily: "'Orbitron',monospace",
              fontSize: 10, letterSpacing: 2,
              color: "rgba(255,255,255,0.4)",
              textAlign: "center", marginBottom: 12,
            }}>
              JUMLAH PEMAIN LOLOS KE FINAL (PER GRUP)
            </div>
            <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
              {[
                { n: 1, label: "1 per Grup", sub: "2 pemain · Final langsung" },
                { n: 2, label: "2 per Grup", sub: "4 pemain · Double elim" },
                { n: 3, label: "3 per Grup", sub: "6 pemain · Prelim" },
                { n: 4, label: "4 per Grup", sub: "8 pemain · Quarter-final" },
              ].map(({ n, label, sub }) => (
                <button
                  key={n}
                  onClick={() => setSelectedFinalists(n)}
                  style={{
                    flex: 1, padding: "10px 6px",
                    borderRadius: 10,
                    border: `1px solid ${selectedFinalists === n ? "rgba(255,215,0,0.6)" : "rgba(255,255,255,0.1)"}`,
                    background: selectedFinalists === n ? "rgba(255,215,0,0.12)" : "rgba(255,255,255,0.02)",
                    cursor: "pointer",
                    transition: "all 0.15s",
                    display: "flex", flexDirection: "column", alignItems: "center", gap: 4,
                  }}
                >
                  <div style={{
                    fontFamily: "'Orbitron',monospace",
                    fontSize: 22, fontWeight: 900,
                    color: selectedFinalists === n ? "#ffd700" : "rgba(255,255,255,0.4)",
                    textShadow: selectedFinalists === n ? "0 0 20px rgba(255,215,0,0.5)" : "none",
                  }}>{n}</div>
                  <div style={{
                    fontFamily: "'Orbitron',monospace",
                    fontSize: 8, letterSpacing: 1,
                    color: selectedFinalists === n ? "#ffd700" : "rgba(255,255,255,0.3)",
                  }}>{label}</div>
                  <div style={{ fontSize: 9, color: "rgba(255,255,255,0.25)" }}>{sub}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Info box */}
          <div style={{
            padding: "10px 14px",
            background: "rgba(255,255,255,0.03)",
            border: "1px solid rgba(255,255,255,0.07)",
            borderRadius: 10,
            fontSize: 10, color: "rgba(255,255,255,0.4)",
            lineHeight: 1.7, letterSpacing: 0.3,
          }}>
            <div>• Pemain dibagi acak ke <strong style={{ color: "rgba(255,255,255,0.7)" }}>Grup A</strong> dan <strong style={{ color: "rgba(255,255,255,0.7)" }}>Grup B</strong></div>
            <div>• Setiap grup akan memainkan <strong style={{ color: "#00ff78" }}>{selectedRounds} ronde</strong> Swiss</div>
            <div>• <strong style={{ color: "#ffd700" }}>Top {selectedFinalists}</strong> dari tiap grup maju ke <strong style={{ color: "#ffd700" }}>Final Stage</strong></div>
            {selectedFinalists === 1 && <div>• Format: <strong style={{ color: "rgba(255,255,255,0.7)" }}>Grand Final langsung</strong> (A1 vs B1)</div>}
            {selectedFinalists === 2 && <div>• Format: <strong style={{ color: "rgba(255,255,255,0.7)" }}>Double Elimination</strong> (Semi → Final → Grand Final)</div>}
            {selectedFinalists === 3 && <div>• Format: <strong style={{ color: "rgba(255,255,255,0.7)" }}>Preliminary + Double Elimination</strong> (6 pemain)</div>}
            {selectedFinalists === 4 && <div>• Format: <strong style={{ color: "rgba(255,255,255,0.7)" }}>Quarter-final + Double Elimination</strong> (8 pemain)</div>}
          </div>

          {/* Action buttons */}
          <div style={{ display: "flex", gap: 10 }}>
            <button
              onClick={() => setShowStartModal(false)}
              style={{
                flex: 1, padding: "11px 0",
                background: "transparent",
                border: "1px solid rgba(255,255,255,0.12)",
                color: "rgba(255,255,255,0.4)",
                borderRadius: 10, cursor: "pointer",
                fontFamily: "'Orbitron',monospace", fontSize: 10, letterSpacing: 1,
              }}
            >
              BATAL
            </button>
            <button
              onClick={handleStart}
              disabled={loading}
              style={{
                flex: 2, padding: "11px 0",
                background: "linear-gradient(90deg, #00c853, #00ff78, #00c853)",
                border: "1px solid rgba(0,255,120,0.5)",
                color: "#000",
                borderRadius: 10, cursor: "pointer",
                fontFamily: "'Orbitron',monospace", fontSize: 11,
                fontWeight: 700, letterSpacing: 2,
                boxShadow: "0 0 20px rgba(0,255,120,0.3)",
              }}
            >
              {loading ? "MEMULAI..." : `▶ MULAI ${selectedRounds} RONDE`}
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  );
}
