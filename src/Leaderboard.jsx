import React, { useState, useEffect } from "react";
import logo from "./assets/plugin-logo.svg";
import { getLeaderboard24h } from "./storage";

function shortAddr(a) {
  return a ? `${a.slice(0, 6)}…${a.slice(-4)}` : "—";
}

function rankMedal(rank) {
  if (rank === 1) return "🥇";
  if (rank === 2) return "🥈";
  if (rank === 3) return "🥉";
  return null;
}

function podiumHeight(rank) {
  if (rank === 1) return 88;
  if (rank === 2) return 68;
  return 52;
}

export default function Leaderboard({ account, onBack }) {
  const [entries, setEntries] = useState([]);

  useEffect(() => {
    setEntries(getLeaderboard24h());
    const id = setInterval(() => setEntries(getLeaderboard24h()), 10000);
    return () => clearInterval(id);
  }, []);

  const myRank = entries.findIndex((e) => e.address.toLowerCase() === account?.toLowerCase()) + 1;
  const top3 = entries.slice(0, 3);
  const rest = entries.slice(3);
  const podiumOrder = top3.length >= 3 ? [top3[1], top3[0], top3[2]] : top3;

  return (
    <div className="wd-wrap">
      <div className="wd-inner">
        <div className="wd-brand-row">
          <div className="wd-brand">
            <img src={logo} alt="Plugin" className="wd-logo" />{" "}
            <span className="wd-brand-sub">Leaderboard</span>
          </div>
          <button className="wd-btn wd-btn-blue wd-btn-sm" onClick={onBack}>
            ← Home
          </button>
        </div>

        <div className="wd-lb-hero">
          <div className="wd-lb-hero-icon">🏆</div>
          <h1 className="wd-lb-hero-title">Top Hunters</h1>
          <p className="wd-lb-hero-sub">Last 24 hours · ranked by points · live updates</p>
          <div className="wd-lb-stats">
            <div className="wd-lb-stat">
              <span className="wd-lb-stat-val">{entries.length}</span>
              <span className="wd-lb-stat-lbl">Players</span>
            </div>
            {myRank > 0 && (
              <div className="wd-lb-stat wd-lb-stat-you">
                <span className="wd-lb-stat-val">#{myRank}</span>
                <span className="wd-lb-stat-lbl">Your rank</span>
              </div>
            )}
            {myRank > 0 && (
              <div className="wd-lb-stat">
                <span className="wd-lb-stat-val">{entries[myRank - 1].points}</span>
                <span className="wd-lb-stat-lbl">Your pts</span>
              </div>
            )}
          </div>
        </div>

        {entries.length === 0 ? (
          <div className="wd-card wd-lb-empty">
            <div className="wd-lb-empty-icon">🎯</div>
            <h2 className="wd-lb-empty-title">No scores yet</h2>
            <p className="wd-lb-empty-sub">Be the first to finish a round and claim the crown!</p>
            <button className="wd-btn wd-btn-go" onClick={onBack}>
              Play Now
            </button>
          </div>
        ) : (
          <>
            {top3.length > 0 && (
              <div className="wd-card wd-lb-podium-card">
                <div className="wd-lb-podium">
                  {podiumOrder.map((e, i) => {
                    const rank = top3.indexOf(e) + 1;
                    const isMe = e.address.toLowerCase() === account?.toLowerCase();
                    return (
                      <div key={e.address + e.timestamp} className={`wd-lb-podium-slot rank-${rank}`}>
                        <div className="wd-lb-podium-medal">{rankMedal(rank)}</div>
                        <div className={`wd-lb-podium-addr ${isMe ? "is-me" : ""}`}>{shortAddr(e.address)}</div>
                        <div className="wd-lb-podium-pts">{e.points} pts</div>
                        <div
                          className="wd-lb-podium-bar"
                          style={{ height: podiumHeight(rank) }}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="wd-card wd-lb-table-card">
              <div className="wd-lb-table-head">
                <span>Rank</span>
                <span>Player</span>
                <span>Points</span>
              </div>
              <ol className="wd-lb-list">
                {(rest.length > 0 ? rest : top3.length <= 3 && top3.length > 0 ? [] : entries).map((e, i) => {
                  const rank = rest.length > 0 ? i + 4 : i + 1;
                  const isMe = e.address.toLowerCase() === account?.toLowerCase();
                  return (
                    <li key={`${e.address}-${e.timestamp}`} className={`wd-lb-row ${isMe ? "wd-lb-me" : ""}`}>
                      <span className="wd-lb-rank">{rankMedal(rank) || `#${rank}`}</span>
                      <span className="wd-lb-addr">{shortAddr(e.address)}{isMe && <span className="wd-lb-you-tag">You</span>}</span>
                      <span className="wd-lb-pts">{e.points}</span>
                    </li>
                  );
                })}
              </ol>
              {top3.length > 0 && rest.length === 0 && top3.length <= 3 && (
                <p className="wd-lb-table-note">All players shown on the podium above.</p>
              )}
            </div>
          </>
        )}

        <div className="wd-footer">
          <img src={logo} alt="Plugin" className="wd-logo-sm" /> Powered by Plugin Automation
        </div>
      </div>
    </div>
  );
}
