import { useState } from "react";
import { setArenaMatch } from "@/lib/firebaseHelpers";
import type { ArenaId, BracketSlot, GroupId, Player, MatchRecord, CurrentMatch, Tournament } from "@/lib/types";

interface PrefillInfo {
  p1Id: string;
  p1Name: string;
  p2Id: string;
  p2Name: string;
  bracketSlot?: BracketSlot;
}

interface Props {
  arenaId: ArenaId;
  players: Player[];
  matchHistory: MatchRecord[];
  otherArenaMatch: CurrentMatch | null;
  onClose: () => void;
  tournament?: Tournament | null;
  prefill?: PrefillInfo | null;
}

const arenaLabel: Record<ArenaId, string> = { arena1: "ARENA 1", arena2: "ARENA 2" };
const arenaAccent: Record<ArenaId, string> = { arena1: "#ffd700", arena2: "#c084fc" };
const GROUP_COLORS: Record<GroupId, string> = { A: "#00e676", B: "#ff9100" };
const BRACKET_LABELS: Record<BracketSlot, string> = {
  WB_SF1: "WB Semi-Final 1", WB_SF2: "WB Semi-Final 2",
  WB_F: "Winners Final", LB_R1: "LB Round 1",
  LB_F: "Losers Final", GF1: "Grand Final", GF2: "Grand Final 2 (Reset)",
};

export default function SelectMatchModal({
  arenaId, players, matchHistory, otherArenaMatch, onClose, tournament, prefill,
}: Props) {
  const isFinals = tournament?.stage === "finals";
  const isGroupStage = tournament?.stage === "group" || !tournament;
  const currentRound = tournament?.currentRound ?? 1;

  const [blueId, setBlueId] = useState(prefill?.p1Id ?? "");
  const [redId, setRedId] = useState(prefill?.p2Id ?? "");
  const [loading, setLoading] = useState(false);

  const matchNumber = matchHistory.length + 1;
  const accent = arenaAccent[arenaId];

  const busyIds = new Set<string>();
  if (otherArenaMatch) {
    busyIds.add(otherArenaMatch.bluePlayerId);
    busyIds.add(otherArenaMatch.redPlayerId);
  }

  function hasPlayed(id1: string, id2: string) {
    return matchHistory.some(
      (m) =>
        (m.bluePlayerId === id1 && m.redPlayerId === id2) ||
        (m.bluePlayerId === id2 && m.redPlayerId === id1)
    );
  }

  const bluePlayer = players.find((p) => p.id === blueId);
  const redPlayer = players.find((p) => p.id === redId);

  const samePlayer = blueId && redId && blueId === redId;

  const differentGroup =
    !isFinals &&
    bluePlayer?.groupId && redPlayer?.groupId &&
    bluePlayer.groupId !== redPlayer.groupId;

  const alreadyPlayed = isGroupStage && blueId && redId && !samePlayer && hasPlayed(blueId, redId);

  const canStart = blueId && redId && !samePlayer && !differentGroup && !alreadyPlayed && !loading;

  const blueGroup = bluePlayer?.groupId;
  const redGroup = redPlayer?.groupId;

  async function handleStart() {
    if (!canStart || !bluePlayer || !redPlayer) return;
    setLoading(true);
    const match: CurrentMatch = {
      arenaId,
      bluePlayerId: blueId,
      blueName: bluePlayer.name,
      redPlayerId: redId,
      redName: redPlayer.name,
      blueScore: 0,
      redScore: 0,
      matchNumber,
      actionLog: [],
    };
    if (isFinals) {
      match.stage = "finals";
      if (prefill?.bracketSlot) match.bracketSlot = prefill.bracketSlot;
    } else {
      match.stage = "group";
      match.groupId = bluePlayer.groupId;
      match.swissRound = currentRound;
    }
    await setArenaMatch(arenaId, match);
    setLoading(false);
    onClose();
  }

  const selectStyle: React.CSSProperties = {
    width: "100%", padding: "11px 12px", borderRadius: 10,
    border: "1px solid rgba(255,255,255,0.15)",
    background: "rgba(255,255,255,0.05)",
    color: "#fff", fontFamily: "'Orbitron', monospace",
    fontSize: 12, outline: "none", letterSpacing: 1,
  };

  function playerOption(p: Player, forSide: "blue" | "red") {
    const otherGroup = forSide === "blue" ? redGroup : blueGroup;
    const otherId = forSide === "blue" ? redId : blueId;
    const busy = busyIds.has(p.id);
    const cross = !isFinals && !!(otherGroup && p.groupId && p.groupId !== otherGroup);
    const played = isGroupStage && otherId && otherId !== p.id && hasPlayed(otherId, p.id);
    const unavailable = busy || cross || played;
    let reason = busy ? "bertanding" : cross ? "beda grup" : played ? "sudah bertemu" : "";
    const prefix = p.groupId ? `[Grup ${p.groupId}] ` : "";
    return { unavailable, label: unavailable ? `${prefix}${p.name} (${reason})` : `${prefix}${p.name}` };
  }

  const groupA = players.filter((p) => p.groupId === "A");
  const groupB = players.filter((p) => p.groupId === "B");
  const ungrouped = players.filter((p) => !p.groupId);
  const hasGroups = players.some((p) => p.groupId);

  function renderOptions(forSide: "blue" | "red", list: Player[], groupLabel?: string, groupId?: GroupId) {
    const otherId = forSide === "blue" ? redId : blueId;
    return [
      ...(groupLabel && groupId
        ? [<option key={`hdr-${groupId}`} disabled style={{ background: "#07080f", color: GROUP_COLORS[groupId], fontWeight: 900 }}>── GRUP {groupLabel} ──</option>]
        : []),
      ...list.map((p) => {
        const { unavailable, label } = playerOption(p, forSide);
        return (
          <option key={p.id} value={p.id} disabled={unavailable || p.id === otherId}
            style={{ background: "#07080f", color: unavailable ? "rgba(255,255,255,0.25)" : "#fff" }}>
            {label}
          </option>
        );
      }),
    ];
  }

  // Lock the players when prefill is set (both bracket and Swiss pre-fill)
  const locked = !!prefill;

  return (
    <div className="modal-wrap open" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" style={{ maxWidth: 520 }}>
        <div className="modal-content">
          <div className="modal-team" style={{ color: accent, marginBottom: 4 }}>PILIH PERTANDINGAN</div>
          <div style={{ fontFamily: "'Orbitron',monospace", fontSize: 11, letterSpacing: 3, color: accent + "aa", marginBottom: 12 }}>
            {arenaLabel[arenaId]} · MATCH #{matchNumber}
          </div>

          {/* Stage badge */}
          {tournament && (
            <div style={{ display: "flex", gap: 8, justifyContent: "center", marginBottom: 14, flexWrap: "wrap" }}>
              {isFinals && prefill?.bracketSlot && (
                <div style={{
                  padding: "4px 14px", borderRadius: 100,
                  border: "1px solid rgba(255,215,0,0.4)", background: "rgba(255,215,0,0.08)",
                  color: "#ffd700", fontFamily: "'Orbitron',monospace", fontSize: 9, letterSpacing: 2,
                }}>
                  🏆 {BRACKET_LABELS[prefill.bracketSlot]}
                </div>
              )}
              {isFinals && !prefill?.bracketSlot && (
                <div style={{ padding: "4px 14px", borderRadius: 100, border: "1px solid rgba(255,215,0,0.3)", background: "rgba(255,215,0,0.06)", color: "#ffd700", fontFamily: "'Orbitron',monospace", fontSize: 9, letterSpacing: 2 }}>
                  🏆 FINAL STAGE
                </div>
              )}
              {!isFinals && tournament?.stage === "group" && (
                <div style={{ padding: "4px 14px", borderRadius: 100, border: "1px solid rgba(0,170,255,0.3)", background: "rgba(0,170,255,0.06)", color: "#00aaff", fontFamily: "'Orbitron',monospace", fontSize: 9, letterSpacing: 2 }}>
                  SWISS · RONDE {currentRound}
                </div>
              )}
            </div>
          )}

          {/* Group legend (group stage only) */}
          {hasGroups && !isFinals && (
            <div style={{ display: "flex", gap: 10, marginBottom: 14, justifyContent: "center" }}>
              {(["A", "B"] as GroupId[]).map((g) => (
                <div key={g} style={{
                  padding: "3px 12px", borderRadius: 100,
                  border: `1px solid ${GROUP_COLORS[g]}55`, background: `${GROUP_COLORS[g]}11`,
                  color: GROUP_COLORS[g], fontFamily: "'Orbitron',monospace", fontSize: 9, letterSpacing: 2,
                }}>
                  GRUP {g} · {players.filter((p) => p.groupId === g).length} pemain
                </div>
              ))}
            </div>
          )}

          {/* Player selectors */}
          <div style={{ display: "flex", gap: 14, marginBottom: 14, flexWrap: "wrap" }}>
            {/* Blue */}
            <div style={{ flex: 1, minWidth: 150 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                <span style={{ color: "#00aaff", fontFamily: "'Orbitron',monospace", fontSize: 10, letterSpacing: 2 }}>PEMAIN BIRU</span>
                {bluePlayer?.groupId && !isFinals && (
                  <span style={{ padding: "1px 7px", borderRadius: 4, border: `1px solid ${GROUP_COLORS[bluePlayer.groupId]}44`, background: `${GROUP_COLORS[bluePlayer.groupId]}11`, color: GROUP_COLORS[bluePlayer.groupId], fontSize: 9 }}>
                    GRP {bluePlayer.groupId}
                  </span>
                )}
              </div>
              {locked ? (
                <div style={{ ...selectStyle, display: "flex", alignItems: "center", color: "#00aaff", borderColor: "rgba(0,170,255,0.5)", cursor: "default" }}>
                  {prefill?.p1Name}
                </div>
              ) : (
                <select value={blueId} onChange={(e) => setBlueId(e.target.value)}
                  style={{ ...selectStyle, borderColor: blueId ? "rgba(0,170,255,0.5)" : undefined, color: blueId ? "#00aaff" : "rgba(255,255,255,0.35)" }}>
                  <option value="" disabled style={{ background: "#07080f" }}>Pilih pemain...</option>
                  {isFinals
                    ? renderOptions("blue", players)
                    : hasGroups
                      ? [...renderOptions("blue", groupA, "A", "A"), ...renderOptions("blue", groupB, "B", "B")]
                      : renderOptions("blue", ungrouped)}
                </select>
              )}
            </div>

            <div style={{ display: "flex", alignItems: "center", paddingTop: 22, opacity: 0.4, fontFamily: "'Orbitron',monospace", fontSize: 12 }}>VS</div>

            {/* Red */}
            <div style={{ flex: 1, minWidth: 150 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                <span style={{ color: "#ff2a2a", fontFamily: "'Orbitron',monospace", fontSize: 10, letterSpacing: 2 }}>PEMAIN MERAH</span>
                {redPlayer?.groupId && !isFinals && (
                  <span style={{ padding: "1px 7px", borderRadius: 4, border: `1px solid ${GROUP_COLORS[redPlayer.groupId]}44`, background: `${GROUP_COLORS[redPlayer.groupId]}11`, color: GROUP_COLORS[redPlayer.groupId], fontSize: 9 }}>
                    GRP {redPlayer.groupId}
                  </span>
                )}
              </div>
              {locked ? (
                <div style={{ ...selectStyle, display: "flex", alignItems: "center", color: "#ff2a2a", borderColor: "rgba(255,42,42,0.5)", cursor: "default" }}>
                  {prefill?.p2Name}
                </div>
              ) : (
                <select value={redId} onChange={(e) => setRedId(e.target.value)}
                  style={{ ...selectStyle, borderColor: redId ? "rgba(255,42,42,0.5)" : undefined, color: redId ? "#ff2a2a" : "rgba(255,255,255,0.35)" }}>
                  <option value="" disabled style={{ background: "#07080f" }}>Pilih pemain...</option>
                  {isFinals
                    ? renderOptions("red", players)
                    : hasGroups
                      ? [...renderOptions("red", groupA, "A", "A"), ...renderOptions("red", groupB, "B", "B")]
                      : renderOptions("red", ungrouped)}
                </select>
              )}
            </div>
          </div>

          {/* Validation messages */}
          {samePlayer && <div style={{ color: "#ff6b6b", fontSize: 11, marginBottom: 10, fontFamily: "'Orbitron',monospace" }}>⚠ Pemain tidak boleh sama!</div>}
          {differentGroup && !samePlayer && <div style={{ color: "#ff6b6b", fontSize: 11, marginBottom: 10, fontFamily: "'Orbitron',monospace" }}>⚠ Pemain berada di grup berbeda!</div>}
          {alreadyPlayed && !differentGroup && <div style={{ color: "#ff6b6b", fontSize: 11, marginBottom: 10, fontFamily: "'Orbitron',monospace" }}>⚠ Kedua pemain sudah pernah bertanding!</div>}

          <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
            <button className="btn-secondary" onClick={onClose} style={{ minWidth: 90 }}>Batal</button>
            <button
              className="btn-win"
              onClick={handleStart}
              disabled={!canStart}
              style={{
                padding: "12px 28px", fontSize: 12,
                borderColor: accent, boxShadow: `0 0 20px ${accent}44`, animation: "none",
                background: `linear-gradient(90deg, ${accent}bb, ${accent}, ${accent}bb)`,
              }}
            >
              {loading ? "..." : "MULAI PERTANDINGAN"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
