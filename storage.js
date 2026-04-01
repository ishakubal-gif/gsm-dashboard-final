'use strict';
/**
 * storage.js — Modular Data Storage Layer
 *
 * Currently stores data in a local JSON file (data/gsm_data.json).
 * To upgrade to MongoDB or any database later, only this file needs
 * to change — the rest of the code stays the same.
 *
 * Exported functions:
 *   loadObservations()               → returns array of readings
 *   saveObservations(array)          → writes array to JSON file
 *   deleteObservationsByIds(arr,ids) → returns filtered array
 *   exportAsCSV(array)               → returns CSV string
 */

const fs   = require('fs');
const path = require('path');

// Path to the local data file
const DATA_FILE = path.join(__dirname, 'data', 'gsm_data.json');

// ─────────────────────────────────────────────────────────────────
//  LOAD
// ─────────────────────────────────────────────────────────────────
/**
 * Read all observations from the JSON file.
 * Returns an empty array if the file is missing or unreadable.
 */
function loadObservations() {
  try {
    if (!fs.existsSync(DATA_FILE)) return [];
    const raw  = fs.readFileSync(DATA_FILE, 'utf8');
    const json = JSON.parse(raw);
    return Array.isArray(json.observations) ? json.observations : [];
  } catch (err) {
    console.warn('[storage] Load error:', err.message);
    return [];
  }
}

// ─────────────────────────────────────────────────────────────────
//  SAVE
// ─────────────────────────────────────────────────────────────────
/**
 * Write the observations array back to the JSON file.
 * Creates the data/ directory automatically if it doesn't exist.
 */
function saveObservations(observations) {
  try {
    const dir = path.dirname(DATA_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    const payload = {
      metadata: {
        project:       'GSM Network Performance Dashboard Using Real Mobile Data and MATLAB Analysis',
        course:        'Mathematical Theory of Communication (MTC)',
        last_updated:   new Date().toISOString(),
        total_readings: observations.length,
      },
      observations,
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(payload, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.warn('[storage] Save error:', err.message);
    return false;
  }
}

// ─────────────────────────────────────────────────────────────────
//  DELETE SELECTED
// ─────────────────────────────────────────────────────────────────
/**
 * Remove observations whose id is in the ids array.
 * Does NOT modify the original array — returns a new one.
 */
function deleteObservationsByIds(observations, ids) {
  const idSet = new Set(ids.map(Number));
  return observations.filter(o => !idSet.has(Number(o.id)));
}

// ─────────────────────────────────────────────────────────────────
//  EXPORT CSV
// ─────────────────────────────────────────────────────────────────
/**
 * Convert observations to a CSV string.
 * Safely wraps values containing commas in double-quotes.
 */
function exportAsCSV(observations) {
  const headers = ['id', 'time', 'location', 'rssi', 'call_success', 'quality', 'timestamp'];
  const rows = observations.map(o =>
    headers.map(h => {
      const v = (o[h] === undefined || o[h] === null) ? '' : String(o[h]);
      return (v.includes(',') || v.includes('"')) ? `"${v.replace(/"/g, '""')}"` : v;
    }).join(',')
  );
  return [headers.join(','), ...rows].join('\r\n');
}

// ─────────────────────────────────────────────────────────────────
//  EXPORTS
// ─────────────────────────────────────────────────────────────────
module.exports = {
  DATA_FILE,
  loadObservations,
  saveObservations,
  deleteObservationsByIds,
  exportAsCSV,
};
