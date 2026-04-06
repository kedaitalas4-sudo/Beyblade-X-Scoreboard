import { useState } from "react";
import { addPlayer } from "@/lib/firebaseHelpers";

interface Props {
  onClose: () => void;
}

export default function AddPlayerModal({ onClose }: Props) {
  const [name, setName] = useState("");
  const [beyblades, setBeyblades] = useState<[string, string, string]>(["", "", ""]);
  const [loading, setLoading] = useState(false);

  function setBey(index: number, value: string) {
    const next: [string, string, string] = [...beyblades] as [string, string, string];
    next[index] = value;
    setBeyblades(next);
  }

  async function handleAdd() {
    const trimmed = name.trim();
    if (!trimmed) return;
    setLoading(true);
    await addPlayer(trimmed, beyblades);
    setLoading(false);
    onClose();
  }

  const inputBase: React.CSSProperties = {
    width: "100%",
    padding: "10px 14px",
    borderRadius: 10,
    border: "1px solid rgba(255,255,255,0.15)",
    background: "rgba(255,255,255,0.04)",
    color: "#fff",
    fontFamily: "'Rajdhani', sans-serif",
    fontSize: 14,
    fontWeight: 600,
    outline: "none",
    letterSpacing: 1,
  };

  const beyColors = ["#00aaff", "#ff2a2a", "#ffd700"];
  const beyLabels = ["Beyblade 1", "Beyblade 2", "Beyblade 3"];

  return (
    <div
      className="modal-wrap open"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="modal" style={{ maxWidth: 460 }}>
        <div className="modal-content">
          <div className="modal-team" style={{ color: "#ffd700", marginBottom: 6 }}>
            TAMBAH PEMAIN
          </div>

          {/* Info grup otomatis */}
          <div style={{
            marginBottom: 20,
            padding: "8px 14px",
            borderRadius: 8,
            background: "rgba(255,255,255,0.03)",
            border: "1px solid rgba(255,255,255,0.07)",
            fontSize: 11,
            color: "rgba(255,255,255,0.4)",
            fontFamily: "'Orbitron',monospace",
            letterSpacing: 1,
            textAlign: "center",
          }}>
            Grup akan diacak otomatis saat turnamen dimulai
          </div>

          {/* Player name */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 10, letterSpacing: 3, color: "rgba(255,255,255,0.4)", fontFamily: "'Orbitron',monospace", marginBottom: 8 }}>
              NAMA PEMAIN
            </div>
            <input
              type="text"
              placeholder="Nama pemain..."
              maxLength={20}
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
              style={{
                ...inputBase,
                border: "1px solid rgba(255,215,0,0.35)",
                background: "rgba(255,215,0,0.05)",
                fontFamily: "'Orbitron', monospace",
                fontSize: 14,
                textAlign: "center",
                letterSpacing: 2,
              }}
            />
          </div>

          {/* Beyblade slots */}
          <div style={{ marginBottom: 24 }}>
            <div style={{ fontSize: 10, letterSpacing: 3, color: "rgba(255,255,255,0.4)", fontFamily: "'Orbitron',monospace", marginBottom: 12 }}>
              DAFTAR BEYBLADE (OPSIONAL)
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {([0, 1, 2] as const).map((i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{
                    width: 28, height: 28, borderRadius: "50%",
                    border: `1px solid ${beyColors[i]}66`,
                    background: `${beyColors[i]}11`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    flexShrink: 0,
                    fontFamily: "'Orbitron',monospace",
                    fontSize: 11, fontWeight: 700,
                    color: beyColors[i],
                  }}>
                    {i + 1}
                  </div>
                  <input
                    type="text"
                    placeholder={beyLabels[i]}
                    maxLength={30}
                    value={beyblades[i]}
                    onChange={(e) => setBey(i, e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && i === 2 && handleAdd()}
                    style={{
                      ...inputBase,
                      border: `1px solid ${beyblades[i] ? beyColors[i] + "55" : "rgba(255,255,255,0.1)"}`,
                      color: beyblades[i] ? beyColors[i] : "rgba(255,255,255,0.5)",
                    }}
                  />
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
            <button className="btn-secondary" onClick={onClose} style={{ minWidth: 90 }}>
              Batal
            </button>
            <button
              className="btn-win"
              onClick={handleAdd}
              disabled={loading || !name.trim()}
              style={{ padding: "12px 28px", fontSize: 13 }}
            >
              {loading ? "..." : "TAMBAH"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
