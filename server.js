/**
 * server.js — GSM Dashboard Real-Time Backend
 * Project : GSM Network Performance Dashboard Using Real Mobile Data and MATLAB Analysis
 * Course  : Mathematical Theory of Communication (MTC)
 * Stack   : Node.js + Express
 *
 * HOW TO RUN:
 *   npm install        ← first time only
 *   node server.js     ← start the server
 *
 * API ENDPOINTS:
 *   GET    /api/data              ← all readings (dashboard polls this)
 *   GET    /api/latest            ← newest reading only
 *   GET    /api/status            ← health check
 *   POST   /api/data              ← submit new reading from Phone A
 *   DELETE /api/data/:id          ← delete one reading by id
 *   POST   /api/delete-selected   ← delete multiple readings by ids
 *   DELETE /api/data              ← clear all readings
 *   GET    /api/export/json       ← download all data as JSON file
 *   GET    /api/export/csv        ← download all data as CSV file
 */

const express = require('express');
const cors    = require('cors');
const os      = require('os');
const path    = require('path');
const {
  loadObservations,
  saveObservations,
  deleteObservationsByIds,
  exportAsCSV,
} = require('./storage');

const app  = express();
// Use the PORT environment variable if provided (e.g. on Render),
// otherwise default to 3000 for local development.
const PORT = process.env.PORT || 3000;

// ── Middleware ───────────────────────────────────────────────────
app.use(cors());                                // allow all origins (needed for mobile on same Wi-Fi)
app.use(express.json());                        // parse JSON request bodies
app.use(express.static(path.join(__dirname)));  // serves index.html, mobile.html, style.css, etc.

// ── In-memory data store (loaded from JSON file on startup) ──────
let observations = [];

// ── Quality classification ───────────────────────────────────────
// Updated thresholds — covers full range down to −125 dBm
function getQuality(rssi) {
  if (rssi >= -65) return 'Strong';
  if (rssi >= -85) return 'Medium';
  return 'Weak';  // anything weaker than −85 dBm
}

// ════════════════════════════════════════════════════════════════
//  READ ROUTES
// ════════════════════════════════════════════════════════════════

/** GET /api/data — returns all readings (dashboard polls every 2 s) */
app.get('/api/data', (req, res) => {
  res.json({
    metadata: {
      project:        'GSM Network Performance Dashboard Using Real Mobile Data and MATLAB Analysis',
      last_updated:    new Date().toISOString(),
      total_readings:  observations.length,
    },
    observations,
  });
});

/** GET /api/latest — returns only the most recent reading */
app.get('/api/latest', (req, res) => {
  if (observations.length === 0) {
    return res.json({ message: 'No readings yet', reading: null });
  }
  res.json({ reading: observations[observations.length - 1] });
});

/** GET /api/status — health check used by mobile.html ping indicator */
app.get('/api/status', (req, res) => {
  res.json({
    status:     'online',
    readings:   observations.length,
    uptime_sec: Math.floor(process.uptime()),
    server_time: new Date().toLocaleTimeString('en-IN', { hour12: false }),
  });
});

// ════════════════════════════════════════════════════════════════
//  WRITE ROUTE
// ════════════════════════════════════════════════════════════════

/**
 * POST /api/data — Phone A submits a new reading.
 * Expected JSON body: { rssi, call_success, location, time }
 * Note: SMS delay has been removed from the project.
 */
app.post('/api/data', (req, res) => {
  const { rssi, call_success, location, time } = req.body;

  if (rssi === undefined || rssi === null) {
    return res.status(400).json({ error: 'rssi is required' });
  }

  const rssiNum = parseFloat(rssi);
  if (isNaN(rssiNum) || rssiNum < -125 || rssiNum > -20) {
    return res.status(400).json({ error: 'rssi must be a number between -125 and -20 dBm' });
  }

  const newReading = {
    id:           observations.length + 1,
    time:         String(time || new Date().toLocaleTimeString('en-IN', { hour12: false, hour: '2-digit', minute: '2-digit' })),
    location:     String(location || 'Unknown Location').trim(),
    rssi:         rssiNum,
    call_success: parseInt(call_success) === 1 ? 1 : 0,
    quality:      getQuality(rssiNum),
    timestamp:    new Date().toISOString(),
  };

  observations.push(newReading);
  saveObservations(observations);

  const icon = newReading.quality === 'Strong' ? '🟢' : newReading.quality === 'Medium' ? '🟡' : '🔴';
  console.log(`📡 #${newReading.id} | ${rssiNum} dBm ${icon} ${newReading.quality} | ${newReading.location}`);

  res.status(201).json({
    success: true,
    reading: newReading,
    total:   observations.length,
  });
});

// ════════════════════════════════════════════════════════════════
//  DELETE ROUTES
// ════════════════════════════════════════════════════════════════

/** DELETE /api/data/:id — delete a single reading by its ID */
app.delete('/api/data/:id', (req, res) => {
  const id     = parseInt(req.params.id);
  const before = observations.length;
  observations = deleteObservationsByIds(observations, [id]);
  if (observations.length === before) {
    return res.status(404).json({ error: `Reading #${id} not found` });
  }
  saveObservations(observations);
  console.log(`🗑️  Deleted reading #${id}`);
  res.json({ success: true, message: `Reading #${id} deleted`, remaining: observations.length });
});

/**
 * POST /api/delete-selected — delete multiple readings at once.
 * Body: { ids: [1, 4, 7, ...] }
 */
app.post('/api/delete-selected', (req, res) => {
  const { ids } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ error: 'ids must be a non-empty array' });
  }
  const before  = observations.length;
  observations  = deleteObservationsByIds(observations, ids);
  const deleted = before - observations.length;
  saveObservations(observations);
  console.log(`🗑️  Deleted ${deleted} reading(s): [${ids.join(', ')}]`);
  res.json({ success: true, deleted, remaining: observations.length });
});

/** DELETE /api/data — clear ALL readings (use with caution) */
app.delete('/api/data', (req, res) => {
  const count = observations.length;
  observations = [];
  saveObservations(observations);
  console.log(`🗑️  Cleared all ${count} reading(s).`);
  res.json({ success: true, message: `All ${count} reading(s) cleared.` });
});

// ════════════════════════════════════════════════════════════════
//  EXPORT ROUTES
// ════════════════════════════════════════════════════════════════

/** GET /api/export/json — download all data as a formatted JSON file */
app.get('/api/export/json', (req, res) => {
  const payload = JSON.stringify({ metadata: { project: 'GSM Dashboard', exported_at: new Date().toISOString(), total: observations.length }, observations }, null, 2);
  res.set({ 'Content-Type': 'application/json', 'Content-Disposition': 'attachment; filename="gsm_readings.json"' });
  res.send(payload);
});

/** GET /api/export/csv — download all data as a CSV file */
app.get('/api/export/csv', (req, res) => {
  const csv = exportAsCSV(observations);
  res.set({ 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename="gsm_readings.csv"' });
  res.send(csv);
});

// ════════════════════════════════════════════════════════════════
//  START SERVER
// ════════════════════════════════════════════════════════════════

// Load any previously saved data before accepting requests
observations = loadObservations();

app.listen(PORT, '0.0.0.0', () => {
  // Find LAN IPs so the user knows what URL to open on phones
  const lanIPs = [];
  for (const iface of Object.values(os.networkInterfaces())) {
    for (const addr of iface) {
      if (addr.family === 'IPv4' && !addr.internal) lanIPs.push(addr.address);
    }
  }

  console.log('\n' + '═'.repeat(62));
  console.log('  GSM DASHBOARD — REAL-TIME BACKEND SERVER');
  console.log('═'.repeat(62));
  console.log(`\n✅  Server running on port ${PORT}\n`);
  console.log('  📊  Laptop (this machine):');
  console.log(`      http://localhost:${PORT}`);
  console.log(`      http://localhost:${PORT}/mobile.html`);
  console.log(`      http://localhost:${PORT}/installation.html`);
  console.log(`      http://localhost:${PORT}/admin.html\n`);

  if (lanIPs.length > 0) {
    console.log('  📱  Phones on same Wi-Fi:');
    lanIPs.forEach(ip => {
      console.log(`      http://${ip}:${PORT}/mobile.html  ← Phone A data entry`);
      console.log(`      http://${ip}:${PORT}             ← Dashboard`);
    });
  } else {
    console.log('  ⚠️  LAN IP not detected. Run "ipconfig" to find it manually.');
  }

  console.log('\n' + '─'.repeat(62));
  console.log('  Loaded readings:', observations.length);
  console.log('═'.repeat(62) + '\n');
});
