import type { ActionLog } from "@/lib/types";

interface Props {
  arenaLabel: string;
  accentColor: string;
  log: ActionLog[];
  blueName: string;
  redName: string;
}

export default function BattleLog({ arenaLabel, accentColor, log, blueName, redName }: Props) {
  if (log.length === 0) {
    return (
      <div className="panel" style={{ borderColor: `${accentColor}22` }}>
        <div className="panel-title" style={{ color: accentColor }}>
          BATTLE LOG · {arenaLabel}
        </div>
        <div className="empty-text">Belum ada aksi di {arenaLabel}.</div>
      </div>
    );
  }

  return (
    <div className="panel" style={{ borderColor: `${accentColor}22` }}>
      <div className="panel-title" style={{ color: accentColor }}>
        BATTLE LOG · {arenaLabel}
      </div>
      <div className="history-list">
        {[...log].reverse().map((item, i) => {
          const colorClass = item.team === "blue" ? "blue-text" : "red-text";
          const sign = item.delta > 0 ? "+" : "";
          return (
            <div key={item.id} className="history-item">
              <div className="history-head">
                <span>Aksi #{log.length - i}</span>
                <span>{item.time}</span>
              </div>
              <div className="history-body">
                <span className={colorClass}>
                  {item.teamName} {item.reason} ({sign}{item.delta})
                </span>
                <span>
                  <span className="blue-text">{blueName} {item.blueAfter}</span>
                  {" — "}
                  <span className="red-text">{item.redAfter} {redName}</span>
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
