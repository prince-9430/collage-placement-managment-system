/**
 * ApexPulse Pro — Glitch-Free Institutional Candlestick Chart Engine
 * Features:
 * - Deterministic, persistent candle history per asset & timeframe (NEVER jumps or randomly flickers)
 * - TradingView-style 1:7 Risk-to-Reward Position Box overlay (Target, Entry, Stop Loss)
 * - EMA 20 & EMA 50 trend indicators + Volume histogram
 * - Interactive Mouse Crosshair HUD (Open, High, Low, Close, Volume, PnL)
 * - In-place smooth micro-tick price updates without full-DOM re-renders
 * - High-DPI (Retina / Windows scaling) crisp canvas rendering
 */

// Persistent candle cache: Map<`${asset}_${timeframe}`, Candle[]>
const candleCache = new Map();

// Deterministic Pseudo-Random Generator (LCG) based on string seed
function createSeededRandom(seedStr) {
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed << 5) - seed + seedStr.charCodeAt(i);
    seed |= 0;
  }
  let s = Math.abs(seed) % 2147483647;
  if (s === 0) s = 123456789;
  return function () {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// Calculate Exponential Moving Average (EMA)
function calculateEMA(candles, period) {
  const k = 2 / (period + 1);
  let ema = candles[0]?.close || 0;
  const result = [];
  for (let i = 0; i < candles.length; i++) {
    if (i === 0) {
      ema = candles[0].close;
    } else {
      ema = candles[i].close * k + ema * (1 - k);
    }
    result.push(ema);
  }
  return result;
}

// Get or generate realistic, continuous historical candles for an asset & timeframe
export function getCandlesForAsset(asset, timeframe = "15M", basePrice = 2642, count = 55) {
  const key = `${asset}_${timeframe}`;
  if (candleCache.has(key)) {
    return candleCache.get(key);
  }

  const rand = createSeededRandom(key);
  const candles = [];
  const now = Date.now();
  const tfMinutes = timeframe === "1M" ? 1 : timeframe === "5M" ? 5 : timeframe === "15M" ? 15 : timeframe === "1H" ? 60 : timeframe === "4H" ? 240 : 1440;
  const intervalMs = tfMinutes * 60 * 1000;

  // Volatility percentage per candle based on asset
  const isForex = asset.includes("/") && !asset.includes("BTC");
  const isCrypto = asset.includes("BTC");
  const volPct = isCrypto ? 0.004 : isForex ? 0.0012 : 0.0025;

  let currentPrice = basePrice * (0.975 + rand() * 0.015);

  for (let i = 0; i < count; i++) {
    const candleTime = new Date(now - (count - 1 - i) * intervalMs);
    const timeLabel = tfMinutes >= 1440
      ? candleTime.toLocaleDateString("en-US", { month: "short", day: "numeric" })
      : candleTime.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false });

    // Directional bias: last 15 candles consolidate or trend towards basePrice
    const bias = i > count - 15 ? (basePrice > currentPrice ? 0.58 : 0.42) : 0.5;
    const isUp = rand() < bias;
    const change = currentPrice * volPct * (0.3 + rand() * 1.4) * (isUp ? 1 : -0.92);

    const open = Number(currentPrice.toFixed(basePrice > 500 ? 2 : 4));
    let close = Number((currentPrice + change).toFixed(basePrice > 500 ? 2 : 4));

    // Ensure final candle closes right near basePrice
    if (i === count - 1) {
      close = basePrice;
    }

    const highExtra = Math.abs(change) * (0.2 + rand() * 0.8);
    const lowExtra = Math.abs(change) * (0.2 + rand() * 0.8);
    const high = Number((Math.max(open, close) + highExtra).toFixed(basePrice > 500 ? 2 : 4));
    const low = Number((Math.min(open, close) - lowExtra).toFixed(basePrice > 500 ? 2 : 4));
    const volume = Math.floor(800 + rand() * 6500 * (Math.abs(change) / (currentPrice * volPct + 0.0001)));

    candles.push({ time: timeLabel, open, high, low, close, volume });
    currentPrice = close;
  }

  // Calculate and attach EMA 20 and EMA 50
  const ema20s = calculateEMA(candles, 20);
  const ema50s = calculateEMA(candles, 50);
  candles.forEach((c, idx) => {
    c.ema20 = ema20s[idx];
    c.ema50 = ema50s[idx];
  });

  candleCache.set(key, candles);
  return candles;
}

// Active Chart State Controller
class ChartController {
  constructor() {
    this.canvas = null;
    this.container = null;
    this.ctx = null;
    this.signal = null;
    this.timeframe = "15M";
    this.crosshair = null; // { x, y, candle }
    this.boundMouseMove = this.onMouseMove.bind(this);
    this.boundMouseLeave = this.onMouseLeave.bind(this);
    this.boundResize = this.onResize.bind(this);
    this.resizeObserver = null;
  }

  attach(canvasElement, signal, timeframe = "15M") {
    this.detach();

    this.canvas = canvasElement;
    this.container = canvasElement.parentElement;
    this.ctx = this.canvas.getContext("2d");
    this.signal = signal;
    this.timeframe = timeframe;

    this.container.addEventListener("mousemove", this.boundMouseMove);
    this.container.addEventListener("mouseleave", this.boundMouseLeave);
    window.addEventListener("resize", this.boundResize);

    if (window.ResizeObserver && this.container) {
      this.resizeObserver = new ResizeObserver(() => this.render());
      this.resizeObserver.observe(this.container);
    }

    this.render();
  }

  detach() {
    if (this.container) {
      this.container.removeEventListener("mousemove", this.boundMouseMove);
      this.container.removeEventListener("mouseleave", this.boundMouseLeave);
    }
    window.removeEventListener("resize", this.boundResize);
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    this.crosshair = null;
  }

  setTimeframe(newTimeframe) {
    this.timeframe = newTimeframe;
    this.render();
  }

  setSignal(signal) {
    this.signal = signal;
    this.render();
  }

  // Update only the latest candle when micro-tick arrives (smooth, zero glitch)
  updateLiveTick(asset, price) {
    if (!this.signal || this.signal.asset !== asset) return;
    const key = `${asset}_${this.timeframe}`;
    const candles = candleCache.get(key);
    if (!candles || candles.length === 0) return;

    const last = candles[candles.length - 1];
    last.close = price;
    last.high = Math.max(last.high, price);
    last.low = Math.min(last.low, price);

    // Refresh EMA for the last candle
    const k20 = 2 / 21;
    const k50 = 2 / 51;
    const prevEma20 = candles[candles.length - 2]?.ema20 || last.close;
    const prevEma50 = candles[candles.length - 2]?.ema50 || last.close;
    last.ema20 = price * k20 + prevEma20 * (1 - k20);
    last.ema50 = price * k50 + prevEma50 * (1 - k50);

    this.render();
  }

  onResize() {
    this.render();
  }

  onMouseMove(e) {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const candles = getCandlesForAsset(this.signal.asset, this.timeframe, this.signal.price);
    const padLeft = 14;
    const padRight = 75;
    const plotWidth = rect.width - padLeft - padRight;
    const candleSlotW = plotWidth / candles.length;

    const index = Math.floor((x - padLeft) / candleSlotW);
    const clampedIndex = Math.max(0, Math.min(candles.length - 1, index));
    const hoveredCandle = candles[clampedIndex];

    this.crosshair = {
      x,
      y,
      candle: hoveredCandle,
      candleX: padLeft + clampedIndex * candleSlotW + candleSlotW / 2,
    };

    this.render();
    this.updateHud(hoveredCandle);
  }

  onMouseLeave() {
    this.crosshair = null;
    this.render();
    const candles = getCandlesForAsset(this.signal.asset, this.timeframe, this.signal.price);
    const last = candles[candles.length - 1];
    this.updateHud(last);
  }

  updateHud(c) {
    if (!c) return;
    const hud = document.querySelector("#chart-live-hud");
    if (!hud) return;

    const isUp = c.close >= c.open;
    const change = c.close - c.open;
    const changePct = ((change / c.open) * 100).toFixed(2);
    const color = isUp ? "#00f59b" : "#ff3366";

    hud.innerHTML = `
      <div style="display:flex; gap:16px; align-items:center; flex-wrap:wrap; font-family:var(--font-mono); font-size:11px;">
        <span style="color:#7886a0;">TIME: <strong style="color:#fff;">${c.time}</strong></span>
        <span>O: <strong style="color:#fff;">${c.open}</strong></span>
        <span>H: <strong style="color:#00f59b;">${c.high}</strong></span>
        <span>L: <strong style="color:#ff3366;">${c.low}</strong></span>
        <span>C: <strong style="color:${color};">${c.close}</strong></span>
        <span>CHG: <strong style="color:${color};">${change >= 0 ? "+" : ""}${changePct}%</strong></span>
        <span style="color:#7886a0;">VOL: <strong style="color:#fff;">${c.volume.toLocaleString()}</strong></span>
        <span style="color:#00e5ff;">EMA20: ${c.ema20 ? c.ema20.toFixed(2) : "--"}</span>
        <span style="color:#ff9100;">EMA50: ${c.ema50 ? c.ema50.toFixed(2) : "--"}</span>
      </div>
    `;
  }

  render() {
    if (!this.canvas || !this.container || !this.signal) return;
    const ctx = this.ctx;

    // Retina & High-DPI Resolution Handling
    const dpr = window.devicePixelRatio || 1;
    const displayWidth = this.container.clientWidth || 800;
    const displayHeight = this.container.clientHeight || 440;

    this.canvas.width = Math.floor(displayWidth * dpr);
    this.canvas.height = Math.floor(displayHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const w = displayWidth;
    const h = displayHeight;

    // Background fill
    ctx.fillStyle = "#080b12";
    ctx.fillRect(0, 0, w, h);

    const candles = getCandlesForAsset(this.signal.asset, this.timeframe, this.signal.price);
    if (!candles || candles.length === 0) return;

    // Plot Dimensions
    const padTop = 26;
    const padBottom = 34;
    const padLeft = 14;
    const padRight = 75;
    const plotW = w - padLeft - padRight;
    const plotH = h - padTop - padBottom;
    const volumeHeight = plotH * 0.22;
    const pricePlotH = plotH - volumeHeight - 8;

    // Price Scale Bounds
    let minP = Math.min(...candles.map((c) => c.low));
    let maxP = Math.max(...candles.map((c) => c.high));

    if (this.signal) {
      minP = Math.min(minP, this.signal.stopLoss, this.signal.target, this.signal.entry);
      maxP = Math.max(maxP, this.signal.stopLoss, this.signal.target, this.signal.entry);
    }
    const padding = (maxP - minP) * 0.08 || 1;
    minP -= padding;
    maxP += padding;

    const toY = (val) => padTop + pricePlotH - ((val - minP) / (maxP - minP)) * pricePlotH;
    const toPrice = (y) => maxP - ((y - padTop) / pricePlotH) * (maxP - minP);

    // 1. Horizontal Grid Lines & Price Axis Labels
    const gridCount = 6;
    ctx.strokeStyle = "#131a28";
    ctx.lineWidth = 1;
    ctx.font = "10px 'JetBrains Mono', monospace";
    ctx.fillStyle = "#485675";

    for (let i = 0; i <= gridCount; i++) {
      const y = padTop + (pricePlotH / gridCount) * i;
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(w - padRight, y);
      ctx.stroke();

      const priceVal = maxP - (i / gridCount) * (maxP - minP);
      ctx.fillText(priceVal.toFixed(this.signal.price > 500 ? 1 : 4), w - padRight + 8, y + 3);
    }

    // 2. Vertical Grid Lines & Time Axis Labels
    const timeStep = Math.max(4, Math.floor(candles.length / 7));
    const candleSlotW = plotW / candles.length;

    candles.forEach((c, i) => {
      if (i % timeStep === 0) {
        const x = padLeft + i * candleSlotW + candleSlotW / 2;
        ctx.strokeStyle = "#101622";
        ctx.beginPath();
        ctx.moveTo(x, padTop);
        ctx.lineTo(x, padTop + plotH);
        ctx.stroke();

        ctx.fillStyle = "#485675";
        ctx.fillText(c.time, x - 14, h - 12);
      }
    });

    // 3. Volume Histogram (Bottom 22%)
    const maxVol = Math.max(...candles.map((c) => c.volume)) || 1;
    const volBaseY = padTop + plotH;

    candles.forEach((c, i) => {
      const x = padLeft + i * candleSlotW + 1;
      const barW = Math.max(2, candleSlotW - 2);
      const barH = (c.volume / maxVol) * volumeHeight;
      const isUp = c.close >= c.open;

      ctx.fillStyle = isUp ? "rgba(0, 245, 155, 0.22)" : "rgba(255, 51, 102, 0.22)";
      ctx.fillRect(x, volBaseY - barH, barW, barH);
    });

    // 4. EMA 20 (Cyan) and EMA 50 (Orange) Trend Lines
    const drawLine = (prop, strokeColor) => {
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      let started = false;
      candles.forEach((c, i) => {
        if (!c[prop]) return;
        const x = padLeft + i * candleSlotW + candleSlotW / 2;
        const y = toY(c[prop]);
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
      });
      ctx.stroke();
    };

    drawLine("ema20", "#00e5ff");
    drawLine("ema50", "#ff9100");

    // 5. Candlesticks
    const candleWidth = Math.max(3, candleSlotW - 3);

    candles.forEach((c, i) => {
      const x = padLeft + i * candleSlotW + (candleSlotW - candleWidth) / 2;
      const isGreen = c.close >= c.open;
      const color = isGreen ? "#00f59b" : "#ff3366";

      // Wick
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x + candleWidth / 2, toY(c.high));
      ctx.lineTo(x + candleWidth / 2, toY(c.low));
      ctx.stroke();

      // Candle Body
      ctx.fillStyle = color;
      const bodyTop = toY(Math.max(c.open, c.close));
      const bodyH = Math.max(2, Math.abs(toY(c.open) - toY(c.close)));
      ctx.fillRect(x, bodyTop, candleWidth, bodyH);
    });

    // 6. TRADINGVIEW-STYLE 1:7 RISK TO REWARD POSITION BOX OVERLAY
    if (this.signal) {
      const sig = this.signal;
      const isLong = sig.type === "BUY";
      const entryY = toY(sig.entry);
      const stopY = toY(sig.stopLoss);
      const targetY = toY(sig.target);

      const boxStartX = padLeft + plotW * 0.42;
      const boxW = plotW * 0.56;

      // Profit Zone (Green 7R Target)
      const profitTop = Math.min(entryY, targetY);
      const profitH = Math.max(4, Math.abs(targetY - entryY));
      ctx.fillStyle = "rgba(0, 245, 155, 0.14)";
      ctx.strokeStyle = "rgba(0, 245, 155, 0.75)";
      ctx.lineWidth = 1.5;
      ctx.fillRect(boxStartX, profitTop, boxW, profitH);
      ctx.strokeRect(boxStartX, profitTop, boxW, profitH);

      // Invalidation Zone (Red 1R Stop Loss)
      const riskTop = Math.min(entryY, stopY);
      const riskH = Math.max(4, Math.abs(stopY - entryY));
      ctx.fillStyle = "rgba(255, 51, 102, 0.16)";
      ctx.strokeStyle = "rgba(255, 51, 102, 0.75)";
      ctx.lineWidth = 1.5;
      ctx.fillRect(boxStartX, riskTop, boxW, riskH);
      ctx.strokeRect(boxStartX, riskTop, boxW, riskH);

      // Entry Horizontal Dashed Line
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.8;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(padLeft, entryY);
      ctx.lineTo(w - padRight, entryY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Entry Price Badge on Axis
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(w - padRight + 2, entryY - 9, 68, 18);
      ctx.fillStyle = "#060910";
      ctx.font = "bold 10px 'JetBrains Mono', monospace";
      ctx.fillText(sig.entry.toFixed(sig.entry > 500 ? 1 : 4), w - padRight + 6, entryY + 4);

      // Target Price Badge on Axis
      ctx.fillStyle = "#00f59b";
      ctx.fillRect(w - padRight + 2, targetY - 9, 68, 18);
      ctx.fillStyle = "#060910";
      ctx.fillText(sig.target.toFixed(sig.target > 500 ? 1 : 4), w - padRight + 6, targetY + 4);

      // Stop Loss Price Badge on Axis
      ctx.fillStyle = "#ff3366";
      ctx.fillRect(w - padRight + 2, stopY - 9, 68, 18);
      ctx.fillStyle = "#ffffff";
      ctx.fillText(sig.stopLoss.toFixed(sig.stopLoss > 500 ? 1 : 4), w - padRight + 6, stopY + 4);

      // In-Chart Overlay Text Tags
      ctx.font = "bold 11px 'JetBrains Mono', monospace";

      // Target tag
      ctx.fillStyle = "#00f59b";
      const targetTagY = isLong ? profitTop + 16 : profitTop + profitH - 8;
      ctx.fillText(`🎯 1:${sig.rrRatio} TARGET TP (+7R Gain): ${sig.target}`, boxStartX + 10, targetTagY);

      // Stop Loss tag
      ctx.fillStyle = "#ff3366";
      const stopTagY = isLong ? riskTop + riskH - 8 : riskTop + 16;
      ctx.fillText(`🛑 INVALIDATION SL (-1R Risk): ${sig.stopLoss}`, boxStartX + 10, stopTagY);

      // Entry label
      ctx.fillStyle = "#ffffff";
      ctx.fillText(`ENTRY: ${sig.entry}`, boxStartX + 10, entryY - 6);
    }

    // 7. Interactive Crosshair Lines & Cursor Badges
    if (this.crosshair) {
      const { x, y, candleX } = this.crosshair;

      ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);

      // Vertical line through candle
      ctx.beginPath();
      ctx.moveTo(candleX, padTop);
      ctx.lineTo(candleX, padTop + plotH);
      ctx.stroke();

      // Horizontal line at cursor
      if (y >= padTop && y <= padTop + pricePlotH) {
        ctx.beginPath();
        ctx.moveTo(padLeft, y);
        ctx.lineTo(w - padRight, y);
        ctx.stroke();

        // Price badge at cursor Y
        const curPrice = toPrice(y);
        ctx.setLineDash([]);
        ctx.fillStyle = "#ffd15c";
        ctx.fillRect(w - padRight + 2, y - 9, 68, 18);
        ctx.fillStyle = "#080b12";
        ctx.font = "bold 10px 'JetBrains Mono', monospace";
        ctx.fillText(curPrice.toFixed(this.signal.price > 500 ? 1 : 4), w - padRight + 6, y + 4);
      }
      ctx.setLineDash([]);
    }
  }
}

// Export singleton instance
export const chartController = new ChartController();
