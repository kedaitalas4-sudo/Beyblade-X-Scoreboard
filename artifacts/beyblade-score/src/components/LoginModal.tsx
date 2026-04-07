import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { getAdminConfig } from "@/lib/auth";
import type { AdminConfig } from "@/lib/auth";

interface Props {
  onClose: () => void;
}

export default function LoginModal({ onClose }: Props) {
  const { login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showCreds, setShowCreds] = useState(false);
  const [creds, setCreds] = useState<AdminConfig | null>(null);
  const [credsLoading, setCredsLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const ok = await login(username.trim(), password);
    setLoading(false);
    if (ok) {
      onClose();
    } else {
      setError("Username atau password salah.");
    }
  }

  async function handleShowCreds() {
    if (showCreds) { setShowCreds(false); return; }
    setCredsLoading(true);
    const data = await getAdminConfig();
    setCreds(data);
    setCredsLoading(false);
    setShowCreds(true);
  }

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "10px 14px",
    background: "rgba(255,255,255,0.06)",
    border: "1px solid rgba(255,255,255,0.15)",
    borderRadius: 10,
    color: "#fff",
    fontFamily: "'Rajdhani', sans-serif",
    fontSize: 14,
    fontWeight: 600,
    outline: "none",
    boxSizing: "border-box",
  };

  return (
    <div
      className="modal-wrap open"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="modal" style={{ maxWidth: 380 }}>
        <div className="modal-bg" style={{ background: "radial-gradient(ellipse at 50% 0%, rgba(0,170,255,0.2) 0%, transparent 70%)" }} />
        <div className="modal-content" style={{ gap: 16 }}>
          <div style={{
            fontFamily: "'Orbitron', monospace",
            fontSize: 11,
            letterSpacing: 3,
            color: "#00aaff",
            textTransform: "uppercase",
          }}>
            🔐 Login Admin
          </div>
          <div style={{
            fontFamily: "'Orbitron', monospace",
            fontSize: 18,
            fontWeight: 700,
            color: "#fff",
            letterSpacing: 1,
          }}>
            MASUK KE PANEL
          </div>

          <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: 10, width: "100%" }}>
            <input
              style={inputStyle}
              placeholder="Username (Admin 1 / Admin 2)"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="off"
              required
            />
            <input
              style={inputStyle}
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {error && (
              <div style={{
                color: "#ff4444",
                fontSize: 12,
                fontFamily: "'Rajdhani', sans-serif",
                textAlign: "center",
                letterSpacing: 0.5,
              }}>
                {error}
              </div>
            )}
            <button
              type="submit"
              disabled={loading}
              style={{
                padding: "12px 0",
                background: "linear-gradient(90deg, #00aaff99, #00aaff, #00aaff99)",
                border: "1px solid rgba(0,170,255,0.5)",
                borderRadius: 10,
                color: "#0a0a0f",
                fontFamily: "'Orbitron', monospace",
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: 2,
                cursor: loading ? "not-allowed" : "pointer",
                boxShadow: "0 0 20px rgba(0,170,255,0.3)",
              }}
            >
              {loading ? "MASUK..." : "▶ MASUK"}
            </button>
          </form>

          {/* Reveal credentials */}
          <div style={{ width: "100%", borderTop: "1px solid rgba(255,255,255,0.07)", paddingTop: 12 }}>
            <button
              onClick={handleShowCreds}
              style={{
                width: "100%",
                padding: "8px 0",
                background: "transparent",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 8,
                color: "rgba(255,255,255,0.4)",
                fontFamily: "'Orbitron', monospace",
                fontSize: 9,
                letterSpacing: 2,
                cursor: "pointer",
              }}
            >
              🔑 {showCreds ? "SEMBUNYIKAN KREDENSIAL" : "LIHAT KREDENSIAL ADMIN"}
            </button>
            {showCreds && (
              <div style={{
                marginTop: 10,
                background: "rgba(0,0,0,0.4)",
                border: "1px solid rgba(255,215,0,0.2)",
                borderRadius: 10,
                padding: "10px 14px",
                fontFamily: "'Rajdhani', sans-serif",
                fontSize: 12,
                letterSpacing: 0.5,
              }}>
                {credsLoading ? (
                  <div style={{ color: "rgba(255,255,255,0.4)", textAlign: "center" }}>Memuat...</div>
                ) : creds ? (
                  [creds.admin1, creds.admin2].map((a, i) => (
                    <div key={i} style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "5px 0",
                      borderBottom: i === 0 ? "1px solid rgba(255,255,255,0.06)" : "none",
                    }}>
                      <span style={{ color: "rgba(255,255,255,0.6)", fontWeight: 600 }}>{a.username}</span>
                      <span style={{
                        fontFamily: "'Orbitron', monospace",
                        fontSize: 11,
                        color: "#ffd700",
                        letterSpacing: 1,
                        background: "rgba(255,215,0,0.08)",
                        padding: "2px 8px",
                        borderRadius: 6,
                        border: "1px solid rgba(255,215,0,0.2)",
                      }}>
                        {a.password}
                      </span>
                    </div>
                  ))
                ) : (
                  <div style={{ color: "#ff4444", textAlign: "center", fontSize: 11 }}>Gagal memuat kredensial.</div>
                )}
              </div>
            )}
          </div>

          <button
            onClick={onClose}
            style={{
              background: "transparent",
              border: "none",
              color: "rgba(255,255,255,0.3)",
              fontFamily: "'Orbitron', monospace",
              fontSize: 9,
              letterSpacing: 2,
              cursor: "pointer",
            }}
          >
            TUTUP
          </button>
        </div>
      </div>
    </div>
  );
}
