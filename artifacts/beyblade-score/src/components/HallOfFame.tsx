import { useState, useRef } from "react";
import type { HallOfFameEntry, MatchRecord } from "@/lib/types";

const BEY_COLORS = ["#00aaff", "#ff2a2a", "#ffd700"];

function BeyList({ beyblades }: { beyblades?: [string, string, string] }) {
  if (!beyblades) return null;
  const filled = beyblades.filter((b) => b.trim() !== "");
  if (filled.length === 0) return null;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 6 }}>
      {beyblades.map((bey, i) =>
        bey.trim() ? (
          <div key={i} style={{
            display: "flex", alignItems: "center", gap: 4,
            padding: "2px 8px",
            borderRadius: 5,
            border: `1px solid ${BEY_COLORS[i]}44`,
            background: `${BEY_COLORS[i]}10`,
          }}>
            <div style={{
              width: 13, height: 13, borderRadius: "50%",
              border: `1px solid ${BEY_COLORS[i]}88`,
              background: `${BEY_COLORS[i]}25`,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 7, fontWeight: 700, color: BEY_COLORS[i],
              fontFamily: "'Orbitron',monospace", flexShrink: 0,
            }}>{i + 1}</div>
            <span style={{
              color: BEY_COLORS[i], fontSize: 9, fontWeight: 600,
              letterSpacing: 0.4, fontFamily: "'Rajdhani',sans-serif",
              whiteSpace: "nowrap",
            }}>{bey}</span>
          </div>
        ) : null
      )}
    </div>
  );
}

interface Props {
  entries: HallOfFameEntry[];
}

function formatDate(ts: number) {
  return new Date(ts).toLocaleString("id-ID", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

function formatDuration(start: number, end: number) {
  const ms = end - start;
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  if (h > 0) return `${h}j ${m}m`;
  return `${m} menit`;
}

export default function HallOfFame({ entries }: Props) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const scrollRefs = useRef<Record<string, HTMLDivElement | null>>({});

  if (entries.length === 0) {
    return (
      <div className="panel" style={{ textAlign: "center", padding: "48px 20px" }}>
        <div style={{ fontSize: 40, marginBottom: 14 }}>🏆</div>
        <div style={{
          fontFamily: "'Orbitron',monospace",
          fontSize: 13, letterSpacing: 3, fontWeight: 700,
          color: "rgba(255,255,255,0.3)", marginBottom: 8,
        }}>
          HALL OF FAME
        </div>
        <div style={{ fontSize: 12, color: "rgba(255,255,255,0.2)", letterSpacing: 1 }}>
          Belum ada turnamen yang tercatat. Selesaikan atau reset turnamen untuk menyimpannya di sini.
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: 900, width: "100%", margin: "0 auto" }}>
      {/* Header */}
      <div style={{ textAlign: "center", padding: "8px 0 4px" }}>
        <div style={{
          fontFamily: "'Orbitron',monospace",
          fontSize: 20, fontWeight: 900, letterSpacing: 4,
          color: "#ffd700",
          textShadow: "0 0 30px rgba(255,215,0,0.5)",
        }}>
          🏆 HALL OF FAME
        </div>
        <div style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", letterSpacing: 2, marginTop: 4 }}>
          {entries.length} TURNAMEN TERCATAT
        </div>
      </div>

      {/* Entry cards */}
      {entries.map((entry, idx) => {
        const isFirst = idx === 0;
        const isOpen = expanded === entry.id;
        const accent = isFirst ? "#ffd700" : "rgba(255,255,255,0.4)";
        const rankLabel = idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `#${idx + 1}`;

        return (
          <div key={entry.id} style={{
            border: `1px solid ${isFirst ? "rgba(255,215,0,0.3)" : "rgba(255,255,255,0.08)"}`,
            borderRadius: 14,
            background: isFirst ? "rgba(255,215,0,0.04)" : "rgba(255,255,255,0.02)",
            overflow: "hidden",
            boxShadow: isFirst ? "0 0 30px rgba(255,215,0,0.08)" : "none",
          }}>
            {/* Entry header */}
            <div
              style={{
                padding: "16px 20px", display: "flex", alignItems: "center",
                gap: 16, cursor: "pointer",
              }}
              onClick={() => setExpanded(isOpen ? null : entry.id)}
            >
              {/* Rank */}
              <div style={{
                fontSize: isFirst ? 28 : 20,
                flexShrink: 0, width: 36, textAlign: "center",
              }}>
                {rankLabel}
              </div>

              {/* Info */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontFamily: "'Orbitron',monospace",
                  fontSize: 14, fontWeight: 700, letterSpacing: 1,
                  color: "#fff",
                  overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                }}>
                  {entry.name}
                </div>
                <div style={{
                  fontSize: 11, color: "rgba(255,255,255,0.4)",
                  marginTop: 3, display: "flex", gap: 12, flexWrap: "wrap",
                }}>
                  <span>{formatDate(entry.startedAt)}</span>
                  <span>·</span>
                  <span>{formatDuration(entry.startedAt, entry.endedAt)}</span>
                  <span>·</span>
                  <span>{entry.totalMatches} pertandingan</span>
                  <span>·</span>
                  <span>{entry.players.length} pemain</span>
                </div>
              </div>

              {/* Podium mini */}
              {entry.championName ? (
                <div style={{
                  display: "flex", gap: 8, flexShrink: 0, alignItems: "center",
                }}>
                  {[
                    { icon: "🥇", name: entry.championName, color: accent },
                    entry.secondName ? { icon: "🥈", name: entry.secondName, color: "#c0c0c0" } : null,
                    entry.thirdName ? { icon: "🥉", name: entry.thirdName, color: "#cd7f32" } : null,
                  ].filter(Boolean).map((p, i) => p && (
                    <div key={i} style={{ textAlign: "center" }}>
                      <div style={{ fontSize: i === 0 ? 16 : 12 }}>{p.icon}</div>
                      <div style={{
                        fontFamily: "'Orbitron',monospace",
                        fontSize: i === 0 ? 11 : 9, fontWeight: 700,
                        color: p.color,
                        maxWidth: i === 0 ? 110 : 80,
                        overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                      }}>
                        {p.name}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{
                  fontSize: 10, color: "rgba(255,255,255,0.2)",
                  fontFamily: "'Orbitron',monospace", letterSpacing: 1,
                }}>
                  TIDAK SELESAI
                </div>
              )}

              {/* Chevron */}
              <div style={{
                fontSize: 14, color: "rgba(255,255,255,0.3)",
                flexShrink: 0,
                transform: isOpen ? "rotate(180deg)" : "none",
                transition: "transform 0.2s",
              }}>
                ▼
              </div>
            </div>

            {/* Expanded detail */}
            {isOpen && (
              <div style={{
                borderTop: "1px solid rgba(255,255,255,0.06)",
                padding: "16px 20px",
                display: "flex", flexDirection: "column", gap: 16,
              }}>
                {/* Stats row */}
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {[
                    { label: "TOTAL RONDE", value: entry.totalRounds, color: "#fff" },
                    { label: "PERTANDINGAN", value: entry.totalMatches, color: "#fff" },
                    { label: "PEMAIN", value: entry.players.length, color: "#fff" },
                  ].map((s) => (
                    <div key={s.label} style={{
                      flex: "1 1 80px",
                      padding: "10px 12px",
                      background: "rgba(255,255,255,0.03)",
                      border: "1px solid rgba(255,255,255,0.06)",
                      borderRadius: 10,
                      textAlign: "center",
                    }}>
                      <div style={{ fontSize: 7, fontFamily: "'Orbitron',monospace", letterSpacing: 2, color: "rgba(255,255,255,0.3)", marginBottom: 4 }}>
                        {s.label}
                      </div>
                      <div style={{ fontFamily: "'Orbitron',monospace", fontSize: 14, fontWeight: 700, color: s.color }}>
                        {s.value}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Podium panel */}
                {(entry.championName || entry.secondName || entry.thirdName) && (
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {[
                      { icon: "🥇", label: "JUARA 1", name: entry.championName, color: "#ffd700", border: "rgba(255,215,0,0.3)", bg: "rgba(255,215,0,0.07)", beys: entry.championBeyblades },
                      { icon: "🥈", label: "JUARA 2", name: entry.secondName, color: "#c0c0c0", border: "rgba(192,192,192,0.25)", bg: "rgba(192,192,192,0.04)", beys: entry.secondBeyblades },
                      { icon: "🥉", label: "JUARA 3", name: entry.thirdName, color: "#cd7f32", border: "rgba(205,127,50,0.25)", bg: "rgba(205,127,50,0.04)", beys: entry.thirdBeyblades },
                    ].map((p) => p.name && (
                      <div key={p.label} style={{
                        flex: "1 1 160px",
                        padding: "10px 14px",
                        background: p.bg,
                        border: `1px solid ${p.border}`,
                        borderRadius: 10,
                      }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: p.beys ? 0 : 0 }}>
                          <span style={{ fontSize: 20, flexShrink: 0 }}>{p.icon}</span>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: 7, fontFamily: "'Orbitron',monospace", letterSpacing: 2, color: `${p.color}99`, marginBottom: 2 }}>
                              {p.label}
                            </div>
                            <div style={{
                              fontFamily: "'Orbitron',monospace", fontSize: 12, fontWeight: 700,
                              color: p.color, letterSpacing: 1,
                              overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                            }}>
                              {p.name}
                            </div>
                          </div>
                        </div>
                        <BeyList beyblades={p.beys} />
                      </div>
                    ))}
                  </div>
                )}

                {/* Players list */}
                <div>
                  <div style={{ fontSize: 9, fontFamily: "'Orbitron',monospace", letterSpacing: 2, color: "rgba(255,255,255,0.3)", marginBottom: 8 }}>
                    DAFTAR PEMAIN
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {entry.players.map((p) => (
                      <span key={p.id} style={{
                        padding: "3px 10px", borderRadius: 6,
                        background: p.id === entry.champion ? "rgba(255,215,0,0.15)" : "rgba(255,255,255,0.05)",
                        border: `1px solid ${p.id === entry.champion ? "rgba(255,215,0,0.4)" : "rgba(255,255,255,0.08)"}`,
                        color: p.id === entry.champion ? "#ffd700" : "rgba(255,255,255,0.6)",
                        fontSize: 11, fontFamily: "'Rajdhani',sans-serif", fontWeight: 600,
                      }}>
                        {p.id === entry.champion && "🏆 "}{p.name}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Match history */}
                {entry.matchHistory.length > 0 && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
                    {/* Header row with count */}
                    <div style={{
                      display: "flex", alignItems: "center", justifyContent: "space-between",
                      marginBottom: 8,
                    }}>
                      <div style={{ fontSize: 9, fontFamily: "'Orbitron',monospace", letterSpacing: 2, color: "rgba(255,255,255,0.3)" }}>
                        RIWAYAT PERTANDINGAN
                      </div>
                      <div style={{
                        fontSize: 9, fontFamily: "'Orbitron',monospace", letterSpacing: 1,
                        color: "rgba(255,255,255,0.25)",
                        background: "rgba(255,255,255,0.05)",
                        border: "1px solid rgba(255,255,255,0.08)",
                        borderRadius: 5, padding: "2px 8px",
                      }}>
                        {entry.matchHistory.length} pertandingan
                      </div>
                    </div>

                    {/* Scroll container */}
                    <div style={{ position: "relative" }}>
                      <div
                        ref={(el) => { scrollRefs.current[entry.id] = el; }}
                        style={{
                          maxHeight: 400,
                          overflowY: "auto",
                          overflowX: "hidden",
                          display: "flex",
                          flexDirection: "column",
                          gap: 4,
                          paddingRight: 6,
                          border: "1px solid rgba(255,255,255,0.07)",
                          borderRadius: 10,
                          padding: "8px",
                          background: "rgba(0,0,0,0.2)",
                          scrollbarWidth: "thin",
                          scrollbarColor: "rgba(255,255,255,0.15) transparent",
                        } as React.CSSProperties}
                      >
                        {(entry.matchHistory as (Omit<MatchRecord, "id"> & { id?: string })[])
                          .slice()
                          .sort((a, b) => a.matchNumber - b.matchNumber)
                          .map((m, i) => {
                            const isBlueWin = m.winnerId === m.bluePlayerId;
                            const isRedWin = m.winnerId === m.redPlayerId;
                            const stageLabel = m.stage === "finals" ? "FINAL" : m.groupId ? `GRP ${m.groupId}` : null;
                            return (
                              <div key={i} style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 8,
                                padding: "7px 10px",
                                borderRadius: 7,
                                background: i % 2 === 0 ? "rgba(255,255,255,0.02)" : "transparent",
                                borderBottom: i < entry.matchHistory.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none",
                              }}>
                                {/* Match number */}
                                <span style={{
                                  fontSize: 9, color: "rgba(255,255,255,0.2)",
                                  fontFamily: "'Orbitron',monospace",
                                  flexShrink: 0, width: 24, textAlign: "right",
                                }}>
                                  {m.matchNumber}
                                </span>

                                {/* Stage badge */}
                                {stageLabel && (
                                  <span style={{
                                    fontSize: 7,
                                    fontFamily: "'Orbitron',monospace",
                                    letterSpacing: 1,
                                    color: m.stage === "finals" ? "#c084fc"
                                      : m.groupId === "A" ? "#00e676" : "#ff9100",
                                    border: `1px solid ${m.stage === "finals" ? "#c084fc"
                                      : m.groupId === "A" ? "#00e676" : "#ff9100"}44`,
                                    padding: "1px 5px", borderRadius: 4,
                                    flexShrink: 0,
                                  }}>
                                    {stageLabel}
                                  </span>
                                )}

                                {/* Blue player */}
                                <span style={{
                                  flex: 1,
                                  fontSize: 11, fontFamily: "'Orbitron',monospace",
                                  color: isBlueWin ? "#00aaff" : "rgba(255,255,255,0.45)",
                                  fontWeight: isBlueWin ? 700 : 400,
                                  overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                                  textAlign: "right",
                                }}>
                                  {isBlueWin && "▶ "}{m.blueName}
                                </span>

                                {/* Score */}
                                <span style={{
                                  fontSize: 14, fontWeight: 900,
                                  fontFamily: "'Orbitron',monospace",
                                  color: "#fff",
                                  flexShrink: 0,
                                  background: "rgba(255,255,255,0.05)",
                                  border: "1px solid rgba(255,255,255,0.1)",
                                  borderRadius: 6,
                                  padding: "2px 10px",
                                  letterSpacing: 2,
                                }}>
                                  {m.blueScore} <span style={{ color: "rgba(255,255,255,0.3)", fontSize: 10 }}>vs</span> {m.redScore}
                                </span>

                                {/* Red player */}
                                <span style={{
                                  flex: 1,
                                  fontSize: 11, fontFamily: "'Orbitron',monospace",
                                  color: isRedWin ? "#ff4444" : "rgba(255,255,255,0.45)",
                                  fontWeight: isRedWin ? 700 : 400,
                                  overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                                }}>
                                  {m.redName}{isRedWin && " ◀"}
                                </span>
                              </div>
                            );
                          })}
                      </div>

                      {/* Scroll hint if many matches */}
                      {entry.matchHistory.length > 8 && (
                        <div style={{
                          position: "absolute", bottom: 0, left: 0, right: 0,
                          height: 36,
                          background: "linear-gradient(to bottom, transparent, rgba(10,10,20,0.85))",
                          borderRadius: "0 0 10px 10px",
                          pointerEvents: "none",
                          display: "flex", alignItems: "flex-end", justifyContent: "center",
                          paddingBottom: 4,
                        }}>
                          <span style={{
                            fontSize: 8, color: "rgba(255,255,255,0.2)",
                            fontFamily: "'Orbitron',monospace", letterSpacing: 2,
                          }}>
                            ▼ scroll
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
