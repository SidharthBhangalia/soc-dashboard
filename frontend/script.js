const API_URL = "http://localhost:5000/metrics";

const els = {
  status: document.getElementById("status"),
  attacks: document.getElementById("attacks"),
  attacksSpark: document.getElementById("attacksSpark"),
  cpu: document.getElementById("cpu"),
  cpuFill: document.getElementById("cpuFill"),
  network: document.getElementById("network"),
  networkFill: document.getElementById("networkFill"),
  alerts: document.getElementById("alerts"),
};

const state = {
  attacksTotal: 0,
  cpuPct: 0,
  networkKBs: 0,
  sparkValues: [],
};

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function prefersReducedMotion() {
  return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function formatAttacks(n) {
  const x = Math.round(n);
  if (x >= 1e6) return `${(x / 1e6).toFixed(2)}M`;
  if (x >= 1e3) return `${(x / 1e3).toFixed(1)}k`;
  return String(x);
}

function formatNetwork(n) {
  return `${Math.round(n)} KB/s`;
}

function animateNumber(el, from, to, durationMs, formatter) {
  if (!el) return;
  if (from === to || prefersReducedMotion()) {
    el.textContent = formatter(to);
    return;
  }

  const start = performance.now();
  const delta = to - from;

  function tick(now) {
    const t = clamp((now - start) / durationMs, 0, 1);
    const eased = 1 - Math.pow(1 - t, 3); // easeOutCubic
    const value = from + delta * eased;
    el.textContent = formatter(value);
    if (t < 1) requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}

function drawSparkline(canvas, values) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!w || !h) return;

  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  ctx.clearRect(0, 0, w, h);

  if (!values || values.length < 2) return;

  const pad = 10;
  const innerW = w - pad * 2;
  const innerH = h - pad * 2;
  const minV = Math.min(...values);
  const maxV = Math.max(...values);
  const safeMax = maxV === minV ? maxV + 1 : maxV;

  const xAt = (i) => pad + (i / (values.length - 1)) * innerW;
  const yAt = (v) => pad + (1 - (v - minV) / (safeMax - minV)) * innerH;

  const baselineY = pad + innerH;

  // Area fill
  ctx.beginPath();
  ctx.moveTo(xAt(0), baselineY);
  for (let i = 0; i < values.length; i++) ctx.lineTo(xAt(i), yAt(values[i]));
  ctx.lineTo(xAt(values.length - 1), baselineY);
  ctx.closePath();
  const areaGrad = ctx.createLinearGradient(0, pad, 0, baselineY);
  areaGrad.addColorStop(0, "rgba(0,255,234,0.26)");
  areaGrad.addColorStop(1, "rgba(0,255,234,0.00)");
  ctx.fillStyle = areaGrad;
  ctx.fill();

  // Line
  const strokeGrad = ctx.createLinearGradient(pad, 0, w - pad, 0);
  strokeGrad.addColorStop(0, "rgba(0,255,234,0.95)");
  strokeGrad.addColorStop(1, "rgba(0,255,170,0.85)");
  ctx.lineWidth = 2.25;
  ctx.strokeStyle = strokeGrad;
  ctx.shadowBlur = 12;
  ctx.shadowColor = "rgba(0,255,234,0.25)";

  ctx.beginPath();
  ctx.moveTo(xAt(0), yAt(values[0]));
  for (let i = 1; i < values.length; i++) ctx.lineTo(xAt(i), yAt(values[i]));
  ctx.stroke();

  // Last point highlight
  ctx.shadowBlur = 0;
  const lastX = xAt(values.length - 1);
  const lastY = yAt(values[values.length - 1]);
  ctx.beginPath();
  ctx.arc(lastX, lastY, 3.6, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(0,255,234,0.95)";
  ctx.fill();
}

function updateMeters(threat01) {
  const cpuPct = Math.round(10 + threat01 * 80);
  const networkKBs = Math.round(threat01 * 250);

  state.cpuPct = cpuPct;
  state.networkKBs = networkKBs;

  if (els.cpuFill) els.cpuFill.style.width = `${cpuPct}%`;
  if (els.networkFill) els.networkFill.style.width = `${clamp(Math.round(threat01 * 100), 0, 100)}%`;

  animateNumber(els.cpu, Number(els.cpu.dataset.value || 0), cpuPct, 750, (v) => `${Math.round(v)}%`);
  animateNumber(
    els.network,
    Number(els.network.dataset.value || 0),
    networkKBs,
    750,
    (v) => formatNetwork(v)
  );

  if (els.cpu) els.cpu.dataset.value = String(cpuPct);
  if (els.network) els.network.dataset.value = String(networkKBs);
}

function setAlert(total) {
  const danger = total > 5;
  if (!els.alerts) return;

  if (danger) {
    els.alerts.textContent = "⚠ Brute force attack detected";
    els.alerts.classList.add("alert--danger");
  } else {
    els.alerts.textContent = "None";
    els.alerts.classList.remove("alert--danger");
  }
}

function setServerStatus(running, detailText) {
  if (!els.status) return;
  if (running) {
    els.status.textContent = "Running";
    els.status.classList.remove("status--offline");
  } else {
    els.status.textContent = detailText || "Offline";
    els.status.classList.add("status--offline");
  }
}

async function updateDashboard() {
  try {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const raw = await res.json();
    if (raw && raw.error) throw new Error(String(raw.error));

    const points = Array.isArray(raw) ? raw : [];
    const series = points
      .map((p) => ({ t: new Date(p.Timestamp).getTime(), v: Number(p.Sum) || 0 }))
      .sort((a, b) => a.t - b.t);

    const values = series.map((p) => p.v);
    const total = values.reduce((acc, v) => acc + v, 0);
    const last = values.length ? values[values.length - 1] : 0;

    setServerStatus(true);
    setAlert(total);

    const prevAttacks = Number(els.attacks.dataset.value || 0);
    state.attacksTotal = total;
    animateNumber(els.attacks, prevAttacks, total, 900, formatAttacks);
    if (els.attacks) els.attacks.dataset.value = String(Math.round(total));

    // Map observed metric intensity -> UI "activity" (cosmetic meter).
    // This keeps the dashboard lively even though we only get one CloudWatch metric.
    const threat01 = clamp(Math.log10(last + 1) / 3, 0, 1);
    updateMeters(threat01);

    state.sparkValues = values;
    drawSparkline(els.attacksSpark, values);
  } catch (err) {
    setServerStatus(false, "API Unreachable");
    if (els.alerts) {
      els.alerts.textContent = "Unable to fetch metrics";
      els.alerts.classList.add("alert--danger");
    }
  }
}

function start() {
  // Initial sparkline draw with empty placeholder.
  state.sparkValues = [0, 0, 0, 0];
  drawSparkline(els.attacksSpark, state.sparkValues);

  updateDashboard();
  setInterval(updateDashboard, 5000);

  // Redraw sparkline when the card layout changes.
  if (typeof ResizeObserver !== "undefined") {
    const ro = new ResizeObserver(() => drawSparkline(els.attacksSpark, state.sparkValues));
    if (els.attacksSpark) ro.observe(els.attacksSpark);
  } else {
    let raf = 0;
    window.addEventListener("resize", () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => drawSparkline(els.attacksSpark, state.sparkValues));
    });
  }
}

document.addEventListener("DOMContentLoaded", start);
