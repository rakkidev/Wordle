import React, { useState, useEffect, useCallback } from "react";
import { BrowserProvider, Contract } from "ethers";
import logo from "./assets/plugin-logo.svg";
import HomePage from "./HomePage";
import Leaderboard from "./Leaderboard";
import WordleGame from "./WordleDemo";
import { todayIndex } from "./storage";
import "./WordleDemo.css";

const CONTRACT_ADDRESS = "0x1974974b6a21eA8240A22A2E8E4b20590177A03C";
const CHAIN_ID_HEX = "0x32";

const ABI = [
  "function submitRound(uint256[3] attemptsPerWord) external returns (uint256)",
  "function rounds(uint256) view returns (address player, uint256 wordDay, uint256 points, bool rewarded)",
  "function nextRoundId() view returns (uint256)",
  "function rewardPerPoint() view returns (uint256)",
  "event RoundSubmitted(uint256 roundId, address player, uint256 wordDay, uint256[3] attempts, uint256 points)",
  "event RewardPaid(uint256 roundId, address player, uint256 amount)"
];

export default function App() {
  const [account, setAccount] = useState(null);
  const [contract, setContract] = useState(null);
  const [rewardPerPoint, setRewardPerPoint] = useState(null);
  const [view, setView] = useState("landing");
  const [todayPoints, setTodayPoints] = useState(null);

  const dayIdx = todayIndex();

  const connectWallet = useCallback(async () => {
    if (!window.ethereum) {
      alert("No wallet found. Install MetaMask or a compatible browser wallet.");
      return null;
    }
    try {
      const provider = new BrowserProvider(window.ethereum);
      await window.ethereum.request({ method: "eth_requestAccounts" });

      const network = await provider.getNetwork();
      if (network.chainId !== 50n) {
        try {
          await window.ethereum.request({
            method: "wallet_switchEthereumChain",
            params: [{ chainId: CHAIN_ID_HEX }]
          });
        } catch {
          alert("Please switch your wallet to XDC mainnet (chainId 50) and reconnect.");
          return null;
        }
      }

      const signer = await provider.getSigner();
      const addr = await signer.getAddress();
      const c = new Contract(CONTRACT_ADDRESS, ABI, signer);
      setAccount(addr);
      setContract(c);

      try {
        const rpp = await c.rewardPerPoint();
        setRewardPerPoint(rpp.toString());
      } catch {
        setRewardPerPoint(null);
      }

      setView("home");
      return c;
    } catch (e) {
      alert("Connection failed: " + (e.message || e));
      return null;
    }
  }, []);

  useEffect(() => {
    if (!window.ethereum) return;
    const onAccountsChanged = (accounts) => {
      if (accounts.length === 0) {
        setAccount(null);
        setContract(null);
        setView("landing");
      } else {
        setAccount(accounts[0]);
      }
    };
    window.ethereum.on("accountsChanged", onAccountsChanged);
    return () => window.ethereum.removeListener("accountsChanged", onAccountsChanged);
  }, []);

  if (view === "landing") {
    return (
      <div className="wd-wrap wd-page-landing">
        <div className="wd-inner">
          <div className="wd-landing-hero">
            <div className="wd-landing-glow" />
            <img src={logo} alt="Plugin" className="wd-landing-logo" />
            <h1 className="wd-landing-title">
              Plugin <span className="wd-landing-accent">Word Hunt</span>
            </h1>
            <p className="wd-landing-tagline">
              Guess blockchain words, earn on-chain rewards, and climb the 24-hour leaderboard on XDC.
            </p>

            <div className="wd-landing-features">
              <div className="wd-landing-feat">
                <span className="wd-landing-feat-icon">🔤</span>
                <span>3 daily words</span>
              </div>
              <div className="wd-landing-feat">
                <span className="wd-landing-feat-icon">💡</span>
                <span>Hints included</span>
              </div>
              <div className="wd-landing-feat">
                <span className="wd-landing-feat-icon">◎</span>
                <span>Token rewards</span>
              </div>
            </div>

            <button className="wd-btn wd-btn-landing" onClick={connectWallet}>
              Connect Wallet to Play
            </button>
            <p className="wd-landing-network">XDC Mainnet · Chain ID 50</p>
          </div>

          <div className="wd-footer">
            <img src={logo} alt="Plugin" className="wd-logo-sm" /> Powered by Plugin Automation
          </div>
        </div>
      </div>
    );
  }

  if (view === "home") {
    return (
      <HomePage
        account={account}
        todayPoints={todayPoints}
        onPlay={() => setView("game")}
        onLeaderboard={() => setView("leaderboard")}
      />
    );
  }

  if (view === "leaderboard") {
    return <Leaderboard account={account} onBack={() => setView("home")} />;
  }

  return (
    <WordleGame
      key={dayIdx}
      account={account}
      contract={contract}
      rewardPerPoint={rewardPerPoint}
      connectWallet={connectWallet}
      onGoHome={() => setView("home")}
      onRoundComplete={(points) => setTodayPoints(points)}
    />
  );
}
