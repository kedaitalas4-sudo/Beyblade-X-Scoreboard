import type { ArenaId, CurrentMatch } from "@/lib/types";

const MIN = -10, MAX = 10;

interface Props {
  arenaId: ArenaId;
  match: CurrentMatch | null;
  bumpBlue: boolean;
  bumpRed: boolean;
  tournamentRunning?: boolean;
  onChange: (team: "blue" | "red", delta: number, reason: string) => void;
  onUndo: () => void;
  onResetScores: () => void;
  onDetermineWinner: () => void;
  onSelectMatch: () => void;
  onCancel?: () => void;
}

const arenaLabel: Record<ArenaId, string> = {
  arena1: "ARENA 1",
  arena2: "ARENA 2",
};

const arenaAccent: Record<ArenaId, string> = {
  arena1: "#ffd700",
  arena2: "#c084fc",
};

export default function ArenaPanel({
  arenaId, match, bumpBlue, bumpRed, tournamentRunning = false,
  onChange, onUndo, onResetScores, onDetermineWinner, onSelectMatch, onCancel,
}: Props) {
  const noMatch = !match;
  const canSelect = tournamentRunning;
  const blueScore = match?.blueScore ?? 0;
  const redScore = match?.redScore ?? 0;
  const accent = arenaAccent[arenaId];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, flex: 1, minWidth: 0 }}>
      {/* Arena label */}
      <div style={{
        fontFamily: "'Orbitron',monospace",
        fontSize: 11, letterSpacing: 4,
        color: accent,
        textAlign: "center",
        padding: "6px 0",
        borderBottom: `1px solid ${accent}33`,
      }}>
        ⚡ {arenaLabel[arenaId]}
      </div>

      {/* Score area */}
      <div className="arena" style={{ opacity: noMatch ? 0.45 : 1, margin: 0 }}>
        {/* Blue Side */}
        <div className="side side-blue">
          <div className="team-input blue" style={{ fontSize: "clamp(11px,2.5vw,15px)", padding: "8px 10px", textAlign: "center" }}>
            {match?.blueName ?? "—"}
          </div>
          <div className={`score-num blue${bumpBlue ? " bump" : ""}`} style={{ fontSize: "clamp(44px,10vw,72px)" }}>
            {blueScore}
          </div>
          <div className="btn-row">
            <button className="btn-score btn-minus-blue" style={{ width: 40, height: 40, fontSize: 22 }} disabled={noMatch || blueScore <= MIN} onClick={() => onChange("blue", -1, "Minus 1")}>−</button>
            <button className="btn-score btn-plus-blue" style={{ width: 40, height: 40, fontSize: 22 }} disabled={noMatch || blueScore >= MAX} onClick={() => onChange("blue", 1, "Plus 1")}>+</button>
          </div>
          <div className="btn-row" style={{ gap: 4 }}>
            <button className="btn-finish btn-finish-blue" style={{ minWidth: 0, fontSize: 10, height: 36, padding: "0 7px" }} disabled={noMatch} onClick={() => onChange("blue", 1, "Spin Finish")}>Spin</button>
            <button className="btn-finish btn-finish-blue" style={{ minWidth: 0, fontSize: 10, height: 36, padding: "0 7px" }} disabled={noMatch} onClick={() => onChange("blue", 2, "Over Finish")}>Over</button>
            <button className="btn-finish btn-finish-blue" style={{ minWidth: 0, fontSize: 10, height: 36, padding: "0 7px" }} disabled={noMatch} onClick={() => onChange("blue", 2, "Burst Finish")}>Burst</button>
            <button className="btn-finish btn-finish-blue" style={{ minWidth: 0, fontSize: 10, height: 36, padding: "0 7px" }} disabled={noMatch} onClick={() => onChange("blue", 3, "Xtreme Finish")}>Xtreme</button>
          </div>
          <div className="range-info">-10 sampai 10</div>
        </div>

        <div className="divider"></div>

        {/* Red Side */}
        <div className="side side-red">
          <div className="team-input red" style={{ fontSize: "clamp(11px,2.5vw,15px)", padding: "8px 10px", textAlign: "center" }}>
            {match?.redName ?? "—"}
          </div>
          <div className={`score-num red${bumpRed ? " bump" : ""}`} style={{ fontSize: "clamp(44px,10vw,72px)" }}>
            {redScore}
          </div>
          <div className="btn-row">
            <button className="btn-score btn-minus-red" style={{ width: 40, height: 40, fontSize: 22 }} disabled={noMatch || redScore <= MIN} onClick={() => onChange("red", -1, "Minus 1")}>−</button>
            <button className="btn-score btn-plus-red" style={{ width: 40, height: 40, fontSize: 22 }} disabled={noMatch || redScore >= MAX} onClick={() => onChange("red", 1, "Plus 1")}>+</button>
          </div>
          <div className="btn-row" style={{ gap: 4 }}>
            <button className="btn-finish btn-finish-red" style={{ minWidth: 0, fontSize: 10, height: 36, padding: "0 7px" }} disabled={noMatch} onClick={() => onChange("red", 1, "Spin Finish")}>Spin</button>
            <button className="btn-finish btn-finish-red" style={{ minWidth: 0, fontSize: 10, height: 36, padding: "0 7px" }} disabled={noMatch} onClick={() => onChange("red", 2, "Over Finish")}>Over</button>
            <button className="btn-finish btn-finish-red" style={{ minWidth: 0, fontSize: 10, height: 36, padding: "0 7px" }} disabled={noMatch} onClick={() => onChange("red", 2, "Burst Finish")}>Burst</button>
            <button className="btn-finish btn-finish-red" style={{ minWidth: 0, fontSize: 10, height: 36, padding: "0 7px" }} disabled={noMatch} onClick={() => onChange("red", 3, "Xtreme Finish")}>Xtreme</button>
          </div>
          <div className="range-info">-10 sampai 10</div>
        </div>
      </div>

      {/* Match info banner */}
      {match && (
        <div style={{
          padding: "6px 12px",
          background: "rgba(255,255,255,0.03)",
          border: "1px solid rgba(255,255,255,0.07)",
          borderRadius: 8,
          color: "rgba(255,255,255,0.4)",
          fontFamily: "'Orbitron',monospace",
          fontSize: 10,
          letterSpacing: 1,
          textAlign: "center",
        }}>
          MATCH #{match.matchNumber} · {match.blueName} vs {match.redName}
        </div>
      )}

      {/* Controls */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8, alignItems: "center" }}>
        {noMatch ? (
          <button
            className="btn-win"
            onClick={onSelectMatch}
            disabled={!canSelect}
            title={!canSelect ? "Turnamen belum dimulai" : undefined}
            style={{
              padding: "11px 24px", fontSize: 12, letterSpacing: 2,
              borderColor: canSelect ? accent : "rgba(255,255,255,0.15)",
              boxShadow: canSelect ? `0 0 20px ${accent}44` : "none",
              animation: "none",
              background: canSelect
                ? `linear-gradient(90deg, ${accent}bb, ${accent}, ${accent}bb)`
                : "rgba(255,255,255,0.05)",
              color: canSelect ? "#0a0a0f" : "rgba(255,255,255,0.25)",
              cursor: canSelect ? "pointer" : "not-allowed",
              opacity: canSelect ? 1 : 0.5,
            }}
          >
            ⚔ {canSelect ? "PILIH PERTANDINGAN" : "TURNAMEN BELUM MULAI"}
          </button>
        ) : (
          <div style={{ display: "flex", gap: 8, alignItems: "center", justifyContent: "center", flexWrap: "wrap" }}>
            <button
              className="btn-win"
              onClick={onDetermineWinner}
              style={{ padding: "11px 24px", fontSize: 12, letterSpacing: 2 }}
            >
              ⚔ TENTUKAN PEMENANG
            </button>
            {onCancel && (
              <button
                onClick={onCancel}
                style={{
                  padding: "10px 16px",
                  fontFamily: "'Orbitron',monospace", fontSize: 10, letterSpacing: 1,
                  background: "rgba(255,42,42,0.08)",
                  border: "1px solid rgba(255,42,42,0.35)",
                  color: "#ff6b6b",
                  borderRadius: 10, cursor: "pointer",
                }}
                title="Batalkan pertandingan ini (skor tidak disimpan)"
              >
                ✕ BATALKAN
              </button>
            )}
          </div>
        )}

        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "center" }}>
          <button className="btn-secondary" style={{ fontSize: 10, padding: "7px 12px" }} disabled={noMatch} onClick={onUndo}>↶ Undo</button>
          <button className="btn-secondary" style={{ fontSize: 10, padding: "7px 12px" }} disabled={noMatch} onClick={onResetScores}>↺ Reset</button>
          <button
            className="btn-secondary"
            disabled={!canSelect || !noMatch}
            onClick={onSelectMatch}
            title={!canSelect ? "Turnamen belum dimulai" : !noMatch ? "Selesaikan pertandingan dulu" : undefined}
            style={{ fontSize: 10, padding: "7px 12px", opacity: (canSelect && noMatch) ? 1 : 0.35, cursor: (canSelect && noMatch) ? "pointer" : "not-allowed" }}
          >⚡ Ganti</button>
        </div>
      </div>
    </div>
  );
}
