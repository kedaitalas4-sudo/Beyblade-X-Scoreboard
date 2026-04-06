import { useState } from "react";
import type { MatchRecord } from "@/lib/types";

interface Props {
  players: { id: string; name: string }[];
  matchHistory: MatchRecord[];
}

const arenaLabel: Record<string, string> = { arena1: "ARENA 1", arena2: "ARENA 2" };
const arenaAccent: Record<string, string> = { arena1: "#ffd700", arena2: "#c084fc" };
const stageLabel: Record<string, string> = { group: "GRUP", finals: "FINAL" };

export default function PlayerMatchHistory({ matchHistory }: Props) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (matchHistory.length === 0) {
    return (
      <div className="panel">
        <div className="panel-title">RIWAYAT PERTANDINGAN</div>
        <div className="empty-text">Belum ada pertandingan selesai.</div>
      </div>
    );
  }

  return (
    <div className="panel">
      <div className="panel-title">RIWAYAT PERTANDINGAN</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {matchHistory.map((m) => {
          const isBlueWin = !m.isDraw && m.winnerId === m.bluePlayerId;
          const isRedWin = !m.isDraw && m.winnerId === m.redPlayerId;
          const accent = arenaAccent[m.arenaId] ?? "#ffd700";
          const log = m.actionLog ?? [];
          const hasLog = log.length > 0;
          const isExpanded = expandedId === m.id;

          return (
            <div key={m.id} style={{ borderRadius: 10, overflow: "hidden", border: "1px solid rgba(255,255,255,0.07)" }}>
              {/* Match header row */}
              <div
                onClick={() => hasLog && setExpandedId(isExpanded ? null : m.id)}
                style={{
                  display: "flex", flexDirection: "column", gap: 6,
                  padding: "10px 12px",
                  background: isExpanded ? "rgba(255,255,255,0.04)" : "rgba(255,255,255,0.02)",
                  cursor: hasLog ? "pointer" : "default",
                  transition: "background 0.15s",
                }}
              >
                {/* Top bar: arena badge + match number + timestamp + expand arrow */}
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{
                    padding: "1px 7px", borderRadius: 4,
                    border: `1px solid ${accent}44`,
                    background: `${accent}11`,
                    color: accent,
                    fontFamily: "'Orbitron',monospace",
                    fontSize: 8, letterSpacing: 1,
                  }}>
                    {arenaLabel[m.arenaId] ?? m.arenaId}
                  </span>
                  {m.stage && (
                    <span style={{
                      padding: "1px 6px", borderRadius: 4,
                      border: "1px solid rgba(255,255,255,0.1)",
                      background: "rgba(255,255,255,0.04)",
                      color: "rgba(255,255,255,0.4)",
                      fontFamily: "'Orbitron',monospace",
                      fontSize: 7, letterSpacing: 1,
                    }}>
                      {stageLabel[m.stage] ?? m.stage}
                      {m.swissRound ? ` R${m.swissRound}` : ""}
                      {m.bracketSlot ? ` · ${m.bracketSlot.replace("_", " ")}` : ""}
                    </span>
                  )}
                  <span style={{ fontSize: 10, color: "#ffd700", fontFamily: "'Orbitron',monospace" }}>
                    #{m.matchNumber}
                  </span>
                  <span style={{ marginLeft: "auto", fontSize: 9, color: "rgba(255,255,255,0.3)" }}>
                    {new Date(m.finishedAt).toLocaleString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                  </span>
                  {hasLog && (
                    <span style={{
                      fontSize: 9, color: "rgba(255,255,255,0.25)",
                      transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)",
                      display: "inline-block", transition: "transform 0.2s",
                      marginLeft: 4,
                    }}>▼</span>
                  )}
                </div>

                {/* Score row */}
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{
                    fontFamily: "'Orbitron',monospace", fontSize: 12, fontWeight: 700,
                    color: isBlueWin ? "#00aaff" : "rgba(255,255,255,0.6)",
                    flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                  }}>
                    {isBlueWin && "🏆 "}{m.blueName}
                  </span>
                  <span style={{
                    fontFamily: "'Orbitron',monospace", fontSize: 16, fontWeight: 900,
                    color: "#fff", flexShrink: 0,
                    letterSpacing: 1,
                  }}>
                    <span style={{ color: "#00aaff" }}>{m.blueScore}</span>
                    <span style={{ color: "rgba(255,255,255,0.3)", margin: "0 4px" }}>—</span>
                    <span style={{ color: "#ff2a2a" }}>{m.redScore}</span>
                  </span>
                  <span style={{
                    fontFamily: "'Orbitron',monospace", fontSize: 12, fontWeight: 700,
                    color: isRedWin ? "#ff2a2a" : "rgba(255,255,255,0.6)",
                    flex: 1, textAlign: "right",
                    overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                  }}>
                    {m.redName}{isRedWin && " 🏆"}
                  </span>
                </div>

                {/* Result pill */}
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  {m.isDraw ? (
                    <span style={{ fontSize: 9, color: "#ffd700", fontFamily: "'Orbitron',monospace", letterSpacing: 1 }}>
                      ⚖ SERI
                    </span>
                  ) : (
                    <span style={{ fontSize: 9, color: "#00e676", fontFamily: "'Orbitron',monospace", letterSpacing: 1 }}>
                      ✓ MENANG: {m.winnerName}
                    </span>
                  )}
                  {hasLog && (
                    <span style={{ fontSize: 9, color: "rgba(255,255,255,0.2)", marginLeft: "auto" }}>
                      {log.length} aksi · {isExpanded ? "tutup" : "lihat log"}
                    </span>
                  )}
                </div>
              </div>

              {/* Expanded battle log */}
              {isExpanded && hasLog && (
                <div style={{
                  borderTop: "1px solid rgba(255,255,255,0.06)",
                  background: "rgba(0,0,0,0.25)",
                  padding: "8px 12px",
                  display: "flex", flexDirection: "column", gap: 4,
                  maxHeight: 300, overflowY: "auto",
                }}>
                  <div style={{
                    fontFamily: "'Orbitron',monospace",
                    fontSize: 8, letterSpacing: 2,
                    color: "rgba(255,255,255,0.25)",
                    marginBottom: 4,
                  }}>
                    BATTLE LOG — {log.length} AKSI
                  </div>
                  {log.map((item, i) => {
                    const isBlue = item.team === "blue";
                    const teamColor = isBlue ? "#00aaff" : "#ff2a2a";
                    const sign = item.delta > 0 ? "+" : "";
                    return (
                      <div key={item.id ?? i} style={{
                        display: "flex", alignItems: "center", gap: 8,
                        padding: "5px 8px",
                        borderRadius: 6,
                        background: `${teamColor}08`,
                        border: `1px solid ${teamColor}18`,
                        fontSize: 10,
                      }}>
                        <span style={{
                          fontFamily: "'Orbitron',monospace",
                          fontSize: 8, color: "rgba(255,255,255,0.25)",
                          flexShrink: 0, minWidth: 24,
                        }}>
                          #{i + 1}
                        </span>
                        <span style={{ color: teamColor, fontWeight: 600, flexShrink: 0 }}>
                          {item.teamName}
                        </span>
                        <span style={{ color: "rgba(255,255,255,0.5)", flex: 1, fontSize: 9 }}>
                          {item.reason}
                        </span>
                        <span style={{
                          color: item.delta > 0 ? "#00e676" : "#ff6b6b",
                          fontFamily: "'Orbitron',monospace", fontSize: 11, fontWeight: 700,
                          flexShrink: 0,
                        }}>
                          {sign}{item.delta}
                        </span>
                        <span style={{ flexShrink: 0, fontSize: 9, color: "rgba(255,255,255,0.3)" }}>
                          <span style={{ color: "#00aaff88" }}>{item.blueAfter}</span>
                          {" · "}
                          <span style={{ color: "#ff2a2a88" }}>{item.redAfter}</span>
                        </span>
                        <span style={{ flexShrink: 0, fontSize: 8, color: "rgba(255,255,255,0.2)" }}>
                          {item.time}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
