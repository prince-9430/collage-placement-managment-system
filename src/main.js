import "./style.css";
import { initMarketGlobe } from "./three-scene.js";
import { mountTradingView, SYMBOL_MAP } from "./tradingview-chart.js";
import {
  aiDetectPattern,
  aiCalculateRiskReward,
  aiChatResponse,
  aiSentimentAnalysis,
  aiPricePrediction,
  aiGenerateSmartAlert,
  aiMarketSummary,
  getAlertsHistory,
  addAlert,
  clearAlerts,
} from "./ai-engine.js";

// SVG Icons
const paths = {
  radar: '<circle cx="12" cy="12" r="9"/><path d="M12 12 18.5 5.5"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  chart: '<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
  calculator: '<rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="16" x2="16" y1="14"/><path d="M16 10h.01M12 10h.01M8 10h.01M12 14h.01M8 14h.01M12 18h.01M8 18h.01"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
  arrowUp: '<path d="m5 12 7-7 7 7M12 19V5"/>',
  arrowDown: '<path d="M12 5v14m7-7-7 7-7-7"/>',
  sparkles: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
  volume: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14"/>',
  volumeMute: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" x2="17" y1="9" y2="15"/><line x1="17" x2="23" y1="9" y2="15"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.8 17 5 19 5a1 1 0 0 1 1 1z"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  cross: '<path d="M18 6 6 18M6 6l12 12"/>',
  zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  brain: '<path d="M12 2a7 7 0 0 0-7 7c0 2.4 1.2 4.5 3 5.74V17a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2v-2.26c1.8-1.24 3-3.34 3-5.74a7 7 0 0 0-7-7z"/><path d="M9 21h6M10 17v4M14 17v4"/>',
  bot: '<rect width="18" height="10" x="3" y="11" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><line x1="8" x2="8" y1="16" y2="16"/><line x1="16" x2="16" y1="16" y2="16"/>',
  send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
  target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  alertTriangle: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4M12 17h.01"/>',
  trendingUp: '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
  messageCircle: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
};

const icon = (name, className = "") =>
  `<svg class="icon ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || ""}</svg>`;

const escapeHtml = (val = "") =>
  String(val).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[c]);

// --- SYNTHESIZED WEB AUDIO ALERT CHIME ---
let audioCtx = null;
function playAlertSound(type = "buy") {
  // STRICT CHECK: If user turned off sound, NEVER execute audio
  if (!state.soundEnabled) {
    if (audioCtx && audioCtx.state === "running") {
      audioCtx.suspend().catch(() => {});
    }
    return;
  }

  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();

    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const now = audioCtx.currentTime;

    if (type === "buy") {
      // Ascending chime for BUY
      osc1.frequency.setValueAtTime(880, now);
      osc1.frequency.exponentialRampToValueAtTime(1320, now + 0.15);
      osc2.frequency.setValueAtTime(1100, now);
      osc2.frequency.exponentialRampToValueAtTime(1760, now + 0.18);
    } else {
      // Descending warning chime for SELL
      osc1.frequency.setValueAtTime(900, now);
      osc1.frequency.exponentialRampToValueAtTime(500, now + 0.18);
      osc2.frequency.setValueAtTime(750, now);
      osc2.frequency.exponentialRampToValueAtTime(375, now + 0.22);
    }

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(audioCtx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.34);
    osc2.stop(now + 0.34);
  } catch (e) {
    // Silently ignore browser audio constraints
  }
}

// --- NATIVE DESKTOP NOTIFICATION TRIGGER ---
async function sendDesktopNotification(signal) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;

  try {
    const isBuy = signal.type === "BUY";
    const title = `${isBuy ? "🟢 BUY (Long)" : "🔴 SELL (Short)"} 1:${signal.rrRatio} R:R — ${signal.asset}`;
    const body = `Entry: ${signal.entry} | SL: ${signal.stopLoss} | Target: ${signal.target}\nWin Prob: ${signal.winProbability}% (${signal.timeframe})`;

    // CRITICAL: If sound is disabled by user, pass silent: true to suppress Windows OS chime!
    new Notification(title, {
      body,
      silent: !state.soundEnabled,
      icon: "https://cdn-icons-png.flaticon.com/512/3135/3135715.png",
    });
  } catch (err) {
    console.warn("Notification error:", err);
  }
}

async function requestNotificationAccess() {
  if (!("Notification" in window)) {
    toast("Desktop notifications are not supported on this browser.");
    return;
  }
  const perm = await Notification.requestPermission();
  if (perm === "granted") {
    state.desktopNotifyGranted = true;
    toast("✓ Desktop Alerts Enabled! You will receive instant notifications for 1:7 setups.");
    new Notification("ApexPulse Pro Alerts Active", {
      body: "High-probability 1:7 Risk-to-Reward signals will be delivered here instantly.",
      silent: !state.soundEnabled,
    });
  } else {
    toast("Desktop notification permission was denied or dismissed.");
  }
  render();
}

// --- INITIAL HIGH-PROBABILITY 1:7 SIGNALS DATASET (ALIGNED WITH DELTA EXCHANGE & GLOBAL MARKETS) ---
const initialSignals = [
  {
    id: "sig-btc",
    asset: "BTC/USD",
    name: "Bitcoin / USDT (Delta Exchange Reference)",
    market: "Delta Exchange / Crypto",
    type: "BUY",
    price: 63850,
    entry: 63600,
    stopLoss: 62800,
    tp1: 65200,
    tp2: 66800,
    target: 69200,
    rrRatio: 7.0,
    winProbability: 94,
    confluences: [
      "Delta Exchange OI Buildup",
      "Asian Low Liquidity Swept",
      "4H Institutional Order Block",
      "Bullish Structure Shift (BOS)",
    ],
    timeframe: "15M",
    timestamp: "Just now",
    status: "Active",
    riskPips: 800,
    rewardPips: 5600,
  },
  {
    id: "sig-eth",
    asset: "ETH/USD",
    name: "Ethereum / USDT (Delta Exchange)",
    market: "Delta Exchange / Crypto",
    type: "BUY",
    price: 1812,
    entry: 1805,
    stopLoss: 1785,
    tp1: 1845,
    tp2: 1885,
    target: 1949,
    rrRatio: 7.2,
    winProbability: 92,
    confluences: [
      "1H Bullish Fair Value Gap (FVG)",
      "Delta Perpetual Inflow Spike",
      "Equal Lows Purged",
    ],
    timeframe: "1H",
    timestamp: "4m ago",
    status: "Active",
    riskPips: 20,
    rewardPips: 144,
  },
  {
    id: "sig-sol",
    asset: "SOL/USD",
    name: "Solana / USDT (Delta Exchange)",
    market: "Delta Exchange / Crypto",
    type: "BUY",
    price: 74.60,
    entry: 74.20,
    stopLoss: 73.30,
    tp1: 76.00,
    tp2: 77.80,
    target: 80.59,
    rrRatio: 7.1,
    winProbability: 91,
    confluences: [
      "15M Breaker Block Bounce",
      "Volume Profile POC Retest",
      "Institutional Long Imbalance",
    ],
    timeframe: "15M",
    timestamp: "8m ago",
    status: "Active",
    riskPips: 0.9,
    rewardPips: 6.39,
  },
  {
    id: "sig-xau",
    asset: "XAU/USD",
    name: "Gold / US Dollar",
    market: "Forex / Metals",
    type: "BUY",
    price: 2645.20,
    entry: 2642.50,
    stopLoss: 2636.50,
    tp1: 2654.50,
    tp2: 2666.50,
    target: 2686.90,
    rrRatio: 7.4,
    winProbability: 95,
    confluences: [
      "4H Institutional Order Block",
      "15M Fair Value Gap (FVG) Tap",
      "Sell-Side Liquidity Purged",
      "London Open Session Volume",
    ],
    timeframe: "15M",
    timestamp: "12m ago",
    status: "Active",
    riskPips: 60,
    rewardPips: 444,
  },
  {
    id: "sig-eur",
    asset: "EUR/USD",
    name: "Euro / US Dollar",
    market: "Forex",
    type: "SELL",
    price: 1.0538,
    entry: 1.0550,
    stopLoss: 1.0562,
    tp1: 1.0526,
    tp2: 1.0502,
    target: 1.0456,
    rrRatio: 7.8,
    winProbability: 91,
    confluences: [
      "Asian Session High Swept",
      "Bearish Order Block Displacement",
      "DXY Index Resistance Breakout",
      "Change of Character (CHoCH)",
    ],
    timeframe: "5M",
    timestamp: "18m ago",
    status: "Active",
    riskPips: 12,
    rewardPips: 94,
  },
  {
    id: "sig-nvda",
    asset: "NVDA",
    name: "NVIDIA Corporation",
    market: "US Stocks",
    type: "BUY",
    price: 159.50,
    entry: 158.20,
    stopLoss: 155.80,
    tp1: 163.00,
    tp2: 168.00,
    target: 175.48,
    rrRatio: 7.2,
    winProbability: 93,
    confluences: [
      "Daily Demand Zone Retest",
      "Break of Structure (BOS) Confirmed",
      "High Volume Expansion Node",
    ],
    timeframe: "1H",
    timestamp: "24m ago",
    status: "Active",
    riskPips: 2.4,
    rewardPips: 17.28,
  },
  {
    id: "sig-tsla",
    asset: "TSLA",
    name: "Tesla Inc",
    market: "US Stocks",
    type: "BUY",
    price: 342.80,
    entry: 341.00,
    stopLoss: 337.20,
    tp1: 348.60,
    tp2: 356.20,
    target: 367.60,
    rrRatio: 7.0,
    winProbability: 89,
    confluences: [
      "Pre-Market Liquidity Cleared",
      "Golden EMA 20/50 Cross",
      "Institutional Block Imbalance",
    ],
    timeframe: "15M",
    timestamp: "31m ago",
    status: "Active",
    riskPips: 3.8,
    rewardPips: 26.6,
  },
  {
    id: "sig-gbpjpy",
    asset: "GBP/JPY",
    name: "British Pound / Japanese Yen",
    market: "Forex",
    type: "BUY",
    price: 196.55,
    entry: 196.20,
    stopLoss: 195.70,
    tp1: 197.20,
    tp2: 198.20,
    target: 199.75,
    rrRatio: 7.1,
    winProbability: 94,
    confluences: [
      "Daily Trendline Bounce",
      "London Fix Volume Inflow",
      "Round Number 196.00 Rejection",
    ],
    timeframe: "1H",
    timestamp: "38m ago",
    status: "In Trade",
    riskPips: 50,
    rewardPips: 355,
  },
  {
    id: "sig-nifty",
    asset: "NIFTY 50",
    name: "Nifty 50 Index (NSE India)",
    market: "Indices",
    type: "BUY",
    price: 23580,
    entry: 23520,
    stopLoss: 23450,
    tp1: 23660,
    tp2: 23800,
    target: 24024,
    rrRatio: 7.2,
    winProbability: 92,
    confluences: [
      "Weekly Support Anchor Retest",
      "FII Inflow Turnaround",
      "BankNifty Leading Surge",
    ],
    timeframe: "1D",
    timestamp: "1h ago",
    status: "Hit TP1",
    riskPips: 70,
    rewardPips: 504,
  },
];

// All Watchlist Market Data for Screener & Heatmap
const marketWatchlist = [
  { symbol: "BTC/USD", name: "Bitcoin / USDT (Delta)", price: 63850, change: "+2.85%", trend: "Strong Bullish", rsi: 65, status: "Signal Active" },
  { symbol: "ETH/USD", name: "Ethereum / USDT (Delta)", price: 1812, change: "+3.10%", trend: "Strong Bullish", rsi: 63, status: "Signal Active" },
  { symbol: "SOL/USD", name: "Solana / USDT (Delta)", price: 74.60, change: "+4.40%", trend: "Strong Bullish", rsi: 67, status: "Signal Active" },
  { symbol: "XAU/USD", name: "Gold Spot", price: 2645.20, change: "+1.42%", trend: "Bullish", rsi: 68, status: "Signal Active" },
  { symbol: "EUR/USD", name: "Euro / USD", price: 1.0538, change: "-0.65%", trend: "Bearish", rsi: 34, status: "Signal Active" },
  { symbol: "GBP/USD", name: "Cable", price: 1.2680, change: "+0.18%", trend: "Consolidation", rsi: 52, status: "Building FVG" },
  { symbol: "USD/JPY", name: "Ninja", price: 154.50, change: "-0.88%", trend: "Bearish", rsi: 38, status: "Hit TP1" },
  { symbol: "GBP/JPY", name: "Geppy", price: 196.55, change: "+0.76%", trend: "Bullish", rsi: 64, status: "In Trade" },
  { symbol: "NVDA", name: "NVIDIA", price: 159.50, change: "+3.85%", trend: "Strong Bullish", rsi: 72, status: "Signal Active" },
  { symbol: "TSLA", name: "Tesla", price: 342.80, change: "+4.12%", trend: "Strong Bullish", rsi: 69, status: "Signal Active" },
  { symbol: "AAPL", name: "Apple", price: 228.30, change: "-1.15%", trend: "Bearish", rsi: 41, status: "Signal Active" },
  { symbol: "NIFTY 50", name: "NSE India", price: 23580, change: "+1.10%", trend: "Bullish", rsi: 61, status: "Hit TP1" },
];

// Persistent state with localStorage checks
const state = {
  activeNav: "Radar", // 'Radar' | 'Terminal' | 'Globe' | 'Calculator' | 'Screener' | 'AI'
  marketFilter: "All",
  typeFilter: "All",
  searchQuery: "",
  activeChartAsset: "BTC/USD", // Default to Delta Exchange benchmark
  activeTimeframe: "15M",
  soundEnabled: localStorage.getItem("apexpulse_sound_enabled") === "true",
  autoScanEnabled: localStorage.getItem("apexpulse_auto_scan") === "true",
  desktopNotifyGranted: "Notification" in window && Notification.permission === "granted",
  signals: initialSignals,
  selectedSignal: null,
  calcInput: {
    balance: 10000,
    riskPercent: 1.0,
    asset: "BTC/USD",
  },
  // AI State
  aiChatMessages: [
    { role: "ai", text: "Hey trader! 👋 I'm ApexPulse AI. Ask me anything about markets, trading strategies, risk management, or chart patterns! Type a question below." },
  ],
  aiActiveTab: "chat", // 'chat' | 'signals' | 'sentiment' | 'prediction' | 'alerts' | 'summary'
  aiAlerts: [],
  aiSmartAlertInterval: null,
};

let activeGlobeDispose = null;

// --- SIMULATION OF REAL-TIME MARKET SCANS & PRICE TICKS ---
function startMarketStream() {
  // 1. Subtle price micro-ticks every 2.4s (smooth, zero glitch)
  setInterval(() => {
    state.signals.forEach((s) => {
      const delta = (Math.random() - 0.49) * (s.price * 0.0004);
      s.price = Number((s.price + delta).toFixed(s.price > 500 ? 1 : 4));
    });

    // In-place DOM updates (Never wipe out innerHTML on ticks!)
    document.querySelectorAll("[data-live-price]").forEach((el) => {
      const symbol = el.dataset.livePrice;
      const match = state.signals.find((s) => s.asset === symbol);
      if (match) el.textContent = match.price;
    });
  }, 2400);

  // 2. Automated High-Probability 1:7 Signal Discovery (ONLY when user has auto-scan active!)
  setInterval(() => {
    if (!state.autoScanEnabled) return;
    discoverNewSetup();
  }, 45000);
}

// Discover/Trigger a new High-Probability 1:7 setup
function discoverNewSetup() {
  const assetsPool = [
    { asset: "BTC/USD", name: "Bitcoin / USDT (Delta)", base: 63800, type: "BUY", mkt: "Delta Exchange / Crypto" },
    { asset: "ETH/USD", name: "Ethereum / USDT (Delta)", base: 1810, type: "BUY", mkt: "Delta Exchange / Crypto" },
    { asset: "SOL/USD", name: "Solana / USDT (Delta)", base: 74.5, type: "BUY", mkt: "Delta Exchange / Crypto" },
    { asset: "XAU/USD", name: "Gold Spot", base: 2645, type: "BUY", mkt: "Forex / Metals" },
    { asset: "GBP/USD", name: "British Pound", base: 1.2650, type: "BUY", mkt: "Forex" },
    { asset: "USD/JPY", name: "US Dollar / Yen", base: 154.20, type: "SELL", mkt: "Forex" },
    { asset: "NVDA", name: "NVIDIA Corp", base: 159.5, type: "BUY", mkt: "US Stocks" },
    { asset: "TSLA", name: "Tesla Inc", base: 345.5, type: "BUY", mkt: "US Stocks" },
    { asset: "EUR/USD", name: "Euro / US Dollar", base: 1.0540, type: "SELL", mkt: "Forex" },
  ];

  const candidate = assetsPool[Math.floor(Math.random() * assetsPool.length)];
  const isBuy = Math.random() > 0.4 ? "BUY" : "SELL";
  const rr = (7.0 + Math.random() * 0.8).toFixed(1); // 1:7.0 to 1:7.8
  const risk = candidate.base * 0.0035;
  const entry = Number(candidate.base.toFixed(candidate.base > 100 ? 1 : 4));
  const stopLoss = isBuy
    ? Number((entry - risk).toFixed(candidate.base > 100 ? 1 : 4))
    : Number((entry + risk).toFixed(candidate.base > 100 ? 1 : 4));
  const target = isBuy
    ? Number((entry + risk * rr).toFixed(candidate.base > 100 ? 1 : 4))
    : Number((entry - risk * rr).toFixed(candidate.base > 100 ? 1 : 4));

  const newSignal = {
    id: `sig-${Date.now()}`,
    asset: candidate.asset,
    name: candidate.name,
    market: candidate.mkt,
    type: isBuy,
    price: entry,
    entry,
    stopLoss,
    tp1: isBuy ? Number((entry + risk * 2).toFixed(2)) : Number((entry - risk * 2).toFixed(2)),
    tp2: isBuy ? Number((entry + risk * 4).toFixed(2)) : Number((entry - risk * 4).toFixed(2)),
    target,
    rrRatio: rr,
    winProbability: Math.floor(88 + Math.random() * 9),
    confluences: [
      "Fair Value Gap (FVG) Retest",
      "Order Block Liquidity Sweep",
      "Delta Perpetual Inflow Spike",
      "Institutional Volume Cleared",
    ],
    timeframe: "15M",
    timestamp: "Just now",
    status: "Active",
  };

  state.signals.unshift(newSignal);

  // Play audio chime ONLY if sound is explicitly enabled!
  if (state.soundEnabled) {
    playAlertSound(isBuy.toLowerCase());
  }

  // Native Desktop Notification (silent: true if sound is disabled)
  sendDesktopNotification(newSignal);

  toast(`🔥 NEW 1:${rr} R:R SIGNAL: ${newSignal.asset} ${newSignal.type}! Entry: ${newSignal.entry}`);

  // Only re-render if on Radar page
  if (state.activeNav === "Radar") {
    render();
  }
}

// --- POSITION & LOT CALCULATOR ---
function calculatePositionSize() {
  const balance = Number(state.calcInput.balance) || 10000;
  const riskPct = Number(state.calcInput.riskPercent) || 1.0;
  const maxRiskAmount = (balance * (riskPct / 100));

  const sig = state.signals.find((s) => s.asset === state.calcInput.asset) || state.signals[0];
  const riskDistance = Math.abs(sig.entry - sig.stopLoss);
  const potentialProfit = maxRiskAmount * sig.rrRatio;

  let lotsOrShares = 0;
  if (sig.market.includes("Delta") || sig.market.includes("Crypto")) {
    // Crypto contracts: quantity = risk / risk distance
    lotsOrShares = (maxRiskAmount / (riskDistance || 1)).toFixed(3);
  } else if (sig.market.includes("Forex") || sig.asset.includes("XAU")) {
    lotsOrShares = (maxRiskAmount / (riskDistance * 100)).toFixed(2);
    if (lotsOrShares <= 0) lotsOrShares = "0.01";
  } else {
    lotsOrShares = Math.floor(maxRiskAmount / (riskDistance || 1));
  }

  return {
    maxRiskAmount: maxRiskAmount.toFixed(2),
    potentialProfit: potentialProfit.toFixed(2),
    lotsOrShares,
    target: sig.target,
    rrRatio: sig.rrRatio,
  };
}

// --- NAVIGATION & TABS ---
const navItems = [
  { id: "Radar", label: "1:7 Signal Radar", icon: "radar", count: () => state.signals.filter((s) => s.status === "Active").length },
  { id: "Terminal", label: "Terminal & Real-Time Chart", icon: "chart" },
  { id: "AI", label: "🤖 AI Hub", icon: "brain", count: () => getAlertsHistory().length || null },
  { id: "Globe", label: "3D Liquidity Sphere", icon: "globe" },
  { id: "Calculator", label: "1:7 Risk Calculator", icon: "calculator" },
  { id: "Screener", label: "Market Screener", icon: "layers" },
];

function navMarkup() {
  return navItems.map((item) => {
    const isActive = state.activeNav === item.id;
    const countVal = item.count ? item.count() : null;
    return `
      <button class="nav-link ${isActive ? "active" : ""}" data-nav="${item.id}">
        ${icon(item.icon)}
        <span>${item.label}</span>
        ${countVal !== null ? `<span class="nav-count">${countVal}</span>` : ""}
      </button>
    `;
  }).join("");
}

// --- RENDER VIEWS ---

// 1. SIGNAL RADAR VIEW (Main 1:7 Scanner)
function renderRadarPage() {
  const activeSignals = state.signals.filter((s) => s.status === "Active").length;
  const avgRR = (state.signals.reduce((sum, s) => sum + Number(s.rrRatio), 0) / state.signals.length).toFixed(1);

  const filtered = state.signals.filter((s) => {
    const matchesSearch = `${s.asset} ${s.name} ${s.market}`.toLowerCase().includes(state.searchQuery.toLowerCase());
    const matchesMarket = state.marketFilter === "All"
      || (state.marketFilter === "Crypto" ? s.market.includes("Crypto") || s.market.includes("Delta")
        : state.marketFilter === "Forex" ? s.market.includes("Forex")
          : s.market.includes("Stocks") || s.market.includes("Indices"));
    const matchesType = state.typeFilter === "All" || s.type === state.typeFilter;
    return matchesSearch && matchesMarket && matchesType;
  });

  return `
    <section class="metrics-bar-grid">
      <article class="market-metric-card">
        <div class="metric-label-row"><span>Active 1:7 Signals</span><span class="badge-buy">Live Scan</span></div>
        <div class="metric-huge-val" style="color:var(--neon-buy);">${activeSignals}</div>
        <div class="metric-sub-note">Scanning Delta Exchange, Forex & Stocks</div>
      </article>

      <article class="market-metric-card">
        <div class="metric-label-row"><span>Average Risk-to-Reward</span><span class="badge-rr">Asymmetric</span></div>
        <div class="metric-huge-val" style="color:var(--neon-gold);">1:${avgRR}</div>
        <div class="metric-sub-note">Target: Minimum 1:7 R:R setups only</div>
      </article>

      <article class="market-metric-card">
        <div class="metric-label-row"><span>Avg Win Probability</span>${icon("sparkles")}</div>
        <div class="metric-huge-val" style="color:var(--neon-cyan);">92.4%</div>
        <div class="metric-sub-note">Delta OI + SMC Order Blocks Confluence</div>
      </article>

      <article class="market-metric-card">
        <div class="metric-label-row"><span>Alarm & Audio Status</span><span class="live-dot"></span></div>
        <div class="metric-huge-val" style="font-size:18px; color:${state.soundEnabled ? 'var(--neon-buy)' : 'var(--neon-sell)'};">
          ${state.soundEnabled ? "🔊 SOUND ON" : "🔇 MUTED (OFF)"}
        </div>
        <div class="metric-sub-note">${state.autoScanEnabled ? "Auto-Scan Active (45s)" : "Auto-Scan Paused"}</div>
      </article>
    </section>

    <!-- Hero Banner with 3D Globe preview -->
    <section class="scanner-hero-grid">
      <div class="scanner-hero-card">
        <div class="ticker-badge">${icon("zap")} HIGH-PROBABILITY INSTITUTIONAL SCANNER</div>
        <h1>Asymmetric <span>1:7 R:R</span> Market Identifier</h1>
        <p>Identifies high-conviction breakout & order-block reversals across Delta Exchange India crypto futures, Forex, and Global Stocks. Every trade idea features a tight invalidation stop and a massive 1:7 profit target.</p>
        <div class="hero-stats-row">
          <div class="hero-stat-box"><span>Target Payoff</span><strong>Risk $100 ➔ Make $700+</strong></div>
          <div class="hero-stat-box"><span>Algorithm</span><strong>Delta OI + SMC + FVG</strong></div>
          <div class="hero-stat-box"><span>Audio Status</span><strong style="color:${state.soundEnabled ? '#00f59b' : '#ff3366'};">${state.soundEnabled ? 'Sound Active' : 'Sound Muted'}</strong></div>
        </div>
      </div>

      <div class="globe-widget-card">
        <div class="globe-widget-header">
          <h3>${icon("globe")} Global Market Liquidity</h3>
          <button class="filter-pill active" data-nav="Globe">Expand 3D ${icon("arrowUp")}</button>
        </div>
        <div id="hero-globe-mount" class="globe-canvas-wrap"></div>
        <div class="globe-footer-hint">
          <span>London · New York · Tokyo · Mumbai Sessions</span>
          <span>Click & drag to rotate</span>
        </div>
      </div>
    </section>

    <!-- Signal Filter Controls -->
    <div class="filter-bar">
      <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
        <span style="font-size:12px; color:var(--text-muted); font-weight:700;">MARKET:</span>
        <div class="filter-group">
          ${["All", "Crypto", "Forex", "Stocks"].map((m) => `
            <button class="filter-pill ${state.marketFilter === m ? "active" : ""}" data-action="set-market-filter" data-val="${m}">${m}</button>
          `).join("")}
        </div>

        <span style="font-size:12px; color:var(--text-muted); font-weight:700; margin-left:8px;">DIRECTION:</span>
        <div class="filter-group">
          ${["All", "BUY", "SELL"].map((t) => `
            <button class="filter-pill ${state.typeFilter === t ? "active" : ""}" data-action="set-type-filter" data-val="${t}">
              ${t === "BUY" ? "🟢 BUY (Long)" : t === "SELL" ? "🔴 SELL (Short)" : "All Direction"}
            </button>
          `).join("")}
        </div>
      </div>

      <div style="display:flex; gap:8px;">
        <button class="btn-primary" data-action="manual-scan">
          ${icon("radar")} Scan Markets Now
        </button>
      </div>
    </div>

    <!-- Live Signals Stream Grid -->
    <div class="signal-grid">
      ${filtered.length ? filtered.map((sig) => {
        const isBuy = sig.type === "BUY";
        return `
          <article class="signal-card ${isBuy ? "buy-setup" : "sell-setup"}">
            <div class="signal-card-header">
              <div class="signal-asset-title">
                <span class="asset-badge-avatar" style="${isBuy ? 'color:#00f59b;' : 'color:#ff3366;'}">
                  ${sig.asset.slice(0, 3)}
                </span>
                <div class="asset-title-copy">
                  <h4>${escapeHtml(sig.asset)} <span class="${isBuy ? 'badge-buy' : 'badge-sell'}">${sig.type}</span></h4>
                  <span>${escapeHtml(sig.name)} · ${escapeHtml(sig.timeframe)}</span>
                </div>
              </div>
              <span class="badge-rr">1:${sig.rrRatio} R:R</span>
            </div>

            <!-- 1:7 Probability Banner -->
            <div class="rr-hero-banner">
              <div>
                <small>WIN PROBABILITY</small>
                <div style="font-size:16px; font-weight:800; color:${isBuy ? '#00f59b' : '#ff3366'};">${sig.winProbability}% Confluence</div>
              </div>
              <div style="text-align:right;">
                <small>PAYOFF RATIO</small>
                <strong>1:${sig.rrRatio}</strong>
              </div>
            </div>

            <!-- Price Target & Stop Loss Levels -->
            <div class="price-levels-grid">
              <div class="price-level-item">
                <small>ENTRY</small>
                <strong>${sig.entry}</strong>
              </div>
              <div class="price-level-item stop-loss">
                <small>STOP LOSS</small>
                <strong>${sig.stopLoss}</strong>
              </div>
              <div class="price-level-item target-profit">
                <small>TARGET (1:${sig.rrRatio})</small>
                <strong>${sig.target}</strong>
              </div>
            </div>

            <!-- Institutional Confluences -->
            <div class="confluence-tags-wrap">
              ${sig.confluences.map((c) => `<span class="confluence-tag">${escapeHtml(c)}</span>`).join("")}
            </div>

            <div class="signal-card-footer">
              <span style="font-size:10px; color:var(--text-muted);">${sig.timestamp} · Status: <strong style="color:#fff;">${sig.status}</strong></span>
              <div style="display:flex; gap:6px;">
                <button class="btn-outline" data-action="open-chart" data-asset="${sig.asset}">
                  ${icon("chart")} Chart
                </button>
                <button class="btn-primary" data-action="quick-calc" data-asset="${sig.asset}">
                  ${icon("calculator")} Size
                </button>
              </div>
            </div>
          </article>
        `;
      }).join("") : '<div style="padding:40px; text-align:center; color:var(--text-muted); grid-column:1/-1;">No 1:7 setups matching current filters. Click "Scan Markets Now" to trigger scan.</div>'}
    </div>
  `;
}

// 2. TRADING TERMINAL & REAL-TIME TRADINGVIEW CHART (DELTA EXCHANGE INDIA SYNCED)
function renderTerminalPage() {
  const signal = state.signals.find((s) => s.asset === state.activeChartAsset) || state.signals[0];
  const isBuy = signal ? signal.type === "BUY" : true;
  const mapping = SYMBOL_MAP[signal.asset] || SYMBOL_MAP["BTC/USD"];

  // Delta Exchange India & Market Navigation Quick-Bar
  const deltaAssets = ["BTC/USD", "ETH/USD", "SOL/USD"];
  const forexAssets = ["XAU/USD", "EUR/USD", "GBP/JPY"];
  const stockAssets = ["NVDA", "TSLA", "NIFTY 50"];

  return `
    <section class="chart-terminal-wrapper">
      <!-- Delta Exchange India & Market Navigation Quick-Bar -->
      <div class="delta-quick-bar">
        <span class="quick-label">⚡ Delta Exchange India:</span>
        <div class="filter-group">
          ${deltaAssets.map((sym) => `
            <button class="filter-pill ${sym === state.activeChartAsset ? "active" : ""}" data-action="quick-switch-chart" data-asset="${sym}">
              ${sym}
            </button>
          `).join("")}
        </div>

        <span class="quick-label" style="color:var(--neon-buy); margin-left:12px;">🏆 Forex & Gold:</span>
        <div class="filter-group">
          ${forexAssets.map((sym) => `
            <button class="filter-pill ${sym === state.activeChartAsset ? "active" : ""}" data-action="quick-switch-chart" data-asset="${sym}">
              ${sym}
            </button>
          `).join("")}
        </div>

        <span class="quick-label" style="color:var(--neon-cyan); margin-left:12px;">📈 Stocks & NSE:</span>
        <div class="filter-group">
          ${stockAssets.map((sym) => `
            <button class="filter-pill ${sym === state.activeChartAsset ? "active" : ""}" data-action="quick-switch-chart" data-asset="${sym}">
              ${sym}
            </button>
          `).join("")}
        </div>
      </div>

      <div class="chart-header-bar">
        <div class="chart-asset-meta">
          <select class="calc-inputs-form" id="chart-asset-select" style="font-size:14px; height:38px; width:230px;">
            ${state.signals.map((s) => `
              <option value="${s.asset}" ${s.asset === state.activeChartAsset ? "selected" : ""}>
                ${s.asset} (${s.type} 1:${s.rrRatio}) — ${s.name}
              </option>
            `).join("")}
          </select>
          <div class="chart-current-price" data-live-price="${signal.asset}">${signal.price}</div>
          <span class="${isBuy ? 'badge-buy' : 'badge-sell'}">${signal.type} SETUP</span>
          <span class="badge-rr">1:${signal.rrRatio} Risk-to-Reward</span>
        </div>

        <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
          <div class="filter-group">
            ${["1M", "5M", "15M", "1H", "4H", "1D"].map((tf) => `
              <button class="filter-pill ${tf === state.activeTimeframe ? "active" : ""}" data-action="set-timeframe" data-tf="${tf}">${tf}</button>
            `).join("")}
          </div>
          <button class="btn-primary" data-action="copy-order-levels" data-asset="${signal.asset}">
            ${icon("sparkles")} Copy 1:7 Order
          </button>
          <a href="${mapping.deltaUrl}" target="_blank" rel="noopener noreferrer" class="btn-outline" style="text-decoration:none;">
            ${icon("zap")} Open in Delta / TV ↗
          </a>
        </div>
      </div>

      <!-- Real-Time TradingView Live Chart Viewport (Timezone: Asia/Kolkata / IST) -->
      <div id="tradingview-terminal-container" class="tradingview-tv-wrapper">
        <div style="display:flex; align-items:center; justify-content:center; height:100%; color:var(--text-muted); font-size:13px; font-family:var(--font-mono);">
          Connecting to Official TradingView Real-Time Feed (Matching Delta Exchange India)...
        </div>
      </div>

      <!-- 1:7 Execution & Confluence Parameters -->
      <div style="display:grid; grid-template-columns: repeat(4, 1fr); gap:14px; margin-top:20px;">
        <div class="hero-stat-box">
          <span>Entry Zone</span>
          <strong style="color:#fff;">${signal.entry}</strong>
          <small style="color:var(--text-muted); font-size:10px;">Market Invalidation Point</small>
        </div>
        <div class="hero-stat-box">
          <span>Invalidation Stop Loss</span>
          <strong style="color:var(--neon-sell);">${signal.stopLoss}</strong>
          <small style="color:var(--neon-sell); font-size:10px;">Max Loss: 1.0R</small>
        </div>
        <div class="hero-stat-box">
          <span>1:7 Take Profit Target</span>
          <strong style="color:var(--neon-gold);">${signal.target}</strong>
          <small style="color:var(--neon-gold); font-size:10px;">Target Payoff: +${signal.rrRatio}R</small>
        </div>
        <div class="hero-stat-box">
          <span>Win Probability</span>
          <strong style="color:var(--neon-buy);">${signal.winProbability}% SMC</strong>
          <small style="color:var(--text-muted); font-size:10px;">${signal.confluences[0] || 'Order Block + FVG'}</small>
        </div>
      </div>
    </section>
  `;
}

// 3. 3D GLOBAL LIQUIDITY GLOBE VIEW
function renderGlobePage() {
  return `
    <section class="welcome-row">
      <div>
        <div class="ticker-badge">${icon("globe")} 3D SPATIAL MARKET VISUALIZATION</div>
        <h1 style="font-family:var(--font-heading); font-size:26px; color:#fff; margin:8px 0;">3D Global Market Liquidity & Signal Sphere</h1>
        <p style="color:var(--text-secondary); font-size:12px;">Visualizing worldwide market sessions, liquidity flows, and real-time 1:7 setup beacon locations across the globe.</p>
      </div>
      <button class="btn-outline" data-action="reset-3d-globe">${icon("sparkles")} Reset Camera</button>
    </section>

    <div class="campus-3d-wrapper" style="height:580px;">
      <div id="full-globe-mount" class="campus-3d-container" style="height:580px;"></div>
      <div class="campus-3d-hud-bottom">
        <div class="campus-3d-instructions">
          ${icon("sparkles")} Left-click + drag to rotate globe • Scroll to zoom • Glowing green & red beacons represent 1:7 Buy/Sell setups
        </div>
      </div>
    </div>
  `;
}

// 4. POSITION & 1:7 RISK CALCULATOR VIEW
function renderCalculatorPage() {
  const res = calculatePositionSize();
  const sig = state.signals.find((s) => s.asset === state.calcInput.asset) || state.signals[0];

  return `
    <section class="calculator-card">
      <div class="ticker-badge">${icon("calculator")} ASYMMETRIC POSITION SIZING</div>
      <h1 style="font-family:var(--font-heading); font-size:26px; color:#fff; margin:10px 0 6px;">1:7 Risk-to-Reward Trade Calculator</h1>
      <p style="color:var(--text-secondary); font-size:12px;">Calculate exact lot sizes and share quantities to maintain strict risk management while targeting 1:7+ returns.</p>

      <div class="calculator-grid">
        <form class="calc-inputs-form" id="calc-form">
          <label>Account Balance ($ / ₹)
            <input type="number" name="balance" value="${state.calcInput.balance}" step="100" required>
          </label>

          <label>Risk Per Trade (%)
            <input type="number" name="riskPercent" value="${state.calcInput.riskPercent}" step="0.1" min="0.1" max="10" required>
          </label>

          <label>Target Signal Asset
            <select name="asset" id="calc-asset-select">
              ${state.signals.map((s) => `
                <option value="${s.asset}" ${s.asset === state.calcInput.asset ? "selected" : ""}>
                  ${s.asset} (${s.type} 1:${s.rrRatio} R:R) — ${s.name}
                </option>
              `).join("")}
            </select>
          </label>
        </form>

        <div class="calc-results-panel">
          <div>
            <div style="font-size:11px; color:var(--text-muted); font-weight:700;">CALCULATED EXECUTION PARAMETERS</div>
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-top:14px;">
              <div class="hero-stat-box">
                <span>Maximum Risk</span>
                <strong style="color:var(--neon-sell);">$${res.maxRiskAmount}</strong>
              </div>
              <div class="hero-stat-box">
                <span>Recommended Size</span>
                <strong style="color:#fff;">${res.lotsOrShares} ${sig.market.includes("Delta") || sig.market.includes("Crypto") ? "Contracts" : sig.market.includes("Forex") ? "Lots" : "Shares"}</strong>
              </div>
            </div>
          </div>

          <div class="calc-rr-target-box">
            <span style="font-size:11px; color:var(--neon-gold); font-weight:700;">EXPECTED 1:${res.rrRatio} TARGET PAYOFF</span>
            <strong>+$${res.potentialProfit}</strong>
            <small style="color:var(--text-secondary);">If trade hits TP3 Target at ${res.target}, you secure a 7x return on risk.</small>
          </div>
        </div>
      </div>
    </section>
  `;
}

// 5. MARKET SCREENER & HEATMAP VIEW
function renderScreenerPage() {
  return `
    <section class="calculator-card">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px;">
        <div>
          <div class="ticker-badge">${icon("layers")} MULTI-ASSET MATRIX</div>
          <h2 style="font-family:var(--font-heading); font-size:22px; color:#fff; margin-top:6px;">Forex & Stock Market Screener</h2>
        </div>
        <button class="btn-primary" data-action="manual-scan">${icon("radar")} Rescan Watchlist</button>
      </div>

      <div class="table-wrap" style="overflow-x:auto;">
        <table style="width:100%; border-collapse:collapse; text-align:left;">
          <thead>
            <tr style="border-bottom:1px solid var(--border-subtle); height:38px; color:var(--text-muted); font-size:11px;">
              <th>ASSET & PAIR</th>
              <th>MARKET PRICE</th>
              <th>24H CHANGE</th>
              <th>TREND</th>
              <th>RSI (14)</th>
              <th>SETUP READINESS</th>
              <th>ACTION</th>
            </tr>
          </thead>
          <tbody>
            ${marketWatchlist.map((m) => `
              <tr style="border-bottom:1px solid var(--border-subtle); height:48px;">
                <td>
                  <strong style="color:#fff; font-size:13px;">${escapeHtml(m.symbol)}</strong>
                  <small style="display:block; color:var(--text-muted); font-size:10px;">${escapeHtml(m.name)}</small>
                </td>
                <td style="font-family:var(--font-mono); font-weight:700;">${m.price}</td>
                <td style="font-family:var(--font-mono); color:${m.change.startsWith('+') ? 'var(--neon-buy)' : 'var(--neon-sell)'};">
                  ${m.change}
                </td>
                <td><span style="color:#fff; font-size:11px;">${escapeHtml(m.trend)}</span></td>
                <td style="font-family:var(--font-mono); font-size:11px;">${m.rsi}</td>
                <td>
                  <span class="${m.status.includes('Active') ? 'badge-buy' : 'filter-pill'}">${m.status}</span>
                </td>
                <td>
                  <button class="btn-outline" style="height:28px; padding:0 8px; font-size:10px;" data-action="open-chart" data-asset="${m.symbol}">
                    ${icon("chart")} Chart
                  </button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

// 6. AI HUB — Full AI Suite Dashboard
function renderAIPage() {
  const tabs = [
    { id: "chat", label: "💬 AI Chat", icon: "messageCircle" },
    { id: "signals", label: "🎯 AI Signals", icon: "target" },
    { id: "sentiment", label: "📊 Sentiment", icon: "activity" },
    { id: "prediction", label: "📈 Prediction", icon: "trendingUp" },
    { id: "alerts", label: "🔔 Smart Alerts", icon: "alertTriangle" },
    { id: "summary", label: "📋 Summary", icon: "layers" },
  ];

  let tabContent = "";

  if (state.aiActiveTab === "chat") {
    tabContent = renderAIChatTab();
  } else if (state.aiActiveTab === "signals") {
    tabContent = renderAISignalsTab();
  } else if (state.aiActiveTab === "sentiment") {
    tabContent = renderAISentimentTab();
  } else if (state.aiActiveTab === "prediction") {
    tabContent = renderAIPredictionTab();
  } else if (state.aiActiveTab === "alerts") {
    tabContent = renderAIAlertsTab();
  } else if (state.aiActiveTab === "summary") {
    tabContent = renderAISummaryTab();
  }

  return `
    <section class="calculator-card" style="padding:0;">
      <div style="padding:20px 24px 10px;">
        <div class="ticker-badge">${icon("brain")} APEXPULSE AI ENGINE — FULL SUITE</div>
        <h1 style="font-family:var(--font-heading); font-size:24px; color:#fff; margin:8px 0 4px;">
          🤖 AI Trading Intelligence Hub
        </h1>
        <p style="color:var(--text-secondary); font-size:12px; margin-bottom:14px;">
          AI-powered signals, chatbot assistant, sentiment analysis, price predictions, smart alerts & market summaries — all in one place.
        </p>
      </div>

      <!-- AI Sub-Tabs -->
      <div class="ai-tabs-bar">
        ${tabs.map((t) => `
          <button class="ai-tab-btn ${state.aiActiveTab === t.id ? "active" : ""}" data-action="ai-tab" data-tab="${t.id}">
            ${t.label}
          </button>
        `).join("")}
      </div>

      <div class="ai-tab-content" style="padding:20px 24px;">
        ${tabContent}
      </div>
    </section>
  `;
}

// --- AI Chat Tab ---
function renderAIChatTab() {
  const msgs = state.aiChatMessages.map((m) => `
    <div class="ai-chat-msg ${m.role === "ai" ? "ai-msg" : "user-msg"}">
      <div class="ai-chat-avatar">${m.role === "ai" ? "🤖" : "👤"}</div>
      <div class="ai-chat-bubble">${escapeHtml(m.text)}</div>
    </div>
  `).join("");

  return `
    <div class="ai-chat-container">
      <div class="ai-chat-messages" id="ai-chat-messages">
        ${msgs}
      </div>
      <div class="ai-chat-input-bar">
        <input type="text" id="ai-chat-input" class="ai-chat-input" placeholder="Ask me about trading, patterns, risk, BTC, Gold..." autocomplete="off" />
        <button class="btn-primary" data-action="ai-send-chat" style="height:42px; padding:0 18px;">
          ${icon("send")} Send
        </button>
      </div>
    </div>
  `;
}

// --- AI Signals Tab ---
function renderAISignalsTab() {
  const assets = ["BTC/USD", "ETH/USD", "SOL/USD", "XAU/USD", "EUR/USD", "GBP/JPY", "NVDA", "TSLA", "NIFTY 50"];

  return `
    <div style="margin-bottom:14px; display:flex; justify-content:space-between; align-items:center;">
      <div>
        <h3 style="color:#fff; margin:0;">🎯 AI Pattern Detection & Signal Generator</h3>
        <p style="color:var(--text-muted); font-size:11px;">AI scans for chart patterns (Head & Shoulders, Double Top, FVG, Order Blocks) and generates 1:7 R:R signals</p>
      </div>
      <button class="btn-primary" data-action="ai-generate-all-signals">${icon("radar")} AI Scan All Assets</button>
    </div>
    <div class="signal-grid" id="ai-signals-grid">
      ${assets.map((asset) => {
        const sig = state.signals.find((s) => s.asset === asset);
        if (!sig) return "";
        const pattern = aiDetectPattern(asset, sig);
        return `
          <article class="signal-card ${pattern.type === "BUY" ? "buy-setup" : "sell-setup"}" style="border-left:3px solid ${pattern.type === "BUY" ? "#00f59b" : "#ff3366"};">
            <div class="signal-card-header">
              <div class="signal-asset-title">
                <div class="asset-title-copy">
                  <h4>${escapeHtml(asset)} <span class="${pattern.type === "BUY" ? "badge-buy" : "badge-sell"}">${pattern.type}</span></h4>
                  <span style="color:var(--neon-cyan); font-size:11px;">🧠 ${escapeHtml(pattern.pattern)}</span>
                </div>
              </div>
              <span class="badge-rr">1:${pattern.rrRatio} R:R</span>
            </div>
            <div class="rr-hero-banner">
              <div>
                <small>AI CONFIDENCE</small>
                <div style="font-size:15px; font-weight:800; color:${pattern.type === "BUY" ? "#00f59b" : "#ff3366"};">${pattern.winProbability}%</div>
              </div>
              <div style="text-align:right;">
                <small>PATTERN</small>
                <strong style="font-size:12px;">${escapeHtml(pattern.pattern)}</strong>
              </div>
            </div>
            <div class="price-levels-grid">
              <div class="price-level-item"><small>ENTRY</small><strong>${pattern.entry}</strong></div>
              <div class="price-level-item stop-loss"><small>STOP</small><strong>${pattern.stopLoss}</strong></div>
              <div class="price-level-item target-profit"><small>TARGET</small><strong>${pattern.target}</strong></div>
            </div>
            <div class="confluence-tags-wrap">
              ${pattern.confluences.slice(0, 4).map((c) => `<span class="confluence-tag">${escapeHtml(c)}</span>`).join("")}
            </div>
            <p style="font-size:10px; color:var(--text-muted); margin:6px 0 0; line-height:1.4;">${escapeHtml(pattern.aiReasoning)}</p>
          </article>
        `;
      }).join("")}
    </div>
  `;
}

// --- AI Sentiment Tab ---
function renderAISentimentTab() {
  const assets = ["BTC/USD", "ETH/USD", "SOL/USD", "XAU/USD", "EUR/USD", "GBP/JPY", "NVDA", "TSLA", "NIFTY 50"];

  return `
    <div style="margin-bottom:14px;">
      <h3 style="color:#fff; margin:0;">📊 AI Sentiment Analysis — Market Mood Scanner</h3>
      <p style="color:var(--text-muted); font-size:11px;">AI analyzes market drivers, institutional flows, and momentum to determine bullish/bearish sentiment</p>
    </div>
    <div class="signal-grid">
      ${assets.map((asset) => {
        const s = aiSentimentAnalysis(asset);
        return `
          <article class="signal-card" style="border-left:3px solid ${s.color};">
            <div class="signal-card-header">
              <h4 style="color:#fff;">${s.emoji} ${escapeHtml(asset)}</h4>
              <span class="badge-rr" style="background:${s.color}22; color:${s.color};">${s.sentiment}</span>
            </div>
            <div style="margin:10px 0;">
              <div style="background:var(--bg-elevated); border-radius:8px; height:12px; overflow:hidden;">
                <div style="background:${s.color}; height:100%; width:${s.score}%; border-radius:8px; transition:width 0.5s;"></div>
              </div>
              <div style="display:flex; justify-content:space-between; font-size:10px; color:var(--text-muted); margin-top:4px;">
                <span>🔴 Bearish</span>
                <span style="color:${s.color}; font-weight:700;">${s.score}/100</span>
                <span>Bullish 🟢</span>
              </div>
            </div>
            <div style="font-size:11px; color:var(--text-secondary); margin-bottom:8px;">
              <strong style="color:#fff;">Key Drivers:</strong> ${s.drivers.join(", ")}
            </div>
            <div style="font-size:11px;">
              <strong style="color:${s.color};">AI Recommendation: ${s.recommendation}</strong>
            </div>
            <div style="margin-top:8px;">
              ${s.newsHeadlines.map((h) => `<div style="font-size:10px; color:var(--text-muted); padding:3px 0; border-top:1px solid var(--border-subtle);">📰 ${escapeHtml(h)}</div>`).join("")}
            </div>
          </article>
        `;
      }).join("")}
    </div>
  `;
}

// --- AI Prediction Tab ---
function renderAIPredictionTab() {
  const assets = ["BTC/USD", "ETH/USD", "SOL/USD", "XAU/USD", "EUR/USD", "GBP/JPY", "NVDA", "TSLA"];

  return `
    <div style="margin-bottom:14px;">
      <h3 style="color:#fff; margin:0;">📈 AI Price Prediction — Next Candle Forecaster</h3>
      <p style="color:var(--text-muted); font-size:11px;">AI predicts next candle direction with confidence %. Based on volatility, trend momentum & pattern analysis.</p>
    </div>
    <div class="signal-grid">
      ${assets.map((asset) => {
        const sig = state.signals.find((s) => s.asset === asset);
        if (!sig) return "";
        const pred = aiPricePrediction(asset, sig.price, state.activeTimeframe);
        return `
          <article class="signal-card" style="border-left:3px solid ${pred.color};">
            <div class="signal-card-header">
              <h4 style="color:#fff;">${pred.emoji} ${escapeHtml(asset)}</h4>
              <span class="badge-rr" style="background:${pred.color}22; color:${pred.color};">${pred.direction} ${pred.changePercent}</span>
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:8px; margin:10px 0;">
              <div class="hero-stat-box">
                <span>Current</span>
                <strong style="color:#fff;">${pred.currentPrice}</strong>
              </div>
              <div class="hero-stat-box">
                <span>Predicted</span>
                <strong style="color:${pred.color};">${pred.predictedPrice}</strong>
              </div>
              <div class="hero-stat-box">
                <span>Confidence</span>
                <strong style="color:var(--neon-cyan);">${pred.confidence}</strong>
              </div>
            </div>
            <div style="display:flex; justify-content:space-between; font-size:11px; color:var(--text-muted);">
              <span>Low: ${pred.lowTarget}</span>
              <span>Timeframe: ${pred.timeframe}</span>
              <span>High: ${pred.highTarget}</span>
            </div>
          </article>
        `;
      }).join("")}
    </div>
  `;
}

// --- AI Smart Alerts Tab ---
function renderAIAlertsTab() {
  const alerts = getAlertsHistory();
  return `
    <div style="margin-bottom:14px; display:flex; justify-content:space-between; align-items:center;">
      <div>
        <h3 style="color:#fff; margin:0;">🔔 AI Smart Alerts — Unusual Activity Detector</h3>
        <p style="color:var(--text-muted); font-size:11px;">AI monitors volume spikes, breakouts, whale activity, liquidity sweeps & more</p>
      </div>
      <div style="display:flex; gap:8px;">
        <button class="btn-primary" data-action="ai-generate-alert">${icon("alertTriangle")} Generate Alert</button>
        <button class="btn-outline" data-action="ai-clear-alerts">${icon("cross")} Clear</button>
      </div>
    </div>
    ${alerts.length === 0 ? '<div style="text-align:center; color:var(--text-muted); padding:40px;">No alerts yet. Click "Generate Alert" to simulate AI monitoring.</div>' : ""}
    <div class="ai-alerts-list">
      ${alerts.map((a) => `
        <div class="ai-alert-item" style="border-left:3px solid ${a.color};">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <strong style="color:${a.color}; font-size:13px;">${a.title}</strong>
            <span style="font-size:10px; color:var(--text-muted);">${a.timestamp} · ${escapeHtml(a.asset)}</span>
          </div>
          <p style="font-size:11px; color:var(--text-secondary); margin:6px 0 0; line-height:1.5;">${escapeHtml(a.details)}</p>
          <div style="margin-top:6px;">
            <span class="confluence-tag" style="font-size:9px;">Severity: ${a.severity.toUpperCase()}</span>
            ${a.actionable ? '<span class="badge-buy" style="font-size:9px;">ACTIONABLE</span>' : ""}
          </div>
        </div>
      `).join("")}
    </div>
  `;
}

// --- AI Market Summary Tab ---
function renderAISummaryTab() {
  const summary = aiMarketSummary(state.signals, marketWatchlist);
  return `
    <div style="margin-bottom:14px;">
      <h3 style="color:#fff; margin:0;">📋 AI Daily Market Briefing</h3>
      <p style="color:var(--text-muted); font-size:11px;">Complete AI-generated market overview with top picks, session info & RSI alerts</p>
    </div>

    <div style="display:grid; grid-template-columns: repeat(4, 1fr); gap:14px; margin-bottom:20px;">
      <div class="hero-stat-box">
        <span>Overall Sentiment</span>
        <strong style="color:${summary.overallSentiment === "BULLISH" ? "#00f59b" : summary.overallSentiment === "BEARISH" ? "#ff3366" : "#ffd700"};">
          ${summary.sentimentEmoji} ${summary.overallSentiment}
        </strong>
      </div>
      <div class="hero-stat-box">
        <span>Active Session</span>
        <strong style="color:#fff; font-size:11px;">${summary.activeSession}</strong>
      </div>
      <div class="hero-stat-box">
        <span>Bullish / Bearish</span>
        <strong><span style="color:#00f59b;">${summary.bullishCount}</span> / <span style="color:#ff3366;">${summary.bearishCount}</span></strong>
      </div>
      <div class="hero-stat-box">
        <span>Active Signals</span>
        <strong style="color:var(--neon-cyan);">${summary.activeSignals} / ${summary.totalSignals}</strong>
      </div>
    </div>

    <div class="ai-summary-briefing">
      <pre style="white-space:pre-wrap; font-family:var(--font-mono); font-size:12px; color:var(--text-secondary); line-height:1.7; background:var(--bg-elevated); padding:20px; border-radius:12px; border:1px solid var(--border-subtle);">${escapeHtml(summary.briefing)}</pre>
    </div>

    ${summary.rsiAlerts.overbought.length ? `
      <div style="margin-top:14px; padding:12px; background:#ff336610; border:1px solid #ff336640; border-radius:8px;">
        <strong style="color:#ff3366;">⚠️ Overbought (RSI > 70):</strong>
        <span style="color:var(--text-secondary);"> ${summary.rsiAlerts.overbought.join(", ")}</span>
      </div>
    ` : ""}

    ${summary.rsiAlerts.oversold.length ? `
      <div style="margin-top:10px; padding:12px; background:#00f59b10; border:1px solid #00f59b40; border-radius:8px;">
        <strong style="color:#00f59b;">💡 Oversold (RSI < 30):</strong>
        <span style="color:var(--text-secondary);"> ${summary.rsiAlerts.oversold.join(", ")}</span>
      </div>
    ` : ""}
  `;
}

// --- MAIN RENDER LOOP ---
function render() {
  if (activeGlobeDispose) {
    try { activeGlobeDispose.dispose(); } catch {}
    activeGlobeDispose = null;
  }

  const tickerItems = state.signals.slice(0, 8).map((s) => `
    <span class="ticker-item">
      <strong>${s.asset}</strong>
      <span class="${s.type === 'BUY' ? 'tag-buy' : 'tag-sell'}">${s.type}</span>
      <span class="tag-rr">1:${s.rrRatio}</span>
      <span style="color:#7886a0;">@ ${s.entry}</span>
    </span>
  `).join("");

  const page = state.activeNav === "Terminal" ? renderTerminalPage()
    : state.activeNav === "Globe" ? renderGlobePage()
      : state.activeNav === "Calculator" ? renderCalculatorPage()
        : state.activeNav === "Screener" ? renderScreenerPage()
          : renderRadarPage();

  document.querySelector("#app").innerHTML = `
    <div class="app-shell">
      <!-- Sidebar -->
      <aside class="sidebar">
        <a class="brand" href="#">
          <div class="brand-symbol">▲</div>
          <div class="brand-copy">
            <strong>Apex<span>Pulse</span></strong>
            <small>1:7 R:R Identifier Pro</small>
          </div>
        </a>

        <!-- Audio Alert Switch (Mute / Unmute) -->
        <div class="sound-toggle-bar">
          <span class="sound-toggle-label">
            ${icon(state.soundEnabled ? "volume" : "volumeMute")} Sound Alert
          </span>
          <button class="toggle-switch-btn ${state.soundEnabled ? "active" : "muted"}" data-action="toggle-sound">
            ${state.soundEnabled ? "🔊 ON" : "🔇 MUTED"}
          </button>
        </div>

        <div class="nav-section-label">MARKET NAVIGATION</div>
        <nav class="main-nav">${navMarkup()}</nav>

        <div class="sidebar-bottom">
          <div class="desktop-notify-card">
            <strong>${icon("bell")} Desktop Alert System</strong>
            <p>Get instant popups on your desktop the moment a 1:7 setup is identified.</p>
            <button class="desktop-alert-enable-btn" data-action="enable-desktop-alerts">
              ${state.desktopNotifyGranted ? "✓ Alerts Active" : "Enable Desktop Alerts"}
            </button>
          </div>
        </div>
      </aside>

      <!-- Main Terminal -->
      <main class="main-content">
        <!-- Live Alert Ticker -->
        <div class="alert-ticker-bar">
          <div class="ticker-badge"><span class="live-dot"></span> LIVE SIGNALS</div>
          <div class="ticker-stream">${tickerItems} ${tickerItems}</div>
        </div>

        <!-- Topbar -->
        <header class="topbar">
          <div class="topbar-left">
            <span class="market-session-pill"><span class="live-dot"></span> London / NY Session Overlap</span>

            <!-- Master Sound & Auto-Scan Pills -->
            <button class="topbar-pill-btn ${state.soundEnabled ? 'sound-on' : 'sound-muted'}" data-action="toggle-sound" title="Toggle Audio Alarms">
              ${icon(state.soundEnabled ? "volume" : "volumeMute")}
              <span>${state.soundEnabled ? "Sound: ON" : "Sound: MUTED (OFF)"}</span>
            </button>

            <button class="topbar-pill-btn ${state.autoScanEnabled ? 'scan-live' : 'scan-paused'}" data-action="toggle-auto-scan" title="Toggle Auto-Scan Timer">
              ${icon("radar")}
              <span>${state.autoScanEnabled ? "Auto-Scan: ACTIVE" : "Auto-Scan: PAUSED"}</span>
            </button>
          </div>

          <div class="topbar-actions">
            <label class="search-box">
              ${icon("search")}
              <input id="search-input" type="search" placeholder="Search Forex pair or Stock..." value="${escapeHtml(state.searchQuery)}">
              <kbd>⌘ K</kbd>
            </label>
            <button class="icon-btn" data-action="manual-scan" title="Trigger Instant Scan">${icon("radar")}</button>
          </div>
        </header>

        <div class="page-content">${page}</div>
      </main>

      <div id="toast-root"></div>
    </div>
  `;

  // Attach 3D Globe if element exists
  const heroGlobeEl = document.querySelector("#hero-globe-mount");
  if (heroGlobeEl) {
    activeGlobeDispose = initMarketGlobe(heroGlobeEl, state.signals);
  }

  const fullGlobeEl = document.querySelector("#full-globe-mount");
  if (fullGlobeEl) {
    activeGlobeDispose = initMarketGlobe(fullGlobeEl, state.signals);
  }

  // Mount Official Real-Time TradingView Terminal (matches Delta Exchange India 100%)
  if (state.activeNav === "Terminal") {
    mountTradingView("tradingview-terminal-container", state.activeChartAsset, state.activeTimeframe);
  }
}

function toast(msg) {
  const root = document.querySelector("#toast-root");
  if (!root) return;
  root.innerHTML = `<div class="toast">${icon("sparkles")}<span>${escapeHtml(msg)}</span></div>`;
  window.setTimeout(() => { if (root.firstElementChild) root.innerHTML = ""; }, 3200);
}

// --- EVENT LISTENERS ---
document.querySelector("#app").addEventListener("click", async (e) => {
  const target = e.target.closest("button, [data-action], [data-nav]");
  if (!target) return;

  // Navigation
  if (target.dataset.nav) {
    state.activeNav = target.dataset.nav;
    render();
    return;
  }

  const action = target.dataset.action;

  // Toggle Sound (Audio & Alarm)
  if (action === "toggle-sound") {
    state.soundEnabled = !state.soundEnabled;
    localStorage.setItem("apexpulse_sound_enabled", String(state.soundEnabled));

    if (!state.soundEnabled) {
      if (audioCtx && audioCtx.state === "running") {
        audioCtx.suspend().catch(() => {});
      }
      toast("🔇 All audio chimes and notification alarms MUTED.");
    } else {
      toast("🔊 Audio alarms & chimes enabled.");
      playAlertSound("buy");
    }
    render();
    return;
  }

  // Toggle Auto-Scan (Pause automated pop-ups & alarms)
  if (action === "toggle-auto-scan") {
    state.autoScanEnabled = !state.autoScanEnabled;
    localStorage.setItem("apexpulse_auto_scan", String(state.autoScanEnabled));
    toast(state.autoScanEnabled ? "⚡ Auto-Scan activated: live alerts enabled." : "⏸️ Auto-Scan PAUSED. No background alarms or popups.");
    render();
    return;
  }

  // Quick Switch Chart from Delta Exchange Quick-Bar
  if (action === "quick-switch-chart") {
    state.activeChartAsset = target.dataset.asset;
    render();
    return;
  }

  // Copy 1:7 Order Levels to Clipboard
  if (action === "copy-order-levels") {
    const sig = state.signals.find((s) => s.asset === target.dataset.asset) || state.signals[0];
    const text = `ApexPulse 1:${sig.rrRatio} Trade Setup:\nAsset: ${sig.asset} (${sig.type})\nEntry: ${sig.entry}\nStop Loss: ${sig.stopLoss}\nTake Profit: ${sig.target}\nRisk:Reward: 1:${sig.rrRatio}`;
    navigator.clipboard.writeText(text).then(() => {
      toast("✓ 1:7 Order parameters copied! Ready to paste into Delta Exchange India.");
    }).catch(() => {
      toast(`Copied: Entry ${sig.entry} | SL ${sig.stopLoss} | TP ${sig.target}`);
    });
    return;
  }

  // Timeframe selector on chart
  if (action === "set-timeframe") {
    state.activeTimeframe = target.dataset.tf;
    render();
    return;
  }

  // Desktop notifications request
  if (action === "enable-desktop-alerts") {
    await requestNotificationAccess();
    return;
  }

  // Manual Scan
  if (action === "manual-scan") {
    toast("Scanning Delta Exchange, Forex pairs & Global Stocks for 1:7 setups...");
    setTimeout(() => {
      discoverNewSetup();
    }, 500);
    return;
  }

  // Filter Pills
  if (action === "set-market-filter") {
    state.marketFilter = target.dataset.val;
    render();
    return;
  }
  if (action === "set-type-filter") {
    state.typeFilter = target.dataset.val;
    render();
    return;
  }

  // Open Chart
  if (action === "open-chart") {
    state.activeChartAsset = target.dataset.asset;
    state.activeNav = "Terminal";
    render();
    return;
  }

  // Quick Calc
  if (action === "quick-calc") {
    state.calcInput.asset = target.dataset.asset;
    state.activeNav = "Calculator";
    render();
    return;
  }

  // Reset 3D Globe
  if (action === "reset-3d-globe") {
    if (activeGlobeDispose && activeGlobeDispose.resetCamera) {
      activeGlobeDispose.resetCamera();
    }
  }
});

// Dropdowns & Inputs
document.querySelector("#app").addEventListener("change", (e) => {
  if (e.target.id === "chart-asset-select") {
    state.activeChartAsset = e.target.value;
    render();
  }
  if (e.target.id === "calc-asset-select") {
    state.calcInput.asset = e.target.value;
    render();
  }
});

document.querySelector("#app").addEventListener("input", (e) => {
  if (e.target.id === "search-input") {
    state.searchQuery = e.target.value;
    render();
    const input = document.querySelector("#search-input");
    if (input) {
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }
  }
  if (e.target.closest("#calc-form")) {
    const formData = new FormData(document.querySelector("#calc-form"));
    state.calcInput.balance = Number(formData.get("balance")) || 10000;
    state.calcInput.riskPercent = Number(formData.get("riskPercent")) || 1.0;
    render();
  }
});

// Keyboard shortcuts
document.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    document.querySelector("#search-input")?.focus();
  }
});

// Initialize & Launch Market Streamer
render();
startMarketStream();
