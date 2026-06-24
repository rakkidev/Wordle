const LEADERBOARD_KEY = "wordhunt:leaderboard";

export function todayIndex() {
  return Math.floor(Date.now() / 1000 / 86400);
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage unavailable
  }
}

export function addLeaderboardEntry({ address, points, dayIdx }) {
  if (!address || points <= 0) return;
  const entries = readJson(LEADERBOARD_KEY, []);
  const now = Date.now();
  const filtered = entries.filter(
    (e) => e.address.toLowerCase() !== address.toLowerCase() || e.dayIdx !== dayIdx
  );
  filtered.push({ address, points, dayIdx, timestamp: now });
  writeJson(LEADERBOARD_KEY, filtered);
}

export function getLeaderboard24h() {
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  const entries = readJson(LEADERBOARD_KEY, []);
  return entries
    .filter((e) => e.timestamp >= cutoff)
    .sort((a, b) => b.points - a.points || a.timestamp - b.timestamp);
}
