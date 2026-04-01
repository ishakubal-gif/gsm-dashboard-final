/**
 * script.js — GSM Dashboard Frontend Logic (Real-Time)
 * Project : GSM Network Performance Dashboard Using Real Mobile Data
 * Course  : Mathematical Theory of Communication (MTC)
 *
 * What this file does:
 *  - Polls GET /api/data every 2 seconds for live readings
 *  - Updates all 4 charts IN-PLACE (no flicker / full redraw)
 *  - Computes KPI stats, conditional probabilities, mean & variance
 *  - Manages "Delete Selected" checkbox logic
 *  - Falls back to FALLBACK_DATA if backend server is offline
 */

// ── Chart.js global defaults ─────────────────────────────────────
Chart.defaults.color          = '#8b9ab8';
Chart.defaults.borderColor    = 'rgba(255,255,255,0.07)';
Chart.defaults.font.family    = "'Inter', sans-serif";
Chart.defaults.font.size      = 12;
Chart.defaults.plugins.legend.display = false;

// ── Quality thresholds (dBm) — updated for -125 dBm range ────────
const STRONG_THRESHOLD = -65;   // >= -65  → Strong
const WEAK_THRESHOLD   = -85;   // < -85   → Weak  (between = Medium)
const RSSI_MIN         = -125;  // full range minimum
const RSSI_MAX         = -40;   // full range maximum

// ── Colour palette ────────────────────────────────────────────────
const COLORS = {
  blue: '#4f8ef7', cyan: '#22d3ee', green: '#34d399',
  orange: '#fb923c', purple: '#a78bfa', red: '#f87171', yellow: '#fbbf24',
  strong: '#34d399', medium: '#fbbf24', weak: '#f87171',
};

// ── API base — auto-detects localhost vs LAN vs Render ───────────
const API_BASE = window.location.protocol === 'file:'
  ? 'http://localhost:3000/api'
  : `${window.location.origin}/api`;

// ════════════════════════════════════════════════════════════════
//  LIVE POLLING STATE
// ════════════════════════════════════════════════════════════════
const REFRESH_MS   = 2000;
let   liveInterval = null;
let   isPaused     = false;
let   lastCount    = -1;     // detect new readings
let   secondsAgo   = 0;

// ── Chart instance registry (enables in-place updates) ───────────
const chartRefs = {};

// ── Table checkbox state ─────────────────────────────────────────
const selectedIds = new Set();
let   filtersReady = false;
let   activeFilter = 'all';

// ════════════════════════════════════════════════════════════════
//  ENTRY POINT
// ════════════════════════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
  const d = new Date();
  const el = document.getElementById('header-date');
  if (el) el.textContent = d.toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' });
  startLiveMode();
});

// ════════════════════════════════════════════════════════════════
//  LIVE MODE
// ════════════════════════════════════════════════════════════════
function startLiveMode() {
  setLiveStatus('connecting');
  fetchAndUpdate();
  liveInterval = setInterval(fetchAndUpdate, REFRESH_MS);
  setInterval(() => {
    secondsAgo++;
    const el = document.getElementById('live-last-update');
    if (el) el.textContent = secondsAgo <= 1 ? 'just now' : `${secondsAgo}s ago`;
  }, 1000);
}

function toggleLivePause() {
  isPaused = !isPaused;
  const btn = document.getElementById('live-pause-btn');
  if (isPaused) {
    clearInterval(liveInterval); liveInterval = null;
    btn.textContent = '▶ Resume'; setLiveStatus('paused');
  } else {
    setLiveStatus('connecting');
    fetchAndUpdate();
    liveInterval = setInterval(fetchAndUpdate, REFRESH_MS);
    btn.textContent = '⏸ Pause';
  }
}

async function fetchAndUpdate() {
  try {
    const res = await fetch(`${API_BASE}/data`, { signal: AbortSignal.timeout(3000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const obs  = json.observations || [];
    if (obs.length === 0) { setLiveStatus('live-empty'); updateLiveCount(0); return; }
    if (obs.length !== lastCount) { lastCount = obs.length; buildDashboard(obs, true); }
    setLiveStatus('live');
    updateLiveCount(obs.length);
    secondsAgo = 0;
    const u = document.getElementById('live-last-update');
    if (u) u.textContent = 'just now';
  } catch {
    setLiveStatus('offline');
    if (lastCount === -1) {
      buildDashboard(FALLBACK_DATA, false);
      lastCount = FALLBACK_DATA.length;
      updateLiveCount(FALLBACK_DATA.length);
    }
  }
}

function setLiveStatus(state) {
  const bar  = document.getElementById('live-bar');
  const dot  = document.getElementById('live-dot');
  const text = document.getElementById('live-status-text');
  if (!bar || !dot || !text) return;
  bar.className = 'live-bar';
  const states = {
    connecting:  ['live-bar--connecting', 'dot-yellow', 'Connecting to server…'],
    live:        ['live-bar--live',       'dot-green',  '🔴 LIVE'],
    'live-empty':['live-bar--live',       'dot-green',  'Server online — waiting for readings from Phone A'],
    paused:      ['live-bar--paused',     'dot-yellow', 'Paused'],
    offline:     ['live-bar--offline',    'dot-red',    'Server offline — showing demo data'],
  };
  const [cls, dotCls, label] = states[state] || states.offline;
  bar.classList.add(cls); dot.className = `live-dot ${dotCls}`; text.textContent = label;
}

function updateLiveCount(n) {
  const c1 = document.getElementById('live-count-text');
  const c2 = document.getElementById('total-badge');
  if (c1) c1.textContent = `${n} reading${n !== 1 ? 's' : ''}`;
  if (c2) c2.textContent = `${n} Readings`;
}

// ════════════════════════════════════════════════════════════════
//  MATH UTILITIES
// ════════════════════════════════════════════════════════════════
const mean = arr => arr.reduce((s,v) => s+v, 0) / arr.length;
const variance = arr => { const m = mean(arr); return arr.reduce((s,v) => s+(v-m)**2, 0)/arr.length; };
const qColor = rssi => rssi >= STRONG_THRESHOLD ? COLORS.strong : rssi >= WEAK_THRESHOLD ? COLORS.medium : COLORS.weak;

function buildHistogram(data, numBins = 8) {
  const mn = Math.min(...data), mx = Math.max(...data);
  const w  = mn === mx ? 1 : (mx - mn) / numBins;
  return Array.from({ length: numBins }, (_, i) => ({
    label: `${(mn + i*w).toFixed(0)}`,
    count: 0, min: mn + i*w, max: mn + (i+1)*w,
  })).map((bin, _, bins) => {
    data.forEach(v => { if (v >= bin.min && (v < bin.max || bin === bins[bins.length-1])) bin.count++; });
    return bin;
  });
}

// ════════════════════════════════════════════════════════════════
//  MAIN BUILD — called on every successful refresh
// ════════════════════════════════════════════════════════════════
function buildDashboard(obs, isLive = false) {
  const sorted  = [...obs].sort((a,b) => a.id - b.id);
  const N       = sorted.length;
  const rssiArr = sorted.map(o => o.rssi);
  const callArr = sorted.map(o => o.call_success);

  // Counts
  const nDrop    = callArr.filter(c => c === 0).length;
  const nSuccess = N - nDrop;

  // Conditional probabilities
  const weakObs   = sorted.filter(o => o.rssi <  WEAK_THRESHOLD);
  const medObs    = sorted.filter(o => o.rssi >= WEAK_THRESHOLD && o.rssi < STRONG_THRESHOLD);
  const strongObs = sorted.filter(o => o.rssi >= STRONG_THRESHOLD);
  const pDrop       = nDrop / N;
  const pDropWeak   = weakObs.length   ? weakObs.filter(o   => !o.call_success).length / weakObs.length   : 0;
  const pDropMed    = medObs.length    ? medObs.filter(o    => !o.call_success).length / medObs.length    : 0;
  const pDropStrong = strongObs.length ? strongObs.filter(o => !o.call_success).length / strongObs.length : 0;

  // Stats
  const meanRSSI = mean(rssiArr);
  const varRSSI  = variance(rssiArr);
  const stdRSSI  = Math.sqrt(varRSSI);

  const desc = document.getElementById('kpi-desc');
  if (desc) desc.textContent = isLive
    ? `Live data from ${N} readings via backend. Auto-refreshes every 2 seconds.`
    : `Demo data (${N} readings) — start "node server.js" to receive live readings.`;

  buildKPI(N, meanRSSI, pDrop, stdRSSI, nDrop, nSuccess, weakObs.length, medObs.length, strongObs.length);
  buildRSSIChart(sorted, rssiArr);
  buildCallChart(nSuccess, nDrop, nDrop/N, pDropWeak, pDropMed, pDropStrong);
  buildLocationChart(sorted);
  buildHistChart(rssiArr);
  buildProbSection(meanRSSI, varRSSI, stdRSSI, N, nDrop, nSuccess, pDrop, pDropWeak, pDropMed, pDropStrong, weakObs.length, medObs.length, strongObs.length);

  buildTable([...sorted].reverse());   // newest first in table
  if (!filtersReady) { setupFilters(); filtersReady = true; }
  else applyCurrentFilter();
}

// ════════════════════════════════════════════════════════════════
//  KPI CARDS
// ════════════════════════════════════════════════════════════════
function buildKPI(N, meanRSSI, pDrop, stdRSSI, nDrop, nSuccess, nWeak, nMed, nStrong) {
  const grid  = document.getElementById('kpi-grid');
  if (!grid) return;
  const qLabel = meanRSSI >= STRONG_THRESHOLD ? 'Strong' : meanRSSI >= WEAK_THRESHOLD ? 'Medium' : 'Weak';
  const kpis = [
    { accent:'blue',   icon:'📡', label:'Average RSSI',       value:`${meanRSSI.toFixed(1)} dBm`, sub:`Quality: ${qLabel} · σ = ${stdRSSI.toFixed(1)} dBm` },
    { accent:'red',    icon:'📵', label:'Call Drop Probability', value:`${(pDrop*100).toFixed(1)}%`, sub:`${nDrop} drops / ${N} attempts` },
    { accent:'green',  icon:'✅', label:'Call Success Rate',   value:`${((nSuccess/N)*100).toFixed(1)}%`, sub:`${nSuccess} successful calls` },
    { accent:'orange', icon:'📊', label:'Signal Distribution', value:`${nStrong}·${nMed}·${nWeak}`, sub:`Strong · Medium · Weak` },
    { accent:'purple', icon:'📈', label:'Total Readings',      value:`${N}`,  sub:'Readings collected on campus' },
  ];
  grid.innerHTML = kpis.map((k,i) => `
    <div class="kpi-card" data-accent="${k.accent}" id="kpi-card-${i}">
      <div class="kpi-icon">${k.icon}</div>
      <div class="kpi-label">${k.label}</div>
      <div class="kpi-value">${k.value}</div>
      <div class="kpi-sub">${k.sub}</div>
    </div>`).join('');
}

// ════════════════════════════════════════════════════════════════
//  CHART 1 — RSSI Line Chart
// ════════════════════════════════════════════════════════════════
function buildRSSIChart(obs, rssiArr) {
  const canvas = document.getElementById('rssiChart');
  if (!canvas) return;
  const labels = obs.map(o => o.id);
  const ptColors = rssiArr.map(r => qColor(r));
  if (chartRefs.rssi) {
    chartRefs.rssi.data.labels = labels;
    chartRefs.rssi.data.datasets[0].data = rssiArr;
    chartRefs.rssi.data.datasets[0].pointBackgroundColor = ptColors;
    chartRefs.rssi.update(); return;
  }
  chartRefs.rssi = new Chart(canvas.getContext('2d'), {
    type: 'line',
    data: { labels, datasets: [{
      label: 'RSSI (dBm)', data: rssiArr,
      borderColor: COLORS.blue, borderWidth: 2.5,
      pointBackgroundColor: ptColors, pointBorderColor: 'rgba(15,20,34,0.8)',
      pointRadius: 6, pointHoverRadius: 8, tension: 0.35,
      fill: { target: 'origin', above: 'rgba(79,142,247,0.07)', below: 'rgba(79,142,247,0.03)' },
    }]},
    options: {
      responsive: true, maintainAspectRatio: false, animation: { duration: 400 },
      interaction: { mode: 'index', intersect: false },
      plugins: { tooltip: {
        backgroundColor: '#151c2e', borderColor: 'rgba(255,255,255,0.1)', borderWidth: 1,
        callbacks: { label: ctx => {
          const o = obs[ctx.dataIndex];
          return [`  RSSI: ${o.rssi} dBm`, `  ${o.location}`, `  Quality: ${o.quality}`, `  Call: ${o.call_success ? '✅ OK' : '❌ Drop'}`];
        }},
      }},
      scales: {
        x: { title:{display:true,text:'Reading #',color:'#4a5872',font:{size:11}}, grid:{color:'rgba(255,255,255,0.04)'}, ticks:{color:'#4a5872'} },
        y: { title:{display:true,text:'RSSI (dBm)',color:'#4a5872',font:{size:11}}, grid:{color:'rgba(255,255,255,0.04)'}, ticks:{color:'#4a5872'}, min: RSSI_MIN, max: RSSI_MAX },
      },
    },
  });
}

// ════════════════════════════════════════════════════════════════
//  CHART 2 — Call Success/Failure Bar Chart
// ════════════════════════════════════════════════════════════════
function buildCallChart(nSuccess, nDrop, pDrop, pDropWeak, pDropMed, pDropStrong) {
  const canvas = document.getElementById('callChart');
  if (!canvas) return;
  if (chartRefs.call) {
    chartRefs.call.data.datasets[0].data = [nSuccess, nDrop];
    chartRefs.call.update();
  } else {
    chartRefs.call = new Chart(canvas.getContext('2d'), {
      type: 'bar',
      data: { labels: ['Connected ✅', 'Dropped ❌'], datasets: [{
        data: [nSuccess, nDrop],
        backgroundColor: ['rgba(52,211,153,0.75)', 'rgba(248,113,113,0.75)'],
        borderColor: [COLORS.green, COLORS.red], borderWidth: 2,
        borderRadius: 10, borderSkipped: false,
      }]},
      options: {
        responsive: true, maintainAspectRatio: false, animation: { duration: 400 },
        scales: {
          y: { beginAtZero:true, grid:{color:'rgba(255,255,255,0.04)'}, ticks:{color:'#4a5872'}, title:{display:true,text:'Count',color:'#4a5872'} },
          x: { grid:{display:false}, ticks:{color:'#8b9ab8',font:{size:12,weight:'600'}} },
        },
      },
    });
  }
  const badges = document.getElementById('prob-badges');
  if (badges) badges.innerHTML = [
    ['P(Success)', ((1-pDrop)*100).toFixed(1)+'%', 'pbg'],
    ['P(Drop)',       (pDrop*100).toFixed(1)+'%',  'pbr'],
    ['P(Drop|Weak)',  (pDropWeak*100).toFixed(1)+'%', 'pbr'],
    ['P(Drop|Medium)',(pDropMed*100).toFixed(1)+'%',  'pbr'],
    ['P(Drop|Strong)',(pDropStrong*100).toFixed(1)+'%','pbg'],
  ].map(([l,v,c])=>`<div class="prob-badge ${c}"><div class="pbl">${l}</div><div class="pbv">${v}</div></div>`).join('');
}

// ════════════════════════════════════════════════════════════════
//  CHART 3 — Average RSSI by Location (horizontal bar)
//  Replaces the SMS Delay scatter plot.
//  Groups readings by location, computes avg RSSI, sorts weakest first.
// ════════════════════════════════════════════════════════════════
function buildLocationChart(obs) {
  const canvas = document.getElementById('locationChart');
  if (!canvas) return;
  // Group by location
  const locMap = {};
  obs.forEach(o => {
    const k = o.location || 'Unknown';
    if (!locMap[k]) locMap[k] = { sum: 0, n: 0 };
    locMap[k].sum += o.rssi; locMap[k].n++;
  });
  const sorted = Object.entries(locMap)
    .map(([loc, d]) => ({ loc, avg: Math.round((d.sum/d.n) * 10) / 10 }))
    .sort((a,b) => a.avg - b.avg);   // weakest (most negative) first

  const labels    = sorted.map(d => d.loc);
  const values    = sorted.map(d => d.avg);
  const barColors = values.map(v => v >= STRONG_THRESHOLD ? 'rgba(52,211,153,0.75)' : v >= WEAK_THRESHOLD ? 'rgba(251,191,36,0.75)' : 'rgba(248,113,113,0.75)');

  // Dynamically set canvas height based on number of locations
  canvas.style.height = Math.max(280, labels.length * 34) + 'px';

  if (chartRefs.location) {
    chartRefs.location.data.labels = labels;
    chartRefs.location.data.datasets[0].data = values;
    chartRefs.location.data.datasets[0].backgroundColor = barColors;
    chartRefs.location.data.datasets[0].borderColor = barColors.map(c=>c.replace('0.75','1'));
    chartRefs.location.update(); return;
  }
  chartRefs.location = new Chart(canvas.getContext('2d'), {
    type: 'bar',
    data: { labels, datasets: [{
      label: 'Avg RSSI (dBm)', data: values,
      backgroundColor: barColors,
      borderColor: barColors.map(c=>c.replace('0.75','1')),
      borderWidth: 1.5, borderRadius: 5, borderSkipped: false, barPercentage: 0.65,
    }]},
    options: {
      indexAxis: 'y',   // horizontal bars
      responsive: true, maintainAspectRatio: false, animation: { duration: 400 },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor:'#151c2e', borderColor:'rgba(255,255,255,0.1)', borderWidth:1,
          callbacks: { label: ctx => `  Avg RSSI: ${ctx.raw} dBm` },
        },
      },
      scales: {
        x: { title:{display:true,text:'Average RSSI (dBm)',color:'#4a5872',font:{size:11}}, min: RSSI_MIN, max: RSSI_MAX, grid:{color:'rgba(255,255,255,0.04)'}, ticks:{color:'#4a5872'} },
        y: { grid:{display:false}, ticks:{color:'#8b9ab8',font:{size:10}} },
      },
    },
  });
}

// ════════════════════════════════════════════════════════════════
//  CHART 4 — RSSI Histogram
// ════════════════════════════════════════════════════════════════
function buildHistChart(rssiArr) {
  const canvas = document.getElementById('histChart');
  if (!canvas) return;
  const bins      = buildHistogram(rssiArr, 8);
  const barColors = bins.map(b => {
    const mid = (b.min+b.max)/2;
    return mid >= STRONG_THRESHOLD ? 'rgba(52,211,153,0.7)' : mid >= WEAK_THRESHOLD ? 'rgba(251,191,36,0.7)' : 'rgba(248,113,113,0.7)';
  });
  if (chartRefs.hist) {
    chartRefs.hist.data.labels = bins.map(b=>`${b.min.toFixed(0)}`);
    chartRefs.hist.data.datasets[0].data = bins.map(b=>b.count);
    chartRefs.hist.data.datasets[0].backgroundColor = barColors;
    chartRefs.hist.data.datasets[0].borderColor = barColors.map(c=>c.replace('0.7','1'));
    chartRefs.hist.update(); return;
  }
  chartRefs.hist = new Chart(canvas.getContext('2d'), {
    type: 'bar',
    data: { labels: bins.map(b=>`${b.min.toFixed(0)}`), datasets: [{
      label: 'Frequency', data: bins.map(b=>b.count),
      backgroundColor: barColors, borderColor: barColors.map(c=>c.replace('0.7','1')),
      borderWidth: 1.5, borderRadius: 6, borderSkipped: false, barPercentage: 0.85,
    }]},
    options: {
      responsive: true, maintainAspectRatio: false, animation: { duration: 400 },
      plugins: { tooltip: {
        backgroundColor:'#151c2e', borderColor:'rgba(255,255,255,0.1)', borderWidth:1,
        callbacks: {
          title: ctx => { const b=bins[ctx[0].dataIndex]; return `RSSI: ${b.min.toFixed(0)} to ${b.max.toFixed(0)} dBm`; },
          label: ctx => `  Count: ${ctx.raw}`,
        },
      }},
      scales: {
        x: { title:{display:true,text:'RSSI (dBm)',color:'#4a5872',font:{size:11}}, grid:{display:false}, ticks:{color:'#4a5872',maxRotation:45,font:{size:10}} },
        y: { beginAtZero:true, title:{display:true,text:'Frequency',color:'#4a5872',font:{size:11}}, grid:{color:'rgba(255,255,255,0.04)'}, ticks:{color:'#4a5872',stepSize:1} },
      },
    },
  });
}

// ════════════════════════════════════════════════════════════════
//  PROBABILITY & STATISTICS SECTION (10 metric cards)
// ════════════════════════════════════════════════════════════════
function buildProbSection(meanRSSI, varRSSI, stdRSSI, N, nDrop, nSuccess, pDrop, pDropWeak, pDropMed, pDropStrong, nWeak, nMed, nStrong) {
  const cards = [
    { icon:'📉', label:'Mean RSSI (μ)',            value:`${meanRSSI.toFixed(2)} dBm`, formula:`μ = Σ(RSSI_i) / ${N}`,            color:'#4f8ef7' },
    { icon:'📐', label:'Variance of RSSI (σ²)',     value:`${varRSSI.toFixed(2)} dBm²`, formula:`σ² = Σ(RSSI_i − μ)² / ${N}`,    color:'#a78bfa' },
    { icon:'📏', label:'Std Dev of RSSI (σ)',       value:`${stdRSSI.toFixed(2)} dBm`,  formula:`σ = √σ²`,                        color:'#22d3ee' },
    { icon:'📵', label:'P(Call Drop)',              value:`${(pDrop*100).toFixed(2)}%`, formula:`P(D) = ${nDrop} / ${N}`,          color:'#f87171' },
    { icon:'🔴', label:'P(Drop | Weak Signal)',     value:`${(pDropWeak*100).toFixed(2)}%`,   formula:`P(D|W) = drops in Weak / n(Weak)`,   color:'#f87171' },
    { icon:'🟡', label:'P(Drop | Medium Signal)',   value:`${(pDropMed*100).toFixed(2)}%`,    formula:`P(D|M) = drops in Med / n(Med)`,     color:'#fbbf24' },
    { icon:'🟢', label:'P(Drop | Strong Signal)',   value:`${(pDropStrong*100).toFixed(2)}%`, formula:`P(D|S) = drops in Strong / n(Strong)`,color:'#34d399' },
    { icon:'📶', label:'Strong Readings',           value:`${nStrong} (${((nStrong/N)*100).toFixed(0)}%)`, formula:`RSSI ≥ −65 dBm`,      color:'#34d399' },
    { icon:'🔶', label:'Medium Readings',           value:`${nMed} (${((nMed/N)*100).toFixed(0)}%)`,    formula:`−85 ≤ RSSI < −65 dBm`,   color:'#fbbf24' },
    { icon:'⚠️', label:'Weak Readings',             value:`${nWeak} (${((nWeak/N)*100).toFixed(0)}%)`,  formula:`RSSI < −85 dBm`,          color:'#f87171' },
  ];
  const grid = document.getElementById('prob-grid');
  if (!grid) return;
  grid.innerHTML = cards.map((c,i)=>`
    <div class="prob-stat-card" id="psc-${i}">
      <div class="psc-icon">${c.icon}</div>
      <div class="psc-body">
        <div class="psc-label">${c.label}</div>
        <div class="psc-value" style="color:${c.color}">${c.value}</div>
        <div class="psc-formula">${c.formula}</div>
      </div>
    </div>`).join('');
}

// ════════════════════════════════════════════════════════════════
//  OBSERVATIONS TABLE (with checkboxes for selective delete)
// ════════════════════════════════════════════════════════════════
function buildTable(obs) {
  const tbody = document.getElementById('obs-tbody');
  if (!tbody) return;
  tbody.innerHTML = obs.map(o => {
    const rssiCls = o.rssi >= STRONG_THRESHOLD ? 'rssi-strong' : o.rssi >= WEAK_THRESHOLD ? 'rssi-medium' : 'rssi-weak';
    const callHTML = o.call_success
      ? `<span class="call-pill success">✅ Connected</span>`
      : `<span class="call-pill fail">❌ Dropped</span>`;
    const checked = selectedIds.has(Number(o.id)) ? 'checked' : '';
    return `<tr data-quality="${o.quality}" data-id="${o.id}" id="row-${o.id}">
      <td><input type="checkbox" class="row-cb" value="${o.id}" ${checked} onchange="onRowCheck(${o.id},this.checked)"/></td>
      <td class="mono-val">${o.id}</td>
      <td class="mono-val">${o.time}</td>
      <td>${o.location}</td>
      <td class="rssi-val ${rssiCls}">${o.rssi} dBm</td>
      <td>${callHTML}</td>
      <td><span class="quality-badge ${o.quality}">${o.quality}</span></td>
    </tr>`;
  }).join('');
  const cnt = document.getElementById('filter-count');
  if (cnt) cnt.textContent = `Showing ${obs.length} of ${obs.length} readings`;
}

// ── Filter buttons ───────────────────────────────────────────────
function setupFilters() {
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeFilter = btn.dataset.filter;
      applyCurrentFilter();
    });
  });
}
function applyCurrentFilter() {
  const tbody = document.getElementById('obs-tbody');
  const cnt   = document.getElementById('filter-count');
  if (!tbody) return;
  let visible = 0;
  tbody.querySelectorAll('tr').forEach(row => {
    const show = activeFilter === 'all' || row.dataset.quality === activeFilter;
    row.style.display = show ? '' : 'none';
    if (show) visible++;
  });
  if (cnt) { const total = tbody.querySelectorAll('tr').length; cnt.textContent = `Showing ${visible} of ${total} readings`; }
}

// ── Checkbox / selective delete ──────────────────────────────────
function onRowCheck(id, checked) {
  if (checked) selectedIds.add(Number(id)); else selectedIds.delete(Number(id));
  // Update select-all state
  const allCbs = document.querySelectorAll('.row-cb');
  const saCb   = document.getElementById('sel-all-cb');
  if (saCb) {
    saCb.indeterminate = selectedIds.size > 0 && selectedIds.size < allCbs.length;
    saCb.checked = selectedIds.size === allCbs.length && allCbs.length > 0;
  }
  updateDeleteBtn();
}
function toggleSelectAll(checked) {
  document.querySelectorAll('.row-cb').forEach(cb => {
    cb.checked = checked;
    const id = Number(cb.value);
    if (checked) selectedIds.add(id); else selectedIds.delete(id);
  });
  updateDeleteBtn();
}
function updateDeleteBtn() {
  const btn = document.getElementById('del-sel-btn');
  if (!btn) return;
  btn.disabled = selectedIds.size === 0;
  btn.textContent = selectedIds.size > 0 ? `🗑️ Delete Selected (${selectedIds.size})` : '🗑️ Delete Selected';
}
async function deleteSelected() {
  if (selectedIds.size === 0) return;
  const ids = [...selectedIds];
  if (!confirm(`Delete ${ids.length} selected reading(s)?`)) return;
  try {
    const r = await fetch(`${API_BASE}/delete-selected`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids }),
      signal: AbortSignal.timeout(5000),
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    selectedIds.clear();
    lastCount = -1;   // force rebuild on next poll
    fetchAndUpdate(); // immediate refresh
  } catch (err) {
    alert(`Delete failed: ${err.message}`);
  }
}

// ════════════════════════════════════════════════════════════════
//  FALLBACK DATA (used when server is offline)
//  Schema: no sms_delay. Thresholds: Strong≥−65, Medium≥−85, Weak<−85.
// ════════════════════════════════════════════════════════════════
const FALLBACK_DATA = [
  { id:1,  time:'09:00', location:'Outdoor - Open Ground',        rssi:-55,  call_success:1, quality:'Strong' },
  { id:2,  time:'09:10', location:'Outdoor - Rooftop',            rssi:-58,  call_success:1, quality:'Strong' },
  { id:3,  time:'09:20', location:'Indoor - Near Window',         rssi:-63,  call_success:1, quality:'Strong' },
  { id:4,  time:'09:35', location:'Indoor - Classroom Center',    rssi:-70,  call_success:1, quality:'Medium' },
  { id:5,  time:'09:50', location:'Indoor - Library',             rssi:-74,  call_success:1, quality:'Medium' },
  { id:6,  time:'10:05', location:'Indoor - Corridor',            rssi:-68,  call_success:1, quality:'Medium' },
  { id:7,  time:'10:20', location:'Indoor - Ground Floor Room',   rssi:-77,  call_success:1, quality:'Medium' },
  { id:8,  time:'10:35', location:'Indoor - Basement Staircase',  rssi:-88,  call_success:0, quality:'Weak'   },
  { id:9,  time:'10:50', location:'Indoor - Basement Center',     rssi:-97,  call_success:0, quality:'Weak'   },
  { id:10, time:'11:05', location:'Indoor - Underground Parking', rssi:-104, call_success:0, quality:'Weak'   },
  { id:11, time:'11:20', location:'Indoor - Elevator',            rssi:-112, call_success:0, quality:'Weak'   },
  { id:12, time:'11:40', location:'Indoor - Server Room',         rssi:-91,  call_success:0, quality:'Weak'   },
  { id:13, time:'12:00', location:'Indoor - Cafeteria',           rssi:-71,  call_success:1, quality:'Medium' },
  { id:14, time:'12:15', location:'Outdoor - Parking Lot',        rssi:-60,  call_success:1, quality:'Strong' },
  { id:15, time:'12:30', location:'Outdoor - Near Building Wall', rssi:-67,  call_success:1, quality:'Medium' },
  { id:16, time:'12:45', location:'Indoor - Top Floor',           rssi:-57,  call_success:1, quality:'Strong' },
  { id:17, time:'13:00', location:'Indoor - Meeting Room',        rssi:-86,  call_success:0, quality:'Weak'   },
  { id:18, time:'13:15', location:'Outdoor - Campus Gate',        rssi:-53,  call_success:1, quality:'Strong' },
];
