import { useEffect, useRef } from "react";
import type { ArenaId, CurrentMatch } from "@/lib/types";

interface Props {
  match: CurrentMatch;
  hasChampion?: boolean;
  onClose: () => void;
  onShowChampions?: () => void;
}

const arenaLabel: Record<ArenaId, string> = { arena1: "ARENA 1", arena2: "ARENA 2" };
const arenaAccent: Record<ArenaId, string> = { arena1: "#ffd700", arena2: "#c084fc" };

export default function WinnerModal({ match, hasChampion, onClose, onShowChampions }: Props) {
  const { blueScore, redScore, blueName, redName, arenaId } = match;
  const boxRef = useRef<HTMLDivElement>(null);

  const isBlueWin = blueScore > redScore;
  const isRedWin = redScore > blueScore;
  const isDraw = blueScore === redScore;

  const winnerName = isBlueWin ? blueName : isRedWin ? redName : null;
  const winnerColor = isBlueWin ? "#00aaff" : isRedWin ? "#ff2a2a" : "#ffd700";
  const bgGrad = isBlueWin
    ? "radial-gradient(ellipse at 50% 0%, rgba(0,100,200,0.35) 0%, transparent 70%)"
    : isRedWin
    ? "radial-gradient(ellipse at 50% 0%, rgba(200,0,0,0.35) 0%, transparent 70%)"
    : "radial-gradient(ellipse at 50% 0%, rgba(180,140,0,0.2) 0%, transparent 70%)";

  const confettiColors = isBlueWin
    ? ["#00aaff", "#0066cc", "#66d9ff"]
    : isRedWin
    ? ["#ff2a2a", "#cc0000", "#ff8888"]
    : ["#ffd700", "#ffb300", "#fff0aa"];

  useEffect(() => {
    if (!boxRef.current) return;
    const box = boxRef.current;
    for (let i = 0; i < 40; i++) {
      const c = document.createElement("div");
      const color = confettiColors[Math.floor(Math.random() * confettiColors.length)];
      c.style.cssText = `
        left:${Math.random() * 100}%;top:0;
        background:${color};
        animation-duration:${0.8 + Math.random() * 0.8}s;
        animation-delay:${Math.random() * 0.4}s;
        width:${4 + Math.random() * 8}px;height:${4 + Math.random() * 8}px;
        border-radius:${Math.random() > 0.5 ? "50%" : "2px"};
        position:absolute;animation-name:confettiFall;
        animation-fill-mode:forwards;animation-timing-function:linear;
        pointer-events:none;z-index:2;
      `;
      box.appendChild(c);
      setTimeout(() => c.remove(), 1500);
    }
  }, []);

  return (
    <div className="modal-wrap open" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" ref={boxRef} style={{ overflow: "hidden" }}>
        <div className="modal-bg" style={{ background: bgGrad }}></div>
        <div className="modal-content">
          {/* Arena badge */}
          <div style={{
            display: "inline-block",
            marginBottom: 8,
            padding: "3px 14px",
            borderRadius: 100,
            border: `1px solid ${arenaAccent[arenaId]}55`,
            background: `${arenaAccent[arenaId]}11`,
            fontFamily: "'Orbitron',monospace",
            fontSize: 9, letterSpacing: 3,
            color: arenaAccent[arenaId],
          }}>
            {arenaLabel[arenaId]}
          </div>

          <div className="modal-team" style={{ color: winnerColor }}>
            {isDraw ? "⚖ HASIL" : "🏆 PEMENANG"}
          </div>
          <div className="modal-title" style={{ color: winnerColor, textShadow: `0 0 40px ${winnerColor}aa` }}>
            {isDraw ? "SERI!" : `${winnerName!.toUpperCase()}!`}
          </div>
          <div className="modal-sub">BEYBLADE X · LAMPUNG</div>
          <div className="modal-scores">
            <div className="modal-score-item">
              <div className="modal-score-label">{blueName}</div>
              <div className="modal-score-val blue">{blueScore}</div>
            </div>
            <div className="modal-score-item" style={{ display: "flex", alignItems: "center", paddingTop: 18, opacity: 0.4, fontSize: 20 }}>VS</div>
            <div className="modal-score-item">
              <div className="modal-score-label">{redName}</div>
              <div className="modal-score-val red">{redScore}</div>
            </div>
          </div>
          {hasChampion ? (
            <button
              className="btn-modal-back"
              onClick={() => { onClose(); onShowChampions?.(); }}
              style={{
                borderColor: "#ffd700",
                background: "linear-gradient(90deg, #ffd700bb, #ffd700, #ffd700bb)",
                color: "#0a0a0f",
                boxShadow: "0 0 24px rgba(255,215,0,0.5)",
                fontWeight: 700,
                letterSpacing: 2,
              }}
            >
              🏆 LIHAT PARA JUARA
            </button>
          ) : (
            <button className="btn-modal-back" onClick={onClose}>
              ← Pilih Pertandingan Berikutnya
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
