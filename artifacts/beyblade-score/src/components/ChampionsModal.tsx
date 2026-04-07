import type { Player } from "@/lib/types";

const BEY_COLORS = ["#00aaff", "#ff2a2a", "#ffd700"];
const PODIUM = [
  { rank: 1, icon: "🥇", label: "JUARA 1", color: "#ffd700", glow: "rgba(255,215,0,0.35)", border: "rgba(255,215,0,0.4)", bg: "rgba(255,215,0,0.07)", size: 32 },
  { rank: 2, icon: "🥈", label: "JUARA 2", color: "#c0c0c0", glow: "rgba(192,192,192,0.2)",  border: "rgba(192,192,192,0.3)", bg: "rgba(192,192,192,0.04)", size: 24 },
  { rank: 3, icon: "🥉", label: "JUARA 3", color: "#cd7f32", glow: "rgba(205,127,50,0.2)",  border: "rgba(205,127,50,0.3)", bg: "rgba(205,127,50,0.04)", size: 24 },
];

interface Entry {
  id: string | null;
  name: string | null;
  beyblades: [string, string, string];
}

interface Props {
  champion: Entry;
  second: Entry;
  third: Entry;
  onClose: () => void;
}

function normBeys(player?: Player): [string, string, string] {
  if (!player?.beyblades) return ["", "", ""];
  const b = player.beyblades;
  if (Array.isArray(b)) return b;
  const r = b as unknown as Record<number, string>;
  return [r[0] ?? "", r[1] ?? "", r[2] ?? ""];
}

export function buildChampionEntries(
  tournament: { champion?: string | null; championName?: string | null; second?: string | null; secondName?: string | null; third?: string | null; thirdName?: string | null },
  players: Player[],
): { champion: Entry; second: Entry; third: Entry } {
  const find = (id?: string | null) => players.find((p) => p.id === id);
  return {
    champion: { id: tournament.champion ?? null, name: tournament.championName ?? null, beyblades: normBeys(find(tournament.champion)) },
    second:   { id: tournament.second ?? null,   name: tournament.secondName ?? null,   beyblades: normBeys(find(tournament.second)) },
    third:    { id: tournament.third ?? null,     name: tournament.thirdName ?? null,    beyblades: normBeys(find(tournament.third)) },
  };
}

export default function ChampionsModal({ champion, second, third, onClose }: Props) {
  const entries: (Entry & typeof PODIUM[number])[] = [
    { ...PODIUM[0], ...champion },
    { ...PODIUM[1], ...second },
    { ...PODIUM[2], ...third },
  ].filter((e) => e.name);

  return (
    <div
      className="modal-wrap open"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      style={{ alignItems: "center" }}
    >
      <div
        className="modal"
        style={{
          maxWidth: 520, width: "100%",
          background: "rgba(8,8,18,0.97)",
          border: "1px solid rgba(255,215,0,0.25)",
          boxShadow: "0 0 60px rgba(255,215,0,0.12)",
          borderRadius: 20,
          overflow: "hidden",
          padding: 0,
        }}
      >
        {/* Header */}
        <div style={{
          padding: "28px 24px 20px",
          textAlign: "center",
          borderBottom: "1px solid rgba(255,215,0,0.12)",
          background: "linear-gradient(to bottom, rgba(255,215,0,0.06), transparent)",
        }}>
          <div style={{ fontSize: 44, marginBottom: 8 }}>🏆</div>
          <div style={{
            fontFamily: "'Orbitron',monospace",
            fontSize: 18, fontWeight: 900, letterSpacing: 4,
            color: "#ffd700",
            textShadow: "0 0 30px rgba(255,215,0,0.6)",
          }}>
            PARA JUARA
          </div>
          <div style={{
            fontSize: 10, color: "rgba(255,255,255,0.3)",
            fontFamily: "'Orbitron',monospace", letterSpacing: 3, marginTop: 4,
          }}>
            BEYBLADE X · LAMPUNG TOURNAMENT
          </div>
        </div>

        {/* Podium cards */}
        <div style={{ padding: "20px 24px 24px", display: "flex", flexDirection: "column", gap: 12 }}>
          {entries.map((e) => (
            <div key={e.rank} style={{
              border: `1px solid ${e.border}`,
              borderRadius: 14,
              background: e.bg,
              boxShadow: `0 0 20px ${e.glow}`,
              padding: "14px 18px",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: e.beyblades.some(b => b.trim()) ? 10 : 0 }}>
                {/* Medal */}
                <div style={{ fontSize: e.size, flexShrink: 0 }}>{e.icon}</div>

                {/* Name block */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontSize: 8, fontFamily: "'Orbitron',monospace",
                    letterSpacing: 3, color: `${e.color}88`, marginBottom: 3,
                  }}>
                    {e.label}
                  </div>
                  <div style={{
                    fontFamily: "'Orbitron',monospace",
                    fontSize: e.rank === 1 ? 16 : 13,
                    fontWeight: 900, color: e.color,
                    letterSpacing: 1,
                    textShadow: `0 0 16px ${e.glow}`,
                    overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                  }}>
                    {e.name}
                  </div>
                </div>
              </div>

              {/* Beyblade pills */}
              {e.beyblades.some(b => b.trim()) && (
                <div>
                  <div style={{
                    fontSize: 7, fontFamily: "'Orbitron',monospace",
                    letterSpacing: 3, color: "rgba(255,255,255,0.25)",
                    marginBottom: 6,
                  }}>
                    BEYBLADE
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                    {e.beyblades.map((bey, i) =>
                      bey.trim() ? (
                        <div key={i} style={{
                          display: "flex", alignItems: "center", gap: 5,
                          padding: "4px 10px",
                          borderRadius: 7,
                          border: `1px solid ${BEY_COLORS[i]}44`,
                          background: `${BEY_COLORS[i]}12`,
                        }}>
                          <div style={{
                            width: 16, height: 16, borderRadius: "50%",
                            border: `1px solid ${BEY_COLORS[i]}77`,
                            background: `${BEY_COLORS[i]}22`,
                            display: "flex", alignItems: "center", justifyContent: "center",
                            fontSize: 8, fontWeight: 700, color: BEY_COLORS[i],
                            fontFamily: "'Orbitron',monospace", flexShrink: 0,
                          }}>{i + 1}</div>
                          <span style={{
                            color: BEY_COLORS[i], fontSize: 11, fontWeight: 600,
                            letterSpacing: 0.5, fontFamily: "'Rajdhani',sans-serif",
                          }}>{bey}</span>
                        </div>
                      ) : null
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Close button */}
        <div style={{ padding: "0 24px 24px", display: "flex", justifyContent: "center" }}>
          <button
            onClick={onClose}
            style={{
              padding: "10px 40px",
              fontFamily: "'Orbitron',monospace", fontSize: 11, letterSpacing: 2,
              background: "rgba(255,215,0,0.1)",
              border: "1px solid rgba(255,215,0,0.35)",
              color: "#ffd700", borderRadius: 10, cursor: "pointer",
            }}
          >
            TUTUP
          </button>
        </div>
      </div>
    </div>
  );
}
