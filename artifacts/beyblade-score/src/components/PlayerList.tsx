import { useState } from "react";
import { removePlayer, updatePlayer } from "@/lib/firebaseHelpers";
import type { GroupId, Player, MatchRecord, Tournament } from "@/lib/types";

interface Props {
  players: Player[];
  matchHistory: MatchRecord[];
  tournament?: Tournament | null;
  onAddPlayer: () => void;
  tournamentRunning?: boolean;
}

const GROUP_COLORS: Record<GroupId, string> = { A: "#00e676", B: "#ff9100" };
const GROUP_GLOW: Record<GroupId, string> = { A: "0 0 24px #00e67640", B: "0 0 24px #ff910040" };
const BEY_COLORS = ["#00aaff", "#ff2a2a", "#ffd700"];
const RANK_COLORS = ["#ffd700", "#c0c0c0", "#cd7f32"];
const RANK_LABELS = ["🥇", "🥈", "🥉"];

const inputBase: React.CSSProperties = {
  width: "100%",
  padding: "7px 10px",
  borderRadius: 8,
  border: "1px solid rgba(255,255,255,0.15)",
  background: "rgba(255,255,255,0.05)",
  color: "#fff",
  fontFamily: "'Rajdhani', sans-serif",
  fontSize: 13,
  fontWeight: 600,
  outline: "none",
  letterSpacing: 0.8,
};

export default function PlayerList({ players, matchHistory, tournament, onAddPlayer, tournamentRunning = false }: Props) {
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editBeyblades, setEditBeyblades] = useState<[string, string, string]>(["", "", ""]);
  const [saving, setSaving] = useState(false);

  function startEdit(player: Player, e: React.MouseEvent) {
    e.stopPropagation();
    const beys: [string, string, string] = Array.isArray(player.beyblades)
      ? player.beyblades
      : [(player.beyblades as unknown as Record<number, string>)?.[0] ?? "", (player.beyblades as unknown as Record<number, string>)?.[1] ?? "", (player.beyblades as unknown as Record<number, string>)?.[2] ?? ""];
    setEditName(player.name);
    setEditBeyblades(beys);
    setEditingId(player.id);
    setExpandedId(player.id);
    setConfirmDelete(null);
  }

  async function saveEdit(id: string) {
    if (!editName.trim()) return;
    setSaving(true);
    await updatePlayer(id, editName.trim(), editBeyblades);
    setSaving(false);
    setEditingId(null);
    setExpandedId(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setExpandedId(null);
  }

  function setBey(index: number, value: string) {
    const next: [string, string, string] = [...editBeyblades] as [string, string, string];
    next[index] = value;
    setEditBeyblades(next);
  }

  /** Count bye wins for a player across all swiss rounds */
  function getByeWins(playerId: string): number {
    const swissRounds = tournament?.swissRounds;
    if (!swissRounds) return 0;
    let count = 0;
    for (const pairings of Object.values(swissRounds)) {
      const arr = Array.isArray(pairings) ? pairings : Object.values(pairings as Record<string, unknown>) as typeof pairings;
      for (const p of arr) {
        if (!p.p2Id && p.p1Id === playerId) count++;
      }
    }
    return count;
  }

  function getPlayerStats(playerId: string) {
    const ms = matchHistory.filter((m) => m.bluePlayerId === playerId || m.redPlayerId === playerId);
    const matchWins = ms.filter((m) => m.winnerId === playerId).length;
    const byeWins = getByeWins(playerId);
    const wins = matchWins + byeWins;
    const losses = ms.filter((m) => !m.isDraw && m.winnerId !== null && m.winnerId !== playerId).length;
    const draws = ms.filter((m) => m.isDraw).length;
    const totalPoints = ms.reduce((sum, m) => sum + (m.bluePlayerId === playerId ? m.blueScore : m.redScore), 0);
    return { matches: ms.length + byeWins, wins, losses, draws, totalPoints, byeWins };
  }

  const withStats = players.map((p) => ({ ...p, stats: getPlayerStats(p.id) }));

  const sortedAll = [...withStats].sort((a, b) => {
    if (b.stats.wins !== a.stats.wins) return b.stats.wins - a.stats.wins;
    return b.stats.totalPoints - a.stats.totalPoints;
  });

  const groupA = sortedAll.filter((p) => p.groupId === "A");
  const groupB = sortedAll.filter((p) => p.groupId === "B");

  function PlayerCard({ player, index, accentColor }: { player: typeof withStats[number]; index: number; accentColor?: string }) {
    const { stats } = player;
    const winRate = stats.matches > 0 ? Math.round((stats.wins / stats.matches) * 100) : 0;
    const pointColor = stats.totalPoints > 0 ? "#00aaff" : stats.totalPoints < 0 ? "#ff2a2a" : "rgba(255,255,255,0.5)";
    const isExpanded = expandedId === player.id;
    const isEditing = editingId === player.id;
    const beyblades: [string, string, string] = Array.isArray(player.beyblades)
      ? player.beyblades
      : [(player.beyblades as unknown as Record<number, string>)?.[0] ?? "", (player.beyblades as unknown as Record<number, string>)?.[1] ?? "", (player.beyblades as unknown as Record<number, string>)?.[2] ?? ""];
    const hasBeyblades = beyblades.some((b) => b.trim() !== "");
    const isTop3 = index < 3 && stats.matches > 0;
    const rankBorder = isTop3 ? `${RANK_COLORS[index]}33` : "rgba(255,255,255,0.06)";
    const rankBg = isTop3
      ? `rgba(${index === 0 ? "255,215,0" : index === 1 ? "192,192,192" : "205,127,50"},0.04)`
      : "rgba(255,255,255,0.02)";

    const canExpand = hasBeyblades || !tournamentRunning;

    return (
      <div key={player.id}>
        <div
          onClick={() => {
            if (isEditing) return;
            if (canExpand) setExpandedId(isExpanded ? null : player.id);
          }}
          style={{
            display: "grid",
            gridTemplateColumns: "26px 1fr 60px 70px",
            gap: 8,
            alignItems: "center",
            padding: "10px 12px",
            border: `1px solid ${rankBorder}`,
            borderBottomLeftRadius: isExpanded ? 0 : 10,
            borderBottomRightRadius: isExpanded ? 0 : 10,
            borderRadius: isExpanded ? "10px 10px 0 0" : 10,
            background: rankBg,
            cursor: canExpand ? "pointer" : "default",
            transition: "background 0.15s, border-color 0.15s",
          }}
        >
          {/* Rank */}
          <div style={{
            fontFamily: "'Orbitron',monospace",
            fontSize: isTop3 ? 15 : 11,
            color: isTop3 ? RANK_COLORS[index] : "rgba(255,255,255,0.25)",
            textAlign: "center",
          }}>
            {isTop3 ? RANK_LABELS[index] : index + 1}
          </div>

          {/* Name + controls */}
          <div style={{ display: "flex", alignItems: "center", gap: 5, minWidth: 0 }}>
            <div style={{
              fontFamily: "'Orbitron',monospace",
              fontSize: 11, fontWeight: 700, color: "#fff", letterSpacing: 0.8,
              overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
              flex: 1,
            }}>
              {player.name}
            </div>
            {canExpand && !isEditing && (
              <span style={{
                fontSize: 8, color: "rgba(255,255,255,0.25)",
                transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)",
                display: "inline-block", transition: "transform 0.2s", flexShrink: 0,
              }}>▼</span>
            )}

            {/* Controls — only shown when tournament NOT running */}
            {!tournamentRunning && (
              <>
                {confirmDelete === player.id ? (
                  <div style={{ display: "flex", gap: 3, flexShrink: 0, marginLeft: 4 }} onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => { removePlayer(player.id); setConfirmDelete(null); }}
                      style={{ padding: "2px 7px", background: "rgba(255,42,42,0.2)", border: "1px solid #ff2a2a", color: "#ff2a2a", borderRadius: 4, cursor: "pointer", fontSize: 9 }}>
                      Hapus
                    </button>
                    <button onClick={() => setConfirmDelete(null)}
                      style={{ padding: "2px 6px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.15)", color: "rgba(255,255,255,0.5)", borderRadius: 4, cursor: "pointer", fontSize: 9 }}>
                      Batal
                    </button>
                  </div>
                ) : (
                  <div style={{ display: "flex", gap: 2, flexShrink: 0 }} onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={(e) => startEdit(player, e)}
                      title="Edit pemain"
                      style={{ padding: "1px 5px", background: "transparent", border: "none", color: "rgba(255,215,0,0.45)", cursor: "pointer", fontSize: 10, flexShrink: 0 }}
                    >✎</button>
                    <button
                      onClick={(e) => { e.stopPropagation(); setConfirmDelete(player.id); }}
                      style={{ padding: "1px 5px", background: "transparent", border: "none", color: "rgba(255,255,255,0.18)", cursor: "pointer", fontSize: 10, flexShrink: 0 }}
                    >✕</button>
                  </div>
                )}
              </>
            )}

            {/* Lock icon when tournament is running */}
            {tournamentRunning && (
              <span style={{ fontSize: 9, color: "rgba(255,120,0,0.4)", flexShrink: 0, marginLeft: 2 }} title="Data terkunci selama turnamen berjalan">🔒</span>
            )}
          </div>

          {/* M/W/L + BYE badge */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
            <div style={{ display: "flex", gap: 1, justifyContent: "center", fontSize: 9 }}>
              <span style={{ color: "rgba(255,255,255,0.35)" }}>{stats.matches}</span>
              <span style={{ color: "rgba(255,255,255,0.15)" }}>/</span>
              <span style={{ color: "#00aaff" }}>{stats.wins}</span>
              <span style={{ color: "rgba(255,255,255,0.15)" }}>/</span>
              <span style={{ color: "#ff2a2a" }}>{stats.losses}</span>
            </div>
            {stats.byeWins > 0 && (
              <span style={{
                fontSize: 7, letterSpacing: 1, padding: "1px 4px",
                borderRadius: 3, border: "1px solid rgba(255,215,0,0.35)",
                background: "rgba(255,215,0,0.08)", color: "#ffd70099",
                fontFamily: "'Orbitron',monospace",
              }}>BYE×{stats.byeWins}</span>
            )}
          </div>

          {/* Points */}
          <div style={{
            fontFamily: "'Orbitron',monospace", fontSize: 16, fontWeight: 900,
            color: pointColor, textAlign: "right",
            textShadow: stats.totalPoints !== 0 ? `0 0 16px ${pointColor}88` : "none",
          }}>
            {stats.totalPoints > 0 ? `+${stats.totalPoints}` : stats.totalPoints === 0 ? "0" : stats.totalPoints}
          </div>
        </div>

        {/* Win rate bar */}
        {stats.matches > 0 && !isExpanded && (
          <div style={{ height: 2, background: "rgba(255,255,255,0.06)", borderRadius: "0 0 10px 10px", overflow: "hidden", marginBottom: 0 }}>
            <div style={{
              width: `${winRate}%`, height: "100%",
              background: accentColor ?? (winRate >= 60 ? "#00aaff" : winRate >= 40 ? "#ffd700" : "#ff2a2a"),
              opacity: 0.7,
              transition: "width 0.4s",
            }} />
          </div>
        )}

        {/* Expanded panel */}
        {isExpanded && (
          <div style={{
            border: "1px solid rgba(255,255,255,0.07)", borderTop: "none",
            borderRadius: "0 0 10px 10px",
            background: "rgba(255,255,255,0.02)",
            padding: "12px 14px",
          }}>

            {/* ── EDIT FORM (only before tournament) ── */}
            {isEditing ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {/* Name field */}
                <div>
                  <div style={{ fontSize: 8, letterSpacing: 3, color: "rgba(255,255,255,0.3)", fontFamily: "'Orbitron',monospace", marginBottom: 4 }}>
                    NAMA PEMAIN
                  </div>
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    style={{ ...inputBase, color: "#fff" }}
                    placeholder="Nama pemain"
                    autoFocus
                    onClick={(e) => e.stopPropagation()}
                  />
                </div>

                {/* Beyblade fields */}
                <div>
                  <div style={{ fontSize: 8, letterSpacing: 3, color: "rgba(255,255,255,0.3)", fontFamily: "'Orbitron',monospace", marginBottom: 6 }}>
                    BEYBLADE
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {([0, 1, 2] as const).map((i) => (
                      <div key={i} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div style={{
                          width: 20, height: 20, borderRadius: "50%",
                          border: `1px solid ${BEY_COLORS[i]}66`,
                          background: `${BEY_COLORS[i]}22`,
                          display: "flex", alignItems: "center", justifyContent: "center",
                          fontSize: 9, fontWeight: 700, color: BEY_COLORS[i],
                          fontFamily: "'Orbitron',monospace", flexShrink: 0,
                        }}>{i + 1}</div>
                        <input
                          value={editBeyblades[i]}
                          onChange={(e) => setBey(i, e.target.value)}
                          style={{ ...inputBase, borderColor: `${BEY_COLORS[i]}44`, color: BEY_COLORS[i] }}
                          placeholder={`Beyblade ${i + 1}`}
                          onClick={(e) => e.stopPropagation()}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Save / Cancel */}
                <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }} onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={cancelEdit}
                    style={{ padding: "6px 16px", borderRadius: 8, border: "1px solid rgba(255,255,255,0.15)", background: "rgba(255,255,255,0.05)", color: "rgba(255,255,255,0.6)", cursor: "pointer", fontSize: 11, fontFamily: "'Orbitron',monospace", letterSpacing: 1 }}
                  >
                    BATAL
                  </button>
                  <button
                    onClick={() => saveEdit(player.id)}
                    disabled={saving || !editName.trim()}
                    style={{ padding: "6px 18px", borderRadius: 8, border: "1px solid #ffd70066", background: "rgba(255,215,0,0.12)", color: "#ffd700", cursor: saving ? "default" : "pointer", fontSize: 11, fontFamily: "'Orbitron',monospace", letterSpacing: 1, opacity: saving ? 0.5 : 1 }}
                  >
                    {saving ? "..." : "SIMPAN"}
                  </button>
                </div>
              </div>
            ) : (
              /* ── READ-ONLY BEYBLADE VIEW ── */
              hasBeyblades ? (
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <div style={{ fontSize: 8, letterSpacing: 3, color: "rgba(255,255,255,0.25)", fontFamily: "'Orbitron',monospace", width: "100%", marginBottom: 2 }}>
                    BEYBLADE
                  </div>
                  {beyblades.map((bey, i) =>
                    bey.trim() ? (
                      <div key={i} style={{
                        display: "flex", alignItems: "center", gap: 6,
                        padding: "5px 10px", border: `1px solid ${BEY_COLORS[i]}33`,
                        borderRadius: 7, background: `${BEY_COLORS[i]}0d`,
                        flex: "1 1 auto", minWidth: 100,
                      }}>
                        <div style={{
                          width: 18, height: 18, borderRadius: "50%",
                          border: `1px solid ${BEY_COLORS[i]}66`, background: `${BEY_COLORS[i]}22`,
                          display: "flex", alignItems: "center", justifyContent: "center",
                          fontSize: 9, fontWeight: 700, color: BEY_COLORS[i],
                          fontFamily: "'Orbitron',monospace", flexShrink: 0,
                        }}>{i + 1}</div>
                        <span style={{ color: BEY_COLORS[i], fontSize: 11, fontWeight: 600, letterSpacing: 0.8 }}>{bey}</span>
                      </div>
                    ) : null
                  )}
                </div>
              ) : (
                /* No beyblades yet — prompt to edit */
                !tournamentRunning && (
                  <div style={{ textAlign: "center", color: "rgba(255,255,255,0.3)", fontSize: 11, padding: "8px 0" }}>
                    Belum ada beyblade. <span style={{ color: "#ffd70088", cursor: "pointer" }} onClick={(e) => startEdit(player, e)}>Tambah sekarang ✎</span>
                  </div>
                )
              )
            )}
          </div>
        )}
      </div>
    );
  }

  function GroupTable({ group, groupId }: { group: typeof withStats; groupId: GroupId }) {
    const color = GROUP_COLORS[groupId];
    const glow = GROUP_GLOW[groupId];
    return (
      <div style={{
        flex: "1 1 340px",
        border: `1px solid ${color}33`,
        borderRadius: 14,
        background: `${color}06`,
        boxShadow: glow,
        overflow: "hidden",
      }}>
        <div style={{
          padding: "12px 16px",
          borderBottom: `1px solid ${color}22`,
          background: `${color}0f`,
          display: "flex", alignItems: "center", gap: 10,
        }}>
          <div style={{
            width: 32, height: 32, borderRadius: "50%",
            border: `2px solid ${color}`,
            background: `${color}22`,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontFamily: "'Orbitron',monospace",
            fontSize: 14, fontWeight: 900, color,
            boxShadow: glow,
          }}>
            {groupId}
          </div>
          <div>
            <div style={{ fontFamily: "'Orbitron',monospace", fontSize: 13, fontWeight: 700, color, letterSpacing: 2 }}>
              GRUP {groupId}
            </div>
            <div style={{ fontSize: 10, color: "rgba(255,255,255,0.35)", marginTop: 1 }}>
              {group.length} pemain
            </div>
          </div>
          <div style={{ marginLeft: "auto", display: "flex", gap: 10, fontSize: 9, color: "rgba(255,255,255,0.3)", fontFamily: "'Orbitron',monospace" }}>
            <span>M/W/L</span>
            <span>PTS</span>
          </div>
        </div>

        <div style={{ padding: "10px 10px", display: "flex", flexDirection: "column", gap: 6 }}>
          {group.length === 0 ? (
            <div style={{ textAlign: "center", color: "rgba(255,255,255,0.2)", fontSize: 11, padding: "20px 0", fontFamily: "'Rajdhani',sans-serif" }}>
              Belum ada pemain
            </div>
          ) : (
            group.map((player, i) => (
              <PlayerCard key={player.id} player={player} index={i} accentColor={color} />
            ))
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="panel">
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div className="panel-title" style={{ margin: 0 }}>DAFTAR PEMAIN · KLASEMEN</div>
          {tournamentRunning && (
            <div style={{ fontSize: 9, letterSpacing: 2, color: "rgba(255,120,0,0.7)", fontFamily: "'Orbitron',monospace", padding: "3px 8px", border: "1px solid rgba(255,120,0,0.3)", borderRadius: 6 }}>
              🔒 DATA TERKUNCI
            </div>
          )}
        </div>
        <button
          className="btn-secondary"
          onClick={onAddPlayer}
          disabled={tournamentRunning}
          style={{ fontSize: 11, padding: "8px 16px", opacity: tournamentRunning ? 0.35 : 1, cursor: tournamentRunning ? "not-allowed" : "pointer" }}
          title={tournamentRunning ? "Tidak bisa menambah pemain saat turnamen berjalan" : undefined}
        >
          + TAMBAH PEMAIN
        </button>
      </div>

      {tournamentRunning ? (
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "flex-start" }}>
          <GroupTable group={groupA} groupId="A" />
          <GroupTable group={groupB} groupId="B" />
        </div>
      ) : (
        <>
          {sortedAll.length === 0 ? (
            <div className="empty-text">Belum ada pemain. Tambahkan pemain untuk memulai.</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <div style={{
                display: "grid",
                gridTemplateColumns: "26px 1fr 60px 70px",
                gap: 8, padding: "3px 12px",
                fontSize: 9, letterSpacing: 2,
                color: "rgba(255,255,255,0.3)",
                fontFamily: "'Orbitron',monospace",
              }}>
                <span>#</span>
                <span>PEMAIN</span>
                <span style={{ textAlign: "center" }}>M/W/L</span>
                <span style={{ textAlign: "right" }}>PTS</span>
              </div>
              {sortedAll.map((player, i) => (
                <PlayerCard key={player.id} player={player} index={i} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
