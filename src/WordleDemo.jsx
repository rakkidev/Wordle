import React, { useState, useEffect, useRef, useCallback } from "react";
import { wordsForDay } from "./wordleWords";
import { todayIndex, addLeaderboardEntry } from "./storage";
import logo from "./assets/plugin-logo.svg";
import "./WordleDemo.css";

const MAX_ATTEMPTS = 6;
const WORDS_PER_ROUND = 3;

function shortAddr(a) {
  return a ? `${a.slice(0, 6)}…${a.slice(-4)}` : "—";
}

function pointsFor(attempts) {
  if (!attempts || attempts < 1) return 0;
  return MAX_ATTEMPTS + 1 - attempts;
}

function storageKey(dayIdx, address) {
  return `wordhunt:${dayIdx}:${address?.toLowerCase() ?? "anon"}`;
}

function loadSavedState(dayIdx, address) {
  try {
    const raw = localStorage.getItem(storageKey(dayIdx, address));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveState(dayIdx, address, state) {
  try {
    localStorage.setItem(storageKey(dayIdx, address), JSON.stringify(state));
  } catch {
    // storage unavailable
  }
}

function scoreGuess(guess, answer) {
  const result = new Array(guess.length).fill("absent");
  const answerLetters = answer.split("");
  const used = new Array(answer.length).fill(false);

  for (let i = 0; i < guess.length; i++) {
    if (guess[i] === answerLetters[i]) {
      result[i] = "correct";
      used[i] = true;
    }
  }
  for (let i = 0; i < guess.length; i++) {
    if (result[i] === "correct") continue;
    const idx = answerLetters.findIndex((ch, j) => ch === guess[i] && !used[j]);
    if (idx !== -1) {
      result[i] = "present";
      used[idx] = true;
    }
  }
  return result;
}

export default function WordleDemo({
  account,
  contract,
  connectWallet,
  onGoHome,
  onRoundComplete
}) {
  const dayIdx = todayIndex();
  const dailyWords = wordsForDay(dayIdx, WORDS_PER_ROUND);
  const saved = loadSavedState(dayIdx, account);

  const [wordProgress, setWordProgress] = useState(
    saved?.wordProgress ??
      dailyWords.map(() => ({ guesses: [], status: "playing", attempts: 0 }))
  );
  const [activeWordIdx, setActiveWordIdx] = useState(saved?.activeWordIdx ?? 0);
  const [current, setCurrent] = useState("");
  const [shake, setShake] = useState(false);

  const [roundState, setRoundState] = useState(saved?.roundState ?? "playing");
  const [claimState, setClaimState] = useState(saved?.claimState ?? "idle");
  const [roundId, setRoundId] = useState(saved?.roundId ?? null);

  const pollRef = useRef(null);
  const leaderboardRecorded = useRef(saved?.roundState === "done");

  const totalPoints = wordProgress.reduce((sum, w) => sum + pointsFor(w.attempts), 0);
  const activeWord = dailyWords[activeWordIdx];

  useEffect(() => {
    saveState(dayIdx, account, { wordProgress, activeWordIdx, roundState, claimState, roundId });
  }, [wordProgress, activeWordIdx, roundState, claimState, roundId, dayIdx, account]);

  useEffect(() => {
    const allDone = wordProgress.every((w) => w.status !== "playing");
    if (allDone && roundState === "playing") {
      setRoundState("done");
    }
  }, [wordProgress, roundState]);

  useEffect(() => {
    if (roundState === "done" && !leaderboardRecorded.current && account) {
      leaderboardRecorded.current = true;
      addLeaderboardEntry({ address: account, points: totalPoints, dayIdx });
      onRoundComplete?.(totalPoints);
    }
  }, [roundState, totalPoints, account, dayIdx, onRoundComplete]);

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  const startPolling = useCallback((id, c) => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      try {
        const r = await c.rounds(id);
        if (r.rewarded) {
          setClaimState("rewarded");
          clearInterval(pollRef.current);
        }
      } catch {
        // transient, keep polling
      }
    }, 8000);
  }, []);

  useEffect(() => {
    if (!contract || !account) return;
    (async () => {
      try {
        const filter = contract.filters.RoundSubmitted(null, account);
        const logs = await contract.queryFilter(filter, -50000);
        const todays = logs.filter((l) => Number(l.args.wordDay) === dayIdx);
        if (todays.length > 0) {
          const latest = todays[todays.length - 1];
          const id = latest.args.roundId.toString();
          const r = await contract.rounds(id);
          setRoundId(id);
          if (r.rewarded) {
            setClaimState("rewarded");
          } else if (Number(r.points) === 0) {
            setClaimState("ineligible");
          } else {
            setClaimState("waiting");
            startPolling(id, contract);
          }
        }
      } catch {
        // best-effort sync only
      }
    })();
  }, [contract, account, dayIdx, startPolling]);

  useEffect(() => {
    if (contract && roundId && (claimState === "waiting" || claimState === "submitting")) {
      setClaimState("waiting");
      startPolling(roundId, contract);
    }
  }, [contract, roundId, claimState, startPolling]);

  const submitGuess = () => {
    const wp = wordProgress[activeWordIdx];
    if (wp.status !== "playing") return;

    const g = current.toUpperCase();
    if (g.length !== activeWord.word.length) {
      setShake(true);
      setTimeout(() => setShake(false), 400);
      return;
    }

    const scores = scoreGuess(g, activeWord.word);
    const nextGuesses = [...wp.guesses, { letters: g.split(""), scores }];
    setCurrent("");

    let nextStatus = "playing";
    let attempts = 0;
    if (g === activeWord.word) {
      nextStatus = "won";
      attempts = nextGuesses.length;
    } else if (nextGuesses.length >= MAX_ATTEMPTS) {
      nextStatus = "lost";
      attempts = 0;
    }

    const updated = [...wordProgress];
    updated[activeWordIdx] = { guesses: nextGuesses, status: nextStatus, attempts };
    setWordProgress(updated);

    if (nextStatus !== "playing") {
      const isLastWord = activeWordIdx === WORDS_PER_ROUND - 1;
      if (isLastWord) {
        setRoundState("done");
      } else {
        setTimeout(() => setActiveWordIdx((i) => i + 1), 900);
      }
    }
  };

  const claimReward = async () => {
    let c = contract;
    if (!c) {
      c = await connectWallet();
      if (!c) return;
    }
    setClaimState("submitting");
    try {
      const attemptsArr = wordProgress.map((w) => w.attempts);
      const tx = await c.submitRound(attemptsArr);
      const receipt = await tx.wait();

      let id;
      const evt = receipt.logs
        ?.map((l) => {
          try {
            return c.interface.parseLog(l);
          } catch {
            return null;
          }
        })
        .find((e) => e && e.name === "RoundSubmitted");

      if (evt) {
        id = evt.args.roundId.toString();
      } else {
        const next = await c.nextRoundId();
        id = (next - 1n).toString();
      }
      setRoundId(id);

      if (totalPoints === 0) {
        setClaimState("ineligible");
      } else {
        setClaimState("waiting");
        startPolling(id, c);
      }
    } catch (e) {
      alert("Submit failed: " + (e.message || e));
      setClaimState("idle");
    }
  };

  const rows = activeWord ? [...wordProgress[activeWordIdx].guesses] : [];
  while (activeWord && rows.length < MAX_ATTEMPTS) rows.push(null);

  return (
    <div className={`wd-wrap ${roundState === "playing" ? "wd-page-play" : ""}`}>
      <div className="wd-inner">
        <div className="wd-brand-row">
          <div className="wd-brand">
            <img src={logo} alt="Plugin" className="wd-logo" /> <span className="wd-brand-sub">Word Hunt</span>
          </div>
          <div className="wd-header-actions">
            <span className="wd-pill wd-pill-ok">{shortAddr(account)}</span>
            <button className="wd-btn wd-btn-blue wd-btn-sm" onClick={onGoHome}>
              ← Home
            </button>
          </div>
        </div>

        {roundState === "playing" && (
          <div className="wd-play-page">
            <div className="wd-play-header">
              <div className="wd-play-header-top">
                <span className="wd-play-round">Round #{dayIdx}</span>
                <span className="wd-play-live-score">
                  <span className="wd-play-live-icon">★</span> {totalPoints} pts
                </span>
              </div>

              <div className="wd-play-progress">
                {dailyWords.map((_, i) => {
                  const wp = wordProgress[i];
                  const state = i === activeWordIdx ? "current" : wp.status === "won" ? "won" : wp.status === "lost" ? "lost" : "pending";
                  return (
                    <div key={i} className={`wd-play-step ${state}`}>
                      <div className="wd-play-step-dot">
                        {wp.status === "won" ? "✓" : wp.status === "lost" ? "✗" : i + 1}
                      </div>
                      <span className="wd-play-step-label">Word {i + 1}</span>
                      {i < WORDS_PER_ROUND - 1 && <div className="wd-play-step-line" />}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="wd-card wd-play-card">
              <div className="wd-play-meta">
                <div>
                  <div className="wd-play-word-label">Word {activeWordIdx + 1} of {WORDS_PER_ROUND}</div>
                  <div className="wd-play-attempts">
                    {Array.from({ length: MAX_ATTEMPTS }).map((_, i) => (
                      <span
                        key={i}
                        className={`wd-play-attempt-dot ${i < wordProgress[activeWordIdx].guesses.length ? "used" : ""} ${i === wordProgress[activeWordIdx].guesses.length ? "next" : ""}`}
                      />
                    ))}
                  </div>
                </div>
                <div className="wd-play-letter-badge">{activeWord.word.length} letters</div>
              </div>

              <div className="wd-grid wd-grid-play">
                {rows.map((row, ri) => (
                  <div className="wd-grid-row" key={ri}>
                    {Array.from({ length: activeWord.word.length }).map((_, ci) => {
                      let letter = "";
                      let cls = "wd-tile";
                      if (row) {
                        letter = row.letters[ci];
                        cls += ` wd-${row.scores[ci]} wd-tile-revealed`;
                        cls += ` wd-tile-delay-${ci}`;
                      } else if (ri === wordProgress[activeWordIdx].guesses.length && current[ci]) {
                        letter = current[ci];
                        cls += " wd-filled wd-tile-active";
                      } else if (ri === wordProgress[activeWordIdx].guesses.length) {
                        cls += " wd-tile-empty";
                      }
                      return (
                        <div className={cls} key={ci}>
                          {letter}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>

              {wordProgress[activeWordIdx].status === "playing" && activeWord.tip && (
                <div className="wd-tip wd-tip-play">
                  <span className="wd-tip-bulb">💡</span>
                  <div>
                    <span className="wd-tip-label">Hint</span>
                    <p className="wd-tip-text">{activeWord.tip}</p>
                  </div>
                </div>
              )}

              {wordProgress[activeWordIdx].status === "playing" ? (
                <div className="wd-play-input-row">
                  <input
                    className={`wd-input wd-input-play ${shake ? "wd-shake" : ""}`}
                    value={current}
                    onChange={(e) => {
                      const v = e.target.value.toUpperCase().replace(/[^A-Z]/g, "");
                      if (v.length <= activeWord.word.length) setCurrent(v);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") submitGuess();
                    }}
                    placeholder={`${activeWord.word.length}-letter word`}
                    maxLength={activeWord.word.length}
                    autoFocus
                  />
                  <button
                    className="wd-btn wd-btn-guess"
                    onClick={submitGuess}
                    disabled={current.length !== activeWord.word.length}
                  >
                    Guess
                  </button>
                </div>
              ) : (
                <div className={`wd-play-result ${wordProgress[activeWordIdx].status}`}>
                  <div className="wd-play-result-icon">
                    {wordProgress[activeWordIdx].status === "won" ? "🎉" : "😔"}
                  </div>
                  <div className="wd-play-result-body">
                    {wordProgress[activeWordIdx].status === "won" ? (
                      <>
                        <div className="wd-play-result-title">
                          Solved in {wordProgress[activeWordIdx].attempts}{" "}
                          {wordProgress[activeWordIdx].attempts === 1 ? "try" : "tries"}!
                        </div>
                        <div className="wd-play-result-pts">
                          +{pointsFor(wordProgress[activeWordIdx].attempts)} points
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="wd-play-result-title">Not this time</div>
                        <div className="wd-play-result-pts zero">+0 points</div>
                      </>
                    )}
                    <p className="wd-play-result-fact">
                      <b>{activeWord.word}</b> — {activeWord.fact}
                    </p>
                  </div>
                </div>
              )}

              <div className="wd-play-footer-bar">
                <span className="wd-play-footer-label">Round progress</span>
                <div className="wd-play-footer-track">
                  <div
                    className="wd-play-footer-fill"
                    style={{ width: `${(wordProgress.filter((w) => w.status !== "playing").length / WORDS_PER_ROUND) * 100}%` }}
                  />
                </div>
                <span className="wd-play-footer-pts">{totalPoints}/{MAX_ATTEMPTS * WORDS_PER_ROUND} pts</span>
              </div>
            </div>
          </div>
        )}

        {roundState === "done" && (
          <div className="wd-claim-page">
            <div className="wd-claim-hero">
              <div className="wd-claim-score-ring">
                <span className="wd-claim-score-num">{totalPoints}</span>
                <span className="wd-claim-score-lbl">points</span>
              </div>
              <h2 className="wd-claim-title">
                {totalPoints >= 12 ? "Outstanding!" : totalPoints >= 6 ? "Well done!" : totalPoints > 0 ? "Nice work!" : "Round complete"}
              </h2>
              <p className="wd-claim-sub">Round #{dayIdx} · {dailyWords.filter((_, i) => wordProgress[i].attempts > 0).length}/{WORDS_PER_ROUND} words solved</p>
            </div>

            <div className="wd-claim-words">
              {dailyWords.map((w, i) => {
                const wp = wordProgress[i];
                const pts = pointsFor(wp.attempts);
                const won = wp.status === "won";
                return (
                  <div key={i} className={`wd-claim-word-card ${won ? "won" : "lost"}`}>
                    <div className="wd-claim-word-icon">{won ? "✓" : "✗"}</div>
                    <div className="wd-claim-word-body">
                      <div className="wd-claim-word-name">{w.word}</div>
                      <div className="wd-claim-word-meta">
                        {won
                          ? `Solved in ${wp.attempts} ${wp.attempts === 1 ? "try" : "tries"}`
                          : "Not solved"}
                      </div>
                    </div>
                    <div className={`wd-claim-word-pts ${won ? "" : "zero"}`}>
                      +{pts}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="wd-card wd-claim-action-card">
              <div className="wd-claim-steps">
                <div className="wd-claim-step done">
                  <span className="wd-claim-step-dot">✓</span>
                  <span>Finish round</span>
                </div>
                <div className={`wd-claim-step ${claimState === "submitting" ? "active" : ""} ${["waiting", "rewarded"].includes(claimState) ? "done" : ""}`}>
                  <span className="wd-claim-step-dot">{["waiting", "rewarded"].includes(claimState) ? "✓" : "2"}</span>
                  <span>Submit on-chain</span>
                </div>
                <div className={`wd-claim-step ${claimState === "waiting" ? "active" : ""} ${claimState === "rewarded" ? "done" : ""}`}>
                  <span className="wd-claim-step-dot">{claimState === "rewarded" ? "✓" : "3"}</span>
                  <span>Get tokens</span>
                </div>
              </div>

              {claimState === "idle" && totalPoints > 0 && (
                <div className="wd-claim-reward-box">
                  <div className="wd-claim-reward-label">Your reward</div>
                  <div className="wd-claim-reward-amount">
                    <span className="wd-claim-token-icon">◎</span>
                    {totalPoints} Token{totalPoints !== 1 ? "s" : ""}
                  </div>
                  <button className="wd-btn wd-btn-claim" onClick={claimReward}>
                    Claim Reward
                  </button>
                  <p className="wd-claim-hint">Paid automatically via Plugin Automation on XDC</p>
                </div>
              )}

              {claimState === "idle" && totalPoints === 0 && (
                <div className="wd-claim-status-box muted">
                  <div className="wd-claim-status-icon">😔</div>
                  <p className="wd-claim-status-text">No words solved this round.</p>
                  <p className="wd-claim-status-sub">Come back tomorrow for a fresh challenge!</p>
                </div>
              )}

              {claimState === "submitting" && (
                <div className="wd-claim-status-box">
                  <div className="wd-claim-spinner" />
                  <p className="wd-claim-status-text">Submitting your round on-chain…</p>
                  <p className="wd-claim-status-sub">Confirm the transaction in your wallet</p>
                </div>
              )}

              {claimState === "waiting" && (
                <div className="wd-claim-status-box waiting">
                  <div className="wd-claim-pulse">◎</div>
                  <p className="wd-claim-status-text">Releasing your reward…</p>
                  <p className="wd-claim-status-sub">Plugin Automation keeper is processing your payout</p>
                </div>
              )}

              {claimState === "rewarded" && (
                <div className="wd-claim-status-box success">
                  <div className="wd-claim-success-check">✓</div>
                  <p className="wd-claim-status-text">{totalPoints} tokens paid!</p>
                  <p className="wd-claim-status-sub">Round #{roundId} · automatically delivered on-chain</p>
                </div>
              )}

              {claimState === "ineligible" && (
                <div className="wd-claim-status-box muted">
                  <p className="wd-claim-status-text">No points earned this round.</p>
                </div>
              )}

              <button className="wd-btn wd-btn-outline wd-claim-home-btn" onClick={onGoHome}>
                ← Back to Home
              </button>
            </div>
          </div>
        )}

        <div className="wd-footer">
          <img src={logo} alt="Plugin" className="wd-logo-sm" /> Powered by Plugin Automation — rewards are released by an
          on-chain keeper network, not a human admin.
        </div>
      </div>
    </div>
  );
}
