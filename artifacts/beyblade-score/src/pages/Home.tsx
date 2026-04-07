import { useState, useEffect, useRef } from "react";
import {
  subscribeToPlayers, subscribeToMatchHistory, subscribeToArena, subscribeToTournament,
  subscribeToHallOfFame,
  updateArenaScore, clearArenaMatch, saveMatchRecord, clearAllMatchHistory, completeBracketMatch,
  generateNextSwissRound,
} from "@/lib/firebaseHelpers";
import type { ArenaId, BracketSlot, GroupId, Player, MatchRecord, CurrentMatch, ActionLog, Tournament, HallOfFameEntry } from "@/lib/types";
import { SWISS_TOTAL_ROUNDS } from "@/lib/types";
import AddPlayerModal from "@/components/AddPlayerModal";
import SelectMatchModal from "@/components/SelectMatchModal";
import WinnerModal from "@/components/WinnerModal";
import PendingMatchesModal from "@/components/PendingMatchesModal";
import ArenaPanel from "@/components/ArenaPanel";
import PlayerList from "@/components/PlayerList";
import PlayerMatchHistory from "@/components/PlayerMatchHistory";
import BattleLog from "@/components/BattleLog";
import TournamentControl from "@/components/TournamentControl";
import MatchSchedule from "@/components/MatchSchedule";
import HallOfFame from "@/components/HallOfFame";
import ChampionsModal, { buildChampionEntries } from "@/components/ChampionsModal";

const MIN = -10, MAX = 10;

interface PrefillInfo {
  bracketSlot?: BracketSlot;
  p1Id: string; p1Name: string;
  p2Id: string; p2Name: string;
}

export default function Home() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [matchHistory, setMatchHistory] = useState<MatchRecord[]>([]);
  const [arena1, setArena1] = useState<CurrentMatch | null>(null);
  const [arena2, setArena2] = useState<CurrentMatch | null>(null);
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [hallOfFame, setHallOfFame] = useState<HallOfFameEntry[]>([]);
  const [activeTab, setActiveTab] = useState<"tournament" | "halloffame">("tournament");

  const [showAddPlayer, setShowAddPlayer] = useState(false);
  const [selectArena, setSelectArena] = useState<ArenaId | null>(null);
  const [winnerArena, setWinnerArena] = useState<CurrentMatch | null>(null);
  const [pendingBracket, setPendingBracket] = useState<PrefillInfo | null>(null);
  const [showPendingMatches, setShowPendingMatches] = useState(false);
  const [suggestedArena, setSuggestedArena] = useState<ArenaId>("arena1");
  const [showChampions, setShowChampions] = useState(false);

  const [bumpBlue1, setBumpBlue1] = useState(false);
  const [bumpRed1, setBumpRed1] = useState(false);
  const [bumpBlue2, setBumpBlue2] = useState(false);
  const [bumpRed2, setBumpRed2] = useState(false);

  useEffect(() => {
    const u1 = subscribeToPlayers(setPlayers);
    const u2 = subscribeToMatchHistory(setMatchHistory);
    const u3 = subscribeToArena("arena1", setArena1);
    const u4 = subscribeToArena("arena2", setArena2);
    const u5 = subscribeToTournament(setTournament);
    const u6 = subscribeToHallOfFame(setHallOfFame);
    return () => { u1(); u2(); u3(); u4(); u5(); u6(); };
  }, []);

  // Track which round we've already triggered auto-advance for (prevents double-calls)
  const autoAdvancedRef = useRef<number>(0);

  // Auto-advance to next Swiss round when current round is fully complete
  useEffect(() => {
    if (!tournament || tournament.status !== "running" || tournament.stage !== "group") return;

    const round = tournament.currentRound;
    const roundsGenerated = tournament.roundsGenerated ?? 1;

    // Don't advance past the last round, and skip if next round already generated
    if (round >= (tournament.totalRounds ?? SWISS_TOTAL_ROUNDS)) return;
    if (roundsGenerated > round) return;

    // Guard: only trigger once per round
    if (autoAdvancedRef.current >= round) return;

    // Check all pairings in current round are done for both groups
    const allDone = (["A", "B"] as GroupId[]).every((gid) => {
      const pairings = tournament.swissRounds?.[`${gid}_${round}`] ?? [];
      if (pairings.length === 0) return false; // no pairings yet = not ready
      return pairings.every((p) => {
        if (!p.p2Id) return true; // bye counts as done
        return matchHistory.some(
          (m) =>
            m.groupId === gid &&
            ((m.bluePlayerId === p.p1Id && m.redPlayerId === p.p2Id) ||
              (m.bluePlayerId === p.p2Id && m.redPlayerId === p.p1Id))
        );
      });
    });

    if (!allDone) return;

    // Mark this round as being advanced (prevent re-entry)
    autoAdvancedRef.current = round;
    generateNextSwissRound(players, matchHistory, tournament);
  }, [matchHistory, tournament, players]);

  // Reset auto-advance guard when tournament resets/restarts
  useEffect(() => {
    if (!tournament || tournament.status !== "running" || tournament.stage !== "group") {
      autoAdvancedRef.current = 0;
    }
  }, [tournament?.status, tournament?.stage, tournament?.startedAt]);

  const tournamentRunning = tournament?.status === "running";
  const hasChampion = !!(tournament?.champion);
  const tournamentActive = tournament?.status === "running" || tournament?.status === "finished";

  function bumpAnim(arenaId: ArenaId, team: "blue" | "red") {
    if (arenaId === "arena1") {
      if (team === "blue") { setBumpBlue1(true); setTimeout(() => setBumpBlue1(false), 180); }
      else { setBumpRed1(true); setTimeout(() => setBumpRed1(false), 180); }
    } else {
      if (team === "blue") { setBumpBlue2(true); setTimeout(() => setBumpBlue2(false), 180); }
      else { setBumpRed2(true); setTimeout(() => setBumpRed2(false), 180); }
    }
  }

  function getMatch(arenaId: ArenaId) {
    return arenaId === "arena1" ? arena1 : arena2;
  }

  async function handleChange(arenaId: ArenaId, team: "blue" | "red", delta: number, reason: string) {
    const match = getMatch(arenaId);
    if (!match) return;
    const cur = team === "blue" ? match.blueScore : match.redScore;
    const next = cur + delta;
    if (next < MIN || next > MAX) return;
    const newBlue = team === "blue" ? next : match.blueScore;
    const newRed = team === "red" ? next : match.redScore;
    const action: ActionLog = {
      id: Date.now().toString(), team,
      teamName: team === "blue" ? match.blueName : match.redName,
      reason, delta, blueAfter: newBlue, redAfter: newRed,
      time: new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
    };
    await updateArenaScore(arenaId, newBlue, newRed, [...(match.actionLog || []), action]);
    bumpAnim(arenaId, team);
  }

  async function handleUndo(arenaId: ArenaId) {
    const match = getMatch(arenaId);
    if (!match) return;
    const log = match.actionLog || [];
    if (!log.length) return;
    const newLog = log.slice(0, -1);
    const lastGood = newLog[newLog.length - 1];
    await updateArenaScore(arenaId, lastGood?.blueAfter ?? 0, lastGood?.redAfter ?? 0, newLog);
  }

  async function handleResetScores(arenaId: ArenaId) {
    const match = getMatch(arenaId);
    if (!match) return;
    await updateArenaScore(arenaId, 0, 0, match.actionLog || []);
  }

  async function handleDetermineWinner(arenaId: ArenaId) {
    const match = getMatch(arenaId);
    if (!match) return;
    const snap = { ...match };
    const isBlueWin = snap.blueScore > snap.redScore;
    const isDraw = snap.blueScore === snap.redScore;
    const winnerId = isDraw ? null : isBlueWin ? snap.bluePlayerId : snap.redPlayerId;
    const winnerName = isDraw ? null : isBlueWin ? snap.blueName : snap.redName;
    const loserId = isDraw ? null : isBlueWin ? snap.redPlayerId : snap.bluePlayerId;
    const loserName = isDraw ? null : isBlueWin ? snap.redName : snap.blueName;

    await saveMatchRecord({
      arenaId,
      groupId: snap.groupId,
      stage: snap.stage,
      bracketSlot: snap.bracketSlot,
      swissRound: snap.swissRound,
      matchNumber: snap.matchNumber,
      bluePlayerId: snap.bluePlayerId, blueName: snap.blueName, blueScore: snap.blueScore,
      redPlayerId: snap.redPlayerId, redName: snap.redName, redScore: snap.redScore,
      winnerId, winnerName, isDraw,
      finishedAt: Date.now(),
      actionLog: snap.actionLog ?? [],
    });

    // Advance bracket if this is a finals match with a clear winner
    if (snap.bracketSlot && !isDraw && winnerId && winnerName) {
      if (snap.bracketSlot === "GF1") {
        // For 1-finalist-per-group (direct final): always end tournament, no GF2
        const fpg = tournament?.finalistsPerGroup ?? 2;
        const isWBFinalistWin = fpg === 1 ? true : tournament?.bracket?.GF1?.p1Id === winnerId;
        await completeBracketMatch(snap.bracketSlot, winnerId, winnerName, loserId, loserName, isWBFinalistWin, tournament?.bracket);
      } else {
        await completeBracketMatch(snap.bracketSlot, winnerId, winnerName, loserId, loserName, undefined, tournament?.bracket);
      }
    }

    await clearArenaMatch(arenaId);
    setWinnerArena(snap);
  }

  function handleWinnerClose() {
    const a = winnerArena?.arenaId ?? "arena1";
    setWinnerArena(null);
    setPendingBracket(null);
    // If a champion is decided, don't open next-match UI
    if (tournament?.champion) return;
    // Show pending matches popup if tournament is running
    if (tournament?.status === "running") {
      setSuggestedArena(a);
      setShowPendingMatches(true);
    } else {
      setSelectArena(a);
    }
  }

  // Called from MatchSchedule bracket slots
  function handlePlayBracketMatch(slot: BracketSlot, arenaId: ArenaId) {
    const match = tournament?.bracket?.[slot];
    if (!match || !match.p1Id || !match.p2Id) return;
    setPendingBracket({
      bracketSlot: slot,
      p1Id: match.p1Id!, p1Name: match.p1Name!,
      p2Id: match.p2Id!, p2Name: match.p2Name!,
    });
    setSelectArena(arenaId);
  }

  // Called from MatchSchedule Swiss pairing rows
  function handlePlaySwissMatch(pairing: { p1Id: string; p1Name: string; p2Id: string | null; p2Name: string | null }, _groupId: string, arenaId: ArenaId) {
    if (!pairing.p2Id || !pairing.p2Name) return;
    setPendingBracket({
      p1Id: pairing.p1Id, p1Name: pairing.p1Name,
      p2Id: pairing.p2Id, p2Name: pairing.p2Name,
    });
    setSelectArena(arenaId);
  }

  const activeLog1 = arena1?.actionLog ?? [];
  const activeLog2 = arena2?.actionLog ?? [];

  return (
    <div className="app">
      <header>
        <div className="sub-title">⚡ Tournament Edition ⚡</div>
        <div className="main-title">BEYBLADE X</div>
        <div style={{ fontFamily: "'Orbitron',monospace", fontSize: "clamp(13px,3.5vw,22px)", fontWeight: 700, letterSpacing: 3, color: "rgba(255,255,255,0.7)", marginTop: 2 }}>
          SCORE BATTLE
        </div>
        <div className="region-badge">Lampung · Indonesia</div>
        <div style={{
          fontFamily: "'Orbitron',monospace",
          fontSize: "clamp(8px,1.8vw,11px)",
          letterSpacing: "clamp(2px,0.5vw,4px)",
          color: "rgba(255,255,255,0.25)",
          marginTop: 10,
          textTransform: "uppercase",
        }}>
          BEYBLADE X · LAMPUNG TOURNAMENT · LET IT RIP!
        </div>

        {/* Tab navigation */}
        <div style={{ display: "flex", gap: 4, marginTop: 20 }}>
          {([
            { key: "tournament", label: "⚔ TURNAMEN" },
            { key: "halloffame", label: "🏆 HALL OF FAME", badge: hallOfFame.length > 0 ? hallOfFame.length : null },
          ] as { key: "tournament" | "halloffame"; label: string; badge?: number | null }[]).map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              style={{
                padding: "8px 20px",
                fontFamily: "'Orbitron',monospace",
                fontSize: 10, letterSpacing: 2, fontWeight: 700,
                background: activeTab === tab.key
                  ? tab.key === "halloffame" ? "rgba(255,215,0,0.15)" : "rgba(255,255,255,0.08)"
                  : "transparent",
                border: `1px solid ${activeTab === tab.key
                  ? tab.key === "halloffame" ? "rgba(255,215,0,0.5)" : "rgba(255,255,255,0.2)"
                  : "rgba(255,255,255,0.07)"}`,
                color: activeTab === tab.key
                  ? tab.key === "halloffame" ? "#ffd700" : "#fff"
                  : "rgba(255,255,255,0.3)",
                borderRadius: 8,
                cursor: "pointer",
                display: "flex", alignItems: "center", gap: 6,
                transition: "all 0.15s",
              }}
            >
              {tab.label}
              {tab.badge != null && (
                <span style={{
                  fontSize: 9, background: "rgba(255,215,0,0.2)",
                  border: "1px solid rgba(255,215,0,0.4)",
                  color: "#ffd700", borderRadius: 4, padding: "0 5px",
                }}>
                  {tab.badge}
                </span>
              )}
            </button>
          ))}
        </div>
      </header>

      {activeTab === "halloffame" ? (
        <div style={{ padding: "0 0 40px" }}>
          <HallOfFame entries={hallOfFame} />
        </div>
      ) : (<>

      <TournamentControl tournament={tournament} players={players} matchHistory={matchHistory} />

      {/* Dual Arena */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, maxWidth: 1200, width: "100%", margin: "0 auto" }}>
        <ArenaPanel
          arenaId="arena1" match={arena1} bumpBlue={bumpBlue1} bumpRed={bumpRed1}
          tournamentRunning={tournamentRunning} players={players}
          hasChampion={hasChampion} onShowChampions={() => setShowChampions(true)}
          onChange={(team, delta, reason) => handleChange("arena1", team, delta, reason)}
          onUndo={() => handleUndo("arena1")} onResetScores={() => handleResetScores("arena1")}
          onDetermineWinner={() => handleDetermineWinner("arena1")}
          onSelectMatch={() => { setSuggestedArena("arena1"); setShowPendingMatches(true); }}
          onCancel={() => clearArenaMatch("arena1")}
        />
        <ArenaPanel
          arenaId="arena2" match={arena2} bumpBlue={bumpBlue2} bumpRed={bumpRed2}
          tournamentRunning={tournamentRunning} players={players}
          hasChampion={hasChampion} onShowChampions={() => setShowChampions(true)}
          onChange={(team, delta, reason) => handleChange("arena2", team, delta, reason)}
          onUndo={() => handleUndo("arena2")} onResetScores={() => handleResetScores("arena2")}
          onDetermineWinner={() => handleDetermineWinner("arena2")}
          onSelectMatch={() => { setSuggestedArena("arena2"); setShowPendingMatches(true); }}
          onCancel={() => clearArenaMatch("arena2")}
        />
      </div>

      {/* Panels */}
      <div className="panel-grid">
        <PlayerList
          players={players} matchHistory={matchHistory}
          tournament={tournament}
          onAddPlayer={() => setShowAddPlayer(true)}
          tournamentRunning={tournamentRunning}
        />

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <BattleLog arenaLabel="ARENA 1" accentColor="#ffd700" log={activeLog1} blueName={arena1?.blueName ?? "Biru"} redName={arena1?.redName ?? "Merah"} />
          <BattleLog arenaLabel="ARENA 2" accentColor="#c084fc" log={activeLog2} blueName={arena2?.blueName ?? "Biru"} redName={arena2?.redName ?? "Merah"} />
        </div>

        <PlayerMatchHistory players={players} matchHistory={matchHistory} />

        {tournamentActive && tournament && (
          <MatchSchedule
            tournament={tournament}
            matchHistory={matchHistory}
            busyArenas={{ arena1: !!arena1, arena2: !!arena2 }}
            onPlayBracketMatch={handlePlayBracketMatch}
            onPlaySwissMatch={handlePlaySwissMatch}
          />
        )}
      </div>

      <div style={{ textAlign: "center", marginTop: 8 }}>
        <button className="btn-secondary" onClick={() => clearAllMatchHistory()}
          style={{ fontSize: 10, padding: "7px 18px", opacity: 0.4 }}>
          ✦ Clear Semua Riwayat
        </button>
      </div>

      <footer style={{
        textAlign: "center",
        padding: "16px 0 20px",
        fontFamily: "'Orbitron',monospace",
        fontSize: 10,
        letterSpacing: 3,
        color: "rgba(255,255,255,0.2)",
        textTransform: "uppercase",
      }}>
        Design by UnseenX
      </footer>

      </>)}

      {showAddPlayer && !tournamentRunning && (
        <AddPlayerModal onClose={() => setShowAddPlayer(false)} />
      )}
      {selectArena && (
        <SelectMatchModal
          arenaId={selectArena}
          players={players}
          matchHistory={matchHistory}
          otherArenaMatch={selectArena === "arena1" ? arena2 : arena1}
          tournament={tournament}
          prefill={pendingBracket}
          onClose={() => { setSelectArena(null); setPendingBracket(null); }}
        />
      )}
      {winnerArena && (
        <WinnerModal
          match={winnerArena}
          hasChampion={hasChampion}
          onClose={handleWinnerClose}
          onShowChampions={() => setShowChampions(true)}
        />
      )}
      {showPendingMatches && tournament && (
        <PendingMatchesModal
          tournament={tournament}
          matchHistory={matchHistory}
          arena1={arena1}
          arena2={arena2}
          suggestedArenaId={suggestedArena}
          onClose={() => setShowPendingMatches(false)}
        />
      )}
      {showChampions && tournament && (
        <ChampionsModal
          {...buildChampionEntries(tournament, players)}
          onClose={() => setShowChampions(false)}
        />
      )}
    </div>
  );
}
