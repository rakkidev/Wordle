import React from "react";
import logo from "./assets/plugin-logo.svg";
import { todayIndex, getLeaderboard24h } from "./storage";

const MAX_POINTS = 18;

function shortAddr(a) {
  return a ? `${a.slice(0, 6)}…${a.slice(-4)}` : "—";
}

function getGameStatus(account, dayIdx) {
  try {
    const raw = localStorage.getItem(`wordhunt:${dayIdx}:${account?.toLowerCase()}`);
    if (!raw) return null;
    const s = JSON.parse(raw);
    const done = s.wordProgress?.filter((w) => w.status !== "playing").length ?? 0;
    return { roundState: s.roundState, wordsDone: done };
  } catch {
    return null;
  }
}

export default function HomePage({ account, onPlay, onLeaderboard, todayPoints }) {
  const dayIdx = todayIndex();
  const gameStatus = getGameStatus(account, dayIdx);
  const lbCount = getLeaderboard24h().length;
  const finished = gameStatus?.roundState === "done";
  const inProgress = gameStatus && !finished && gameStatus.wordsDone > 0;

  return (
    <div className="wd-wrap wd-page-home">
      <div className="wd-inner">
        <div className="wd-brand-row">
          <div className="wd-brand">
            <img src={logo} alt="Plugin" className="wd-logo" />{" "}
            <span className="wd-brand-sub">Word Hunt</span>
          </div>
          <span className="wd-pill wd-pill-ok">{shortAddr(account)}</span>
        </div>

        <div className="wd-home-banner">
          <div className="wd-home-banner-glow" />
          <p className="wd-home-greeting">Welcome back, hunter 👋</p>
          <h1 className="wd-home-banner-title">Today&apos;s Challenge</h1>
          <p className="wd-home-banner-sub">Round #{dayIdx} · 3 words · up to {MAX_POINTS} points</p>

          <div className="wd-home-banner-stats">
            <div className="wd-home-mini-stat">
              <span className="wd-home-mini-val">{todayPoints ?? "—"}</span>
              <span className="wd-home-mini-lbl">Your score</span>
            </div>
            <div className="wd-home-mini-stat">
              <span className="wd-home-mini-val">{lbCount}</span>
              <span className="wd-home-mini-lbl">On leaderboard</span>
            </div>
            <div className="wd-home-mini-stat">
              <span className="wd-home-mini-val">{MAX_POINTS}</span>
              <span className="wd-home-mini-lbl">Max pts</span>
            </div>
          </div>

          {finished && (
            <div className="wd-home-status-pill done">✓ Round complete — claim your reward</div>
          )}
          {inProgress && (
            <div className="wd-home-status-pill progress">
              Word {gameStatus.wordsDone + 1} of 3 in progress
            </div>
          )}
          {!finished && !inProgress && (
            <div className="wd-home-status-pill fresh">Fresh round — ready to play</div>
          )}
        </div>

        <div className="wd-home-actions">
          <button className="wd-home-action primary" onClick={onPlay}>
            <div className="wd-home-action-icon">🎯</div>
            <div className="wd-home-action-body">
              <span className="wd-home-action-label">
                {finished ? "View Results" : inProgress ? "Continue Playing" : "Start Playing"}
              </span>
              <span className="wd-home-action-desc">6 tries per word · tips included</span>
            </div>
            <span className="wd-home-action-arrow">→</span>
          </button>

          <button className="wd-home-action" onClick={onLeaderboard}>
            <div className="wd-home-action-icon">🏆</div>
            <div className="wd-home-action-body">
              <span className="wd-home-action-label">Leaderboard</span>
              <span className="wd-home-action-desc">Top hunters in the last 24 hours</span>
            </div>
            <span className="wd-home-action-arrow">→</span>
          </button>
        </div>

        <div className="wd-home-rules">
          <h3 className="wd-home-rules-title">How it works</h3>
          <div className="wd-home-rules-grid">
            <div className="wd-home-rule">
              <span className="wd-home-rule-num">1</span>
              <span>Solve 3 blockchain-themed words</span>
            </div>
            <div className="wd-home-rule">
              <span className="wd-home-rule-num">2</span>
              <span>Fewer tries = more points (up to 6 each)</span>
            </div>
            <div className="wd-home-rule">
              <span className="wd-home-rule-num">3</span>
              <span>Claim tokens on-chain via Plugin Automation</span>
            </div>
          </div>
        </div>

        <div className="wd-footer">
          <img src={logo} alt="Plugin" className="wd-logo-sm" /> Powered by Plugin Automation
        </div>
      </div>
    </div>
  );
}
