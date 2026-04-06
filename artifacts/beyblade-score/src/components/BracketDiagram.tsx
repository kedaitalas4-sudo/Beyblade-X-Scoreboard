import { useRef, useEffect, useState } from "react";
import type { ArenaId, BracketMatch, BracketSlot, MatchRecord, Tournament } from "@/lib/types";

interface Props {
  tournament: Tournament;
  matchHistory: MatchRecord[];
  busyArenas: { arena1: boolean; arena2: boolean };
  onPlay: (slot: BracketSlot, arenaId: ArenaId) => void;
}

const CW = 190; // card width
const CH = 82;  // card height

const WB_C = "#00aaff";
const LB_C = "#ff9100";
const GF_C = "#ffd700";
const PRE_C = "#c084fc";

const SLOT_META: Record<BracketSlot, { label: string; color: string }> = {
  PRE1:    { label: "PRELIM 1",    color: PRE_C },
  PRE2:    { label: "PRELIM 2",    color: PRE_C },
  WB_QF1:  { label: "WB QUARTER 1", color: WB_C },
  WB_QF2:  { label: "WB QUARTER 2", color: WB_C },
  WB_QF3:  { label: "WB QUARTER 3", color: WB_C },
  WB_QF4:  { label: "WB QUARTER 4", color: WB_C },
  LB_QF1:  { label: "LB QUARTER 1", color: LB_C },
  LB_QF2:  { label: "LB QUARTER 2", color: LB_C },
  LB_R2_1: { label: "LB RONDE 2A",  color: LB_C },
  LB_R2_2: { label: "LB RONDE 2B",  color: LB_C },
  LB_SF:   { label: "LB SEMI",      color: LB_C },
  WB_SF1:  { label: "WB SEMI 1",   color: WB_C },
  WB_SF2:  { label: "WB SEMI 2",   color: WB_C },
  WB_F:    { label: "WB FINAL",    color: WB_C },
  LB_R1:   { label: "LB RONDE 1",  color: LB_C },
  LB_F:    { label: "LB FINAL",    color: LB_C },
  GF1:     { label: "GRAND FINAL", color: GF_C },
  GF2:     { label: "GRAND FINAL 2", color: GF_C },
};

// SVG path: horizontal elbow routing from (x1,y1) to (x2,y2)
function elbowPath(x1: number, y1: number, x2: number, y2: number): string {
  const mx = Math.round((x1 + x2) / 2);
  return `M${x1} ${y1} L${mx} ${y1} L${mx} ${y2} L${x2} ${y2}`;
}

// Card center-right output point
function cout(x: number, y: number) { return [x + CW, y + CH / 2] as const; }
// Card left input at p1 position (top quarter)
function cinP1(x: number, y: number) { return [x, y + CH * 0.28] as const; }
// Card left input at p2 position (bottom quarter)
function cinP2(x: number, y: number) { return [x, y + CH * 0.72] as const; }
// Card left input at center
function cinC(x: number, y: number) { return [x, y + CH * 0.5] as const; }

// ─── Small match card ────────────────────────────────────────────────────────

function MatchCard({
  slot, match, matchHistory, busyArenas, onPlay, compact,
}: {
  slot: BracketSlot;
  match?: BracketMatch;
  matchHistory: MatchRecord[];
  busyArenas: { arena1: boolean; arena2: boolean };
  onPlay: (arenaId: ArenaId) => void;
  compact?: boolean;
}) {
  const { label, color } = SLOT_META[slot];

  if (!match) {
    return (
      <div style={{
        width: CW, height: CH,
        border: "1px solid rgba(255,255,255,0.07)",
        borderRadius: 10, background: "rgba(255,255,255,0.01)",
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        <span style={{ fontFamily: "'Orbitron',monospace", fontSize: 8, color: "rgba(255,255,255,0.2)", letterSpacing: 1 }}>
          {label}
        </span>
      </div>
    );
  }

  const both = !!(match.p1Id && match.p2Id);
  const done = !!match.winnerId;
  const avail = both && !done;

  const rec = matchHistory.find((m) =>
    m.bracketSlot === slot ||
    (both && ((m.bluePlayerId === match.p1Id && m.redPlayerId === match.p2Id) ||
              (m.bluePlayerId === match.p2Id && m.redPlayerId === match.p1Id)))
  );

  const p1IsW = done && match.winnerId === match.p1Id;
  const p2IsW = done && match.winnerId === match.p2Id;
  const p1Sc = rec ? (rec.bluePlayerId === match.p1Id ? rec.blueScore : rec.redScore) : null;
  const p2Sc = rec ? (rec.bluePlayerId === match.p2Id ? rec.blueScore : rec.redScore) : null;

  const borderCol = done ? `${color}44` : avail ? `${color}88` : "rgba(255,255,255,0.1)";
  const bgCol = done ? `${color}07` : avail ? `${color}10` : "rgba(0,0,0,0.2)";

  return (
    <div style={{
      width: CW, height: CH,
      border: `1px solid ${borderCol}`,
      borderRadius: 10, background: bgCol,
      overflow: "hidden", display: "flex", flexDirection: "column",
      boxShadow: avail ? `0 0 14px ${color}28` : "none",
    }}>
      {/* Header */}
      <div style={{
        padding: "3px 8px",
        background: done ? `${color}14` : avail ? `${color}20` : "rgba(255,255,255,0.03)",
        borderBottom: `1px solid ${color}22`,
        display: "flex", alignItems: "center", justifyContent: "space-between",
      }}>
        <span style={{ fontFamily: "'Orbitron',monospace", fontSize: 7, letterSpacing: 1.2, color, fontWeight: 700 }}>
          {label}
        </span>
        {done && <span style={{ fontSize: 9 }}>✓</span>}
        {avail && (
          <span style={{
            fontSize: 7, color, fontFamily: "'Orbitron',monospace", letterSpacing: 0.5,
            animation: "pulse 1.5s infinite",
          }}>
            ● SIAP
          </span>
        )}
        {!both && !done && (
          <span style={{ fontSize: 7, color: "rgba(255,255,255,0.2)", fontFamily: "'Orbitron',monospace" }}>
            MENUNGGU
          </span>
        )}
      </div>

      {/* Players */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-around", padding: "2px 8px" }}>
        {[
          { id: match.p1Id, name: match.p1Name, isW: p1IsW, sc: p1Sc },
          { id: match.p2Id, name: match.p2Name, isW: p2IsW, sc: p2Sc },
        ].map((p, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 4 }}>
            <span style={{
              fontFamily: "'Rajdhani',sans-serif", fontSize: compact ? 11 : 12, fontWeight: 700,
              color: !p.id ? "rgba(255,255,255,0.18)" : done ? (p.isW ? "#fff" : "rgba(255,255,255,0.3)") : "#fff",
              overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1,
              textDecoration: done && !p.isW ? "none" : "none",
            }}>
              {p.isW && <span style={{ color, marginRight: 3 }}>●</span>}
              {p.id ? p.name ?? "TBD" : "TBD"}
            </span>
            {done && p.sc !== null && (
              <span style={{
                fontFamily: "'Orbitron',monospace", fontSize: 12, fontWeight: 900,
                color: p.isW ? color : "rgba(255,255,255,0.25)", flexShrink: 0,
              }}>
                {p.sc}
              </span>
            )}
          </div>
        ))}
      </div>

      {/* Play buttons */}
      {avail && (
        <div style={{ display: "flex", borderTop: `1px solid ${color}22` }}>
          {(["arena1", "arena2"] as ArenaId[]).map((aid) => {
            const busy = busyArenas[aid];
            const isA1 = aid === "arena1";
            const ac = isA1 ? "#ffd700" : "#c084fc";
            return (
              <button
                key={aid}
                onClick={() => !busy && onPlay(aid)}
                disabled={busy}
                style={{
                  flex: 1, padding: "4px 2px",
                  border: "none",
                  borderRight: isA1 ? `1px solid ${color}20` : "none",
                  background: busy ? "rgba(255,255,255,0.02)" : `${ac}18`,
                  color: busy ? "rgba(255,255,255,0.2)" : ac,
                  fontFamily: "'Orbitron',monospace", fontSize: 7, letterSpacing: 0.5,
                  cursor: busy ? "not-allowed" : "pointer",
                  transition: "background 0.15s",
                }}
                onMouseEnter={(e) => { if (!busy) e.currentTarget.style.background = `${ac}30`; }}
                onMouseLeave={(e) => { if (!busy) e.currentTarget.style.background = `${ac}18`; }}
              >
                {busy ? `● ${isA1 ? "A1" : "A2"}` : `⚔ ${isA1 ? "ARENA 1" : "ARENA 2"}`}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── 2-player bracket (1 per group) ─────────────────────────────────────────

function Bracket2P({ bracket, matchHistory, busyArenas, onPlay }: {
  bracket: Tournament["bracket"];
  matchHistory: MatchRecord[];
  busyArenas: { arena1: boolean; arena2: boolean };
  onPlay: (slot: BracketSlot, arenaId: ArenaId) => void;
}) {
  const totalH = CH + 30;
  const gf1x = 0; const gf1y = 0;
  const gf2x = CW + 30; const gf2y = 0;

  const totalW = bracket["GF2"] ? gf2x + CW : CW;

  return (
    <div style={{ position: "relative", width: totalW, height: totalH, margin: "0 auto" }}>
      <svg style={{ position: "absolute", top: 0, left: 0, width: totalW, height: totalH, overflow: "visible" }} />

      <div style={{ position: "absolute", left: gf1x, top: gf1y }}>
        <MatchCard slot="GF1" match={bracket["GF1"]} matchHistory={matchHistory} busyArenas={busyArenas} onPlay={(a) => onPlay("GF1", a)} />
      </div>
      {bracket["GF2"] && (
        <div style={{ position: "absolute", left: gf2x, top: gf2y }}>
          <MatchCard slot="GF2" match={bracket["GF2"]} matchHistory={matchHistory} busyArenas={busyArenas} onPlay={(a) => onPlay("GF2", a)} />
        </div>
      )}
    </div>
  );
}

// ─── 4-player bracket (2 per group) ─────────────────────────────────────────

function Bracket4P({ bracket, matchHistory, busyArenas, onPlay }: {
  bracket: Tournament["bracket"];
  matchHistory: MatchRecord[];
  busyArenas: { arena1: boolean; arena2: boolean };
  onPlay: (slot: BracketSlot, arenaId: ArenaId) => void;
}) {
  const COL0 = 0, COL1 = CW + 65, COL2 = COL1 + CW + 65, COL3 = COL2 + CW + 65;
  const sf1y = 0, sf2y = 210;
  const wbfy = 105; // midpoint of SF1 and SF2
  const lbr1y = 400;
  const lbfy = (wbfy + lbr1y) / 2 + 30; // between WB_F and LB_R1
  const gf1y = (wbfy + lbfy) / 2;
  const gf2y = gf1y + CH + 20;

  const totalW = COL3 + CW;
  const totalH = Math.max(sf2y + CH, lbr1y + CH, gf2y + CH) + 20;

  const showGF2 = !!bracket["GF2"];

  // SVG connector paths
  const lines: { d: string; color: string; dash?: boolean; opacity?: number }[] = [];

  // WB_SF1 winner → WB_F p1
  {
    const [fx, fy] = cout(COL0, sf1y);
    const [tx, ty] = cinP1(COL1, wbfy);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: WB_C });
  }
  // WB_SF2 winner → WB_F p2
  {
    const [fx, fy] = cout(COL0, sf2y);
    const [tx, ty] = cinP2(COL1, wbfy);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: WB_C });
  }
  // WB_SF1 loser → LB_R1 p1 (dashed orange)
  {
    const [fx, fy] = cout(COL0, sf1y);
    const [tx, ty] = cinP1(COL1, lbr1y);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: LB_C, dash: true, opacity: 0.45 });
  }
  // WB_SF2 loser → LB_R1 p2 (dashed orange)
  {
    const [fx, fy] = cout(COL0, sf2y);
    const [tx, ty] = cinP2(COL1, lbr1y);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: LB_C, dash: true, opacity: 0.45 });
  }
  // LB_R1 winner → LB_F p1
  {
    const [fx, fy] = cout(COL1, lbr1y);
    const [tx, ty] = cinP1(COL2, lbfy);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: LB_C });
  }
  // WB_F loser → LB_F p2 (dashed orange)
  {
    const [fx, fy] = cout(COL1, wbfy);
    const [tx, ty] = cinP2(COL2, lbfy);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: LB_C, dash: true, opacity: 0.45 });
  }
  // WB_F winner → GF1 p1
  {
    const [fx, fy] = cout(COL1, wbfy);
    const [tx, ty] = cinP1(COL3, gf1y);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: GF_C });
  }
  // LB_F winner → GF1 p2
  {
    const [fx, fy] = cout(COL2, lbfy);
    const [tx, ty] = cinP2(COL3, gf1y);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: GF_C });
  }
  // GF1 → GF2 (reset)
  if (showGF2) {
    const [fx, fy] = cout(COL3, gf1y);
    const [tx, ty] = cinC(COL3, gf2y);
    lines.push({ d: `M${fx} ${fy} L${fx + 14} ${fy} L${fx + 14} ${ty} L${tx} ${ty}`, color: GF_C });
  }

  return (
    <div style={{ position: "relative", width: totalW, height: totalH }}>
      <svg
        style={{ position: "absolute", inset: 0, width: totalW, height: totalH, overflow: "visible" }}
        viewBox={`0 0 ${totalW} ${totalH}`}
      >
        {lines.map((l, i) => (
          <path
            key={i} d={l.d} fill="none"
            stroke={l.color} strokeWidth={1.5}
            strokeOpacity={l.opacity ?? 0.6}
            strokeDasharray={l.dash ? "5 4" : undefined}
          />
        ))}
      </svg>

      {/* WB Column Labels */}
      <ColumnLabel x={COL0} y={-22} text="WB SEMI-FINAL" color={WB_C} />
      <ColumnLabel x={COL1} y={-22} text="WB FINAL" color={WB_C} />
      <ColumnLabel x={COL2} y={-22} text="LB FINAL" color={LB_C} />
      <ColumnLabel x={COL3} y={-22} text="GRAND FINAL" color={GF_C} />

      {/* LB label */}
      <ColumnLabel x={COL1} y={lbr1y - 22} text="LB RONDE 1" color={LB_C} small />

      {(["WB_SF1", "WB_SF2", "WB_F", "LB_R1", "LB_F", "GF1"] as BracketSlot[]).map((slot) => {
        const pos: Record<string, [number, number]> = {
          WB_SF1: [COL0, sf1y], WB_SF2: [COL0, sf2y],
          WB_F: [COL1, wbfy], LB_R1: [COL1, lbr1y],
          LB_F: [COL2, lbfy], GF1: [COL3, gf1y],
        };
        const [lx, ly] = pos[slot] ?? [0, 0];
        return (
          <div key={slot} style={{ position: "absolute", left: lx, top: ly }}>
            <MatchCard slot={slot} match={bracket[slot]} matchHistory={matchHistory} busyArenas={busyArenas} onPlay={(a) => onPlay(slot, a)} />
          </div>
        );
      })}
      {showGF2 && (
        <div style={{ position: "absolute", left: COL3, top: gf2y }}>
          <MatchCard slot="GF2" match={bracket["GF2"]} matchHistory={matchHistory} busyArenas={busyArenas} onPlay={(a) => onPlay("GF2", a)} />
        </div>
      )}
    </div>
  );
}

// ─── 6-player bracket (3 per group) ─────────────────────────────────────────

function Bracket6P({ bracket, matchHistory, busyArenas, onPlay }: {
  bracket: Tournament["bracket"];
  matchHistory: MatchRecord[];
  busyArenas: { arena1: boolean; arena2: boolean };
  onPlay: (slot: BracketSlot, arenaId: ArenaId) => void;
}) {
  const COL0 = 0, COL1 = CW + 60, COL2 = COL1 + CW + 60, COL3 = COL2 + CW + 60, COL4 = COL3 + CW + 60;
  const pre1y = 0, pre2y = 210;
  const sf1y = 70, sf2y = 140; // WB Semis — positioned between prelims
  const wbfy = 105;
  const lbr1y = 390;
  const lbfy = 240;
  const gf1y = (wbfy + lbfy) / 2;
  const gf2y = gf1y + CH + 20;
  const showGF2 = !!bracket["GF2"];

  const totalW = COL4 + CW;
  const totalH = Math.max(pre2y + CH, lbr1y + CH, gf2y + CH) + 20;

  const lines: { d: string; color: string; dash?: boolean; opacity?: number }[] = [];

  // PRE1 winner → WB_SF1 p2
  {
    const [fx, fy] = cout(COL0, pre1y);
    const [tx, ty] = cinP2(COL1, sf1y);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: PRE_C });
  }
  // PRE2 winner → WB_SF2 p2
  {
    const [fx, fy] = cout(COL0, pre2y);
    const [tx, ty] = cinP2(COL1, sf2y);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: PRE_C });
  }
  // A1 bye to WB_SF1 p1 (shown via card data, no extra line needed)
  // B1 bye to WB_SF2 p1 (shown via card data, no extra line needed)

  // WB_SF1 winner → WB_F p1
  {
    const [fx, fy] = cout(COL1, sf1y);
    const [tx, ty] = cinP1(COL2, wbfy);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: WB_C });
  }
  // WB_SF2 winner → WB_F p2
  {
    const [fx, fy] = cout(COL1, sf2y);
    const [tx, ty] = cinP2(COL2, wbfy);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: WB_C });
  }
  // WB_SF1 loser → LB_R1 p1
  {
    const [fx, fy] = cout(COL1, sf1y);
    const [tx, ty] = cinP1(COL2, lbr1y);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: LB_C, dash: true, opacity: 0.4 });
  }
  // WB_SF2 loser → LB_R1 p2
  {
    const [fx, fy] = cout(COL1, sf2y);
    const [tx, ty] = cinP2(COL2, lbr1y);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: LB_C, dash: true, opacity: 0.4 });
  }
  // LB_R1 winner → LB_F p1
  {
    const [fx, fy] = cout(COL2, lbr1y);
    const [tx, ty] = cinP1(COL3, lbfy);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: LB_C });
  }
  // WB_F loser → LB_F p2
  {
    const [fx, fy] = cout(COL2, wbfy);
    const [tx, ty] = cinP2(COL3, lbfy);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: LB_C, dash: true, opacity: 0.4 });
  }
  // WB_F winner → GF1 p1
  {
    const [fx, fy] = cout(COL2, wbfy);
    const [tx, ty] = cinP1(COL4, gf1y);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: GF_C });
  }
  // LB_F winner → GF1 p2
  {
    const [fx, fy] = cout(COL3, lbfy);
    const [tx, ty] = cinP2(COL4, gf1y);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: GF_C });
  }
  if (showGF2) {
    const [fx, fy] = cout(COL4, gf1y);
    const [tx, ty] = cinC(COL4, gf2y);
    lines.push({ d: `M${fx} ${fy} L${fx + 14} ${fy} L${fx + 14} ${ty} L${tx} ${ty}`, color: GF_C });
  }

  const positions: Partial<Record<BracketSlot, [number, number]>> = {
    PRE1: [COL0, pre1y], PRE2: [COL0, pre2y],
    WB_SF1: [COL1, sf1y], WB_SF2: [COL1, sf2y],
    WB_F: [COL2, wbfy], LB_R1: [COL2, lbr1y],
    LB_F: [COL3, lbfy], GF1: [COL4, gf1y],
  };

  return (
    <div style={{ position: "relative", width: totalW, height: totalH }}>
      <svg
        style={{ position: "absolute", inset: 0, width: totalW, height: totalH, overflow: "visible" }}
        viewBox={`0 0 ${totalW} ${totalH}`}
      >
        {lines.map((l, i) => (
          <path
            key={i} d={l.d} fill="none"
            stroke={l.color} strokeWidth={1.5}
            strokeOpacity={l.opacity ?? 0.6}
            strokeDasharray={l.dash ? "5 4" : undefined}
          />
        ))}
      </svg>

      <ColumnLabel x={COL0} y={-22} text="PRELIMINARY" color={PRE_C} />
      <ColumnLabel x={COL1} y={-22} text="WB SEMI-FINAL" color={WB_C} />
      <ColumnLabel x={COL2} y={-22} text="WB FINAL" color={WB_C} />
      <ColumnLabel x={COL2} y={lbr1y - 22} text="LB RONDE 1" color={LB_C} small />
      <ColumnLabel x={COL3} y={-22} text="LB FINAL" color={LB_C} />
      <ColumnLabel x={COL4} y={-22} text="GRAND FINAL" color={GF_C} />

      {(Object.entries(positions) as [BracketSlot, [number, number]][]).map(([slot, [lx, ly]]) => (
        <div key={slot} style={{ position: "absolute", left: lx, top: ly }}>
          <MatchCard slot={slot} match={bracket[slot]} matchHistory={matchHistory} busyArenas={busyArenas} onPlay={(a) => onPlay(slot, a)} />
        </div>
      ))}
      {showGF2 && (
        <div style={{ position: "absolute", left: COL4, top: gf2y }}>
          <MatchCard slot="GF2" match={bracket["GF2"]} matchHistory={matchHistory} busyArenas={busyArenas} onPlay={(a) => onPlay("GF2", a)} />
        </div>
      )}
    </div>
  );
}

// ─── 8-player bracket (4 per group) ─────────────────────────────────────────

function Bracket8P({ bracket, matchHistory, busyArenas, onPlay }: {
  bracket: Tournament["bracket"];
  matchHistory: MatchRecord[];
  busyArenas: { arena1: boolean; arena2: boolean };
  onPlay: (slot: BracketSlot, arenaId: ArenaId) => void;
}) {
  const GAP = 60;
  const COL0 = 0, COL1 = CW + GAP, COL2 = COL1 + CW + GAP,
        COL3 = COL2 + CW + GAP, COL4 = COL3 + CW + GAP, COL5 = COL4 + CW + GAP;

  // WB upper half — QF1 top, QF2 below, SF1 between them
  const qf1y = 0, qf2y = 160, qf3y = 320, qf4y = 480;
  const sf1y = (qf1y + qf2y) / 2; // = 80
  const sf2y = (qf3y + qf4y) / 2; // = 400
  const wbfy = (sf1y + sf2y) / 2;  // = 240

  // LB lower half
  const lbqf1y = 610, lbqf2y = 740;
  const lbr2_1y = lbqf1y, lbr2_2y = lbqf2y;
  const lbsfy = (lbqf1y + lbqf2y) / 2; // = 675
  const lbfy = lbsfy;

  // GF: midpoint vertically between WB_F and LB_F, in the rightmost column
  const gf1y = Math.round((wbfy + lbfy) / 2);
  const gf2y = gf1y + CH + 18;

  const showGF2 = !!bracket["GF2"];
  const totalW = COL5 + CW;
  const totalH = Math.max(qf4y + CH, lbqf2y + CH, showGF2 ? gf2y + CH : gf1y + CH) + 20;

  const lines: { d: string; color: string; dash?: boolean; opacity?: number }[] = [];

  // ── WB QF → WB SF (solid blue) ──────────────────────────────────────────
  // Top half: QF1+QF2 → SF1
  { const [fx, fy] = cout(COL0, qf1y); const [tx, ty] = cinP1(COL1, sf1y);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: WB_C }); }
  { const [fx, fy] = cout(COL0, qf2y); const [tx, ty] = cinP2(COL1, sf1y);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: WB_C }); }
  // Bottom half: QF3+QF4 → SF2
  { const [fx, fy] = cout(COL0, qf3y); const [tx, ty] = cinP1(COL1, sf2y);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: WB_C }); }
  { const [fx, fy] = cout(COL0, qf4y); const [tx, ty] = cinP2(COL1, sf2y);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: WB_C }); }

  // ── WB QF losers → LB QF (dashed orange) ───────────────────────────────
  { const [fx, fy] = cout(COL0, qf1y); const [tx, ty] = cinP1(COL1, lbqf1y);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: LB_C, dash: true, opacity: 0.35 }); }
  { const [fx, fy] = cout(COL0, qf2y); const [tx, ty] = cinP2(COL1, lbqf1y);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: LB_C, dash: true, opacity: 0.35 }); }
  { const [fx, fy] = cout(COL0, qf3y); const [tx, ty] = cinP1(COL1, lbqf2y);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: LB_C, dash: true, opacity: 0.35 }); }
  { const [fx, fy] = cout(COL0, qf4y); const [tx, ty] = cinP2(COL1, lbqf2y);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: LB_C, dash: true, opacity: 0.35 }); }

  // ── WB SF → WB F (solid blue) ───────────────────────────────────────────
  { const [fx, fy] = cout(COL1, sf1y); const [tx, ty] = cinP1(COL2, wbfy);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: WB_C }); }
  { const [fx, fy] = cout(COL1, sf2y); const [tx, ty] = cinP2(COL2, wbfy);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: WB_C }); }

  // ── WB SF losers → LB R2 (cross-seeded, dashed orange) ─────────────────
  // SF1 loser → LB_R2_2 p2 (cross-seeded with bottom LB QF winner)
  { const [fx, fy] = cout(COL1, sf1y); const [tx, ty] = cinP2(COL2, lbr2_2y);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: LB_C, dash: true, opacity: 0.4 }); }
  // SF2 loser → LB_R2_1 p2 (cross-seeded with top LB QF winner)
  { const [fx, fy] = cout(COL1, sf2y); const [tx, ty] = cinP2(COL2, lbr2_1y);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: LB_C, dash: true, opacity: 0.4 }); }

  // ── LB QF → LB R2 (solid orange) ───────────────────────────────────────
  { const [fx, fy] = cout(COL1, lbqf1y); const [tx, ty] = cinP1(COL2, lbr2_1y);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: LB_C }); }
  { const [fx, fy] = cout(COL1, lbqf2y); const [tx, ty] = cinP1(COL2, lbr2_2y);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: LB_C }); }

  // ── LB R2 → LB SF (solid orange) ───────────────────────────────────────
  { const [fx, fy] = cout(COL2, lbr2_1y); const [tx, ty] = cinP1(COL3, lbsfy);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: LB_C }); }
  { const [fx, fy] = cout(COL2, lbr2_2y); const [tx, ty] = cinP2(COL3, lbsfy);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: LB_C }); }

  // ── LB SF → LB F (solid orange) ─────────────────────────────────────────
  { const [fx, fy] = cout(COL3, lbsfy); const [tx, ty] = cinP1(COL4, lbfy);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: LB_C }); }

  // ── WB F loser → LB F p2 (dashed orange) ───────────────────────────────
  { const [fx, fy] = cout(COL2, wbfy); const [tx, ty] = cinP2(COL4, lbfy);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: LB_C, dash: true, opacity: 0.4 }); }

  // ── WB F & LB F winners → GF1 (solid gold) ─────────────────────────────
  { const [fx, fy] = cout(COL2, wbfy); const [tx, ty] = cinP1(COL5, gf1y);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: GF_C }); }
  { const [fx, fy] = cout(COL4, lbfy); const [tx, ty] = cinP2(COL5, gf1y);
    lines.push({ d: elbowPath(fx, fy, tx, ty), color: GF_C }); }

  // ── GF1 → GF2 reset ─────────────────────────────────────────────────────
  if (showGF2) {
    const [fx, fy] = cout(COL5, gf1y);
    const [tx, ty] = cinC(COL5, gf2y);
    lines.push({ d: `M${fx} ${fy} L${fx + 14} ${fy} L${fx + 14} ${ty} L${tx} ${ty}`, color: GF_C });
  }

  const positions: Partial<Record<BracketSlot, [number, number]>> = {
    WB_QF1: [COL0, qf1y], WB_QF2: [COL0, qf2y],
    WB_QF3: [COL0, qf3y], WB_QF4: [COL0, qf4y],
    WB_SF1: [COL1, sf1y], WB_SF2: [COL1, sf2y],
    LB_QF1: [COL1, lbqf1y], LB_QF2: [COL1, lbqf2y],
    WB_F:   [COL2, wbfy],
    LB_R2_1: [COL2, lbr2_1y], LB_R2_2: [COL2, lbr2_2y],
    LB_SF:  [COL3, lbsfy],
    LB_F:   [COL4, lbfy],
    GF1:    [COL5, gf1y],
  };

  return (
    <div style={{ position: "relative", width: totalW, height: totalH }}>
      <svg
        style={{ position: "absolute", inset: 0, width: totalW, height: totalH, overflow: "visible" }}
        viewBox={`0 0 ${totalW} ${totalH}`}
      >
        {lines.map((l, i) => (
          <path
            key={i} d={l.d} fill="none"
            stroke={l.color} strokeWidth={1.5}
            strokeOpacity={l.opacity ?? 0.6}
            strokeDasharray={l.dash ? "5 4" : undefined}
          />
        ))}
      </svg>

      <ColumnLabel x={COL0} y={-22} text="WB QUARTER" color={WB_C} />
      <ColumnLabel x={COL1} y={-22} text="WB SEMI" color={WB_C} />
      <ColumnLabel x={COL2} y={-22} text="WB FINAL" color={WB_C} />
      <ColumnLabel x={COL3} y={-22} text="LB SEMI" color={LB_C} />
      <ColumnLabel x={COL4} y={-22} text="LB FINAL" color={LB_C} />
      <ColumnLabel x={COL5} y={-22} text="GRAND FINAL" color={GF_C} />
      <ColumnLabel x={COL1} y={lbqf1y - 22} text="LB QUARTER" color={LB_C} small />
      <ColumnLabel x={COL2} y={lbr2_1y - 22} text="LB RONDE 2" color={LB_C} small />

      {(Object.entries(positions) as [BracketSlot, [number, number]][]).map(([slot, [lx, ly]]) => (
        <div key={slot} style={{ position: "absolute", left: lx, top: ly }}>
          <MatchCard slot={slot} match={bracket[slot]} matchHistory={matchHistory} busyArenas={busyArenas} onPlay={(a) => onPlay(slot, a)} compact />
        </div>
      ))}
      {showGF2 && (
        <div style={{ position: "absolute", left: COL5, top: gf2y }}>
          <MatchCard slot="GF2" match={bracket["GF2"]} matchHistory={matchHistory} busyArenas={busyArenas} onPlay={(a) => onPlay("GF2", a)} compact />
        </div>
      )}
    </div>
  );
}

// ─── Column label helper ─────────────────────────────────────────────────────

function ColumnLabel({ x, y, text, color, small }: { x: number; y: number; text: string; color: string; small?: boolean }) {
  return (
    <div style={{
      position: "absolute", left: x, top: y,
      width: CW, textAlign: "center",
      fontFamily: "'Orbitron',monospace",
      fontSize: small ? 7 : 8, letterSpacing: 1.5,
      color: `${color}99`, fontWeight: 700,
    }}>
      {text}
    </div>
  );
}

// ─── Legend ──────────────────────────────────────────────────────────────────

function Legend({ fpg }: { fpg: number }) {
  const items = [
    { color: WB_C, label: "Winners Bracket" },
    { color: LB_C, label: "Losers Bracket" },
    { color: GF_C, label: "Grand Final" },
    ...(fpg >= 3 ? [{ color: PRE_C, label: "Preliminary" }] : []),
  ];
  return (
    <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 12 }}>
      {items.map((it) => (
        <div key={it.label} style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <div style={{ width: 18, height: 2, background: it.color, opacity: 0.7, borderRadius: 1 }} />
          <span style={{ fontFamily: "'Orbitron',monospace", fontSize: 8, color: "rgba(255,255,255,0.35)", letterSpacing: 1 }}>
            {it.label}
          </span>
        </div>
      ))}
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <div style={{
          width: 18, height: 0, borderBottom: "2px dashed rgba(255,165,0,0.5)",
        }} />
        <span style={{ fontFamily: "'Orbitron',monospace", fontSize: 8, color: "rgba(255,255,255,0.35)", letterSpacing: 1 }}>
          Turun ke LB
        </span>
      </div>
    </div>
  );
}

// ─── Main export ─────────────────────────────────────────────────────────────

export default function BracketDiagram({ tournament, matchHistory, busyArenas, onPlay }: Props) {
  const fpg = tournament.finalistsPerGroup ?? 2;
  const bracket = tournament.bracket ?? {};

  // Detect bracket type from existing slots (for backward compatibility)
  const hasQF = !!(bracket["WB_QF1"]);
  const hasPRE = !!(bracket["PRE1"] || bracket["PRE2"]);
  const actualFpg = hasQF ? 4 : hasPRE ? 3 : fpg;

  const subtitleMap: Record<number, string> = {
    1: "Final langsung · A1 vs B1",
    2: "4 pemain · Double Elimination",
    3: "6 pemain · Preliminary + Double Elimination",
    4: "8 pemain · Quarter-final + Double Elimination",
  };

  const [zoom, setZoom] = useState(1);
  const bracketRef = useRef<HTMLDivElement>(null);
  const [naturalSize, setNaturalSize] = useState({ w: 0, h: 0 });

  // Measure natural (unscaled) bracket size after render
  useEffect(() => {
    const b = bracketRef.current;
    if (!b) return;
    // CSS transform does not affect scrollWidth/scrollHeight — always natural size
    setNaturalSize({ w: b.scrollWidth, h: b.scrollHeight });
  }, [actualFpg, Object.keys(bracket).length]);

  const clampZoom = (z: number) => Math.min(2, Math.max(0.3, +z.toFixed(2)));
  const zoomIn  = () => setZoom(z => clampZoom(z + 0.15));
  const zoomOut = () => setZoom(z => clampZoom(z - 0.15));
  const zoomReset = () => setZoom(1);

  // Compute the space the scaled bracket occupies (so the scrollbar sizes correctly)
  const PAD_TOP = 28; const PAD_BOT = 16;
  const scaledW = naturalSize.w > 0 ? naturalSize.w * zoom : undefined;
  const scaledH = naturalSize.h > 0 ? (naturalSize.h + PAD_TOP + PAD_BOT) * zoom : undefined;

  return (
    <div>
      {/* Sub-header */}
      <div style={{
        marginBottom: 12,
        fontSize: 10, color: "rgba(255,255,255,0.3)",
        fontFamily: "'Orbitron',monospace", letterSpacing: 1,
      }}>
        {subtitleMap[actualFpg] ?? "Double Elimination"}
      </div>

      {/* Toolbar: legend + zoom controls */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10, flexWrap: "wrap", gap: 8 }}>
        <Legend fpg={actualFpg} />

        {/* Zoom controls */}
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
          <button
            onClick={zoomOut}
            style={{
              width: 28, height: 28, borderRadius: 8,
              border: "1px solid rgba(255,255,255,0.15)",
              background: "rgba(255,255,255,0.05)",
              color: "rgba(255,255,255,0.7)",
              fontSize: 16, cursor: "pointer", lineHeight: 1,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}
          >−</button>
          <div
            onClick={zoomReset}
            style={{
              minWidth: 44, textAlign: "center",
              fontFamily: "'Orbitron',monospace", fontSize: 9, letterSpacing: 1,
              color: zoom === 1 ? "rgba(255,255,255,0.35)" : "#ffd700",
              cursor: "pointer", userSelect: "none",
            }}
          >
            {Math.round(zoom * 100)}%
          </div>
          <button
            onClick={zoomIn}
            style={{
              width: 28, height: 28, borderRadius: 8,
              border: "1px solid rgba(255,255,255,0.15)",
              background: "rgba(255,255,255,0.05)",
              color: "rgba(255,255,255,0.7)",
              fontSize: 16, cursor: "pointer", lineHeight: 1,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}
          >+</button>
        </div>
      </div>

      {/* Scroll + zoom canvas */}
      <div style={{
        overflowX: "auto", overflowY: "hidden",
        borderRadius: 10,
        border: "1px solid rgba(255,255,255,0.06)",
        background: "rgba(0,0,0,0.15)",
        cursor: "grab",
      }}>
        {/* Size placeholder — tells scrollbar about zoom-scaled dimensions */}
        <div style={{
          width: scaledW, height: scaledH,
          minWidth: "100%", minHeight: 80,
          position: "relative",
          boxSizing: "content-box",
        }}>
          <div
            ref={bracketRef}
            style={{
              position: "absolute",
              top: PAD_TOP, left: 0,
              paddingBottom: PAD_BOT,
              transformOrigin: "top left",
              transform: `scale(${zoom})`,
              display: "inline-block",
            }}
          >
            {actualFpg <= 1 && (
              <Bracket2P bracket={bracket} matchHistory={matchHistory} busyArenas={busyArenas} onPlay={onPlay} />
            )}
            {actualFpg === 2 && (
              <Bracket4P bracket={bracket} matchHistory={matchHistory} busyArenas={busyArenas} onPlay={onPlay} />
            )}
            {actualFpg === 3 && (
              <Bracket6P bracket={bracket} matchHistory={matchHistory} busyArenas={busyArenas} onPlay={onPlay} />
            )}
            {actualFpg >= 4 && (
              <Bracket8P bracket={bracket} matchHistory={matchHistory} busyArenas={busyArenas} onPlay={onPlay} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
