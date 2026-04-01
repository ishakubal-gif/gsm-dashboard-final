# GSM Network Performance Dashboard
### Using Real Mobile Data and MATLAB Analysis
**MTC Mini Project — Real-Time System**

---

## What This Project Does

This is a real-time web dashboard that collects GSM signal strength data from a mobile phone and displays live charts and statistics on a laptop browser.

**No GSM hardware module needed.** You only need:
- Two mobile phones (with SIM cards)
- A laptop running this server
- All devices on the same Wi-Fi network

---

## Project Files

```
MTC/
├── server.js          ← Node.js backend (run this to start)
├── package.json       ← project info + dependencies
├── .gitignore         ← tells git to ignore node_modules
│
├── index.html         ← dashboard (charts, stats, live view)
├── mobile.html        ← data entry form for Phone A
├── style.css          ← all page styling
├── script.js          ← chart logic, API polling
│
├── data/
│   └── gsm_data.json  ← readings saved here automatically
│
├── matlab/
│   └── gsm_analysis.m ← MATLAB analysis script
│
├── README.md          ← this file
├── abstract.md        ← project abstract
└── viva_qa.md         ← viva questions and answers
```

---

## ─────────────────────────────
## A. RUN ON YOUR LAPTOP (VS Code)
## ─────────────────────────────

### Step 1 — Make sure Node.js is installed

Open the VS Code terminal (`Ctrl+`` `) and type:
```
node --version
```
If you see a version number like `v20.x.x`, you're good.

If not → download Node.js from: https://nodejs.org (choose LTS)

---

### Step 2 — Open the project folder in VS Code

Go to: **File → Open Folder → select the `MTC` folder**

---

### Step 3 — Open the terminal

Press `Ctrl + `` ` (the backtick key, top-left of keyboard)

---

### Step 4 — Install dependencies (first time only)

```bash
npm install
```

Wait a few seconds. You will see: `added 70 packages`.

> You only need to do this once. After that, skip to Step 5.

---

### Step 5 — Start the server

```bash
node server.js
```

You will see something like this printed in the terminal:

```
══════════════════════════════════════
  GSM DASHBOARD — REAL-TIME SERVER
══════════════════════════════════════

✅  Server running on port 3000

  📊  Dashboard (laptop):
      http://localhost:3000

  📱  From phones (same Wi-Fi):
      Dashboard : http://192.168.1.5:3000
      Mobile    : http://192.168.1.5:3000/mobile.html
```

> **Keep this terminal open.** Do not close it while you are using the dashboard.

---

### Step 6 — Open the dashboard

Open your browser and go to:
```
http://localhost:3000
```

You will see the GSM Dashboard with a **🔴 LIVE** status bar and all charts.

---

### Step 7 — Stop the server when done

Press `Ctrl + C` in the terminal.

---

## ─────────────────────────────
## B. CONNECT PHONES ON SAME WI-FI
## ─────────────────────────────

> Your laptop and all phones must be connected to the **same Wi-Fi network**.

### Step 1 — Find your laptop's IP address

In the VS Code terminal, run:
```
ipconfig
```

Look for the line that says:
```
IPv4 Address. . . . . . . : 192.168.x.x
```
(The number starts with 192.168 or 10.x or 172.x)

Or just look at the IP that was printed when you ran `node server.js` — it is shown there automatically.

---

### Step 2 — Open the dashboard on any phone

On any phone connected to the same Wi-Fi, open the browser and go to:
```
http://192.168.x.x:3000
```
(Replace `192.168.x.x` with your actual laptop IP)

---

### Step 3 — Open the mobile input form on Phone A

On Phone A, open the browser and go to:
```
http://192.168.x.x:3000/mobile.html
```

The **Phone A — Data Input** form will open.

You will see a green "Online" indicator at the top when it connects successfully.

---

### Step 4 — Submit a reading

On Phone A:
1. Slide or type the RSSI value (from phone settings or Network Cell Info app)
2. Tap Connected or Dropped for the call result
3. Enter SMS delay in seconds
4. Type the location name
5. Tap **Send Reading to Dashboard**

The laptop dashboard will update within 2 seconds automatically.

---

### How to get RSSI on Android

- Go to **Settings → About Phone → Status → SIM Status**
- Look for "Signal Strength" — note the dBm value (e.g., -72 dBm)
- Or install the free app: **Network Cell Info Lite** for a live reading

---

## ─────────────────────────────
## C. DEPLOY ON RENDER (Public URL)
## ─────────────────────────────

Render is a free cloud service. Once deployed, your dashboard will be available at a public URL like `https://gsm-dashboard.onrender.com`.

### Step 1 — Push your project to GitHub

1. Create a free account at https://github.com
2. Create a new repository called `gsm-dashboard`
3. In VS Code terminal, run:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/YOUR_USERNAME/gsm-dashboard.git
   git push -u origin main
   ```

> The `.gitignore` file in the project already excludes `node_modules` so it won't be uploaded.

---

### Step 2 — Create a free account on Render

Go to: https://render.com → Sign up (free)

---

### Step 3 — Deploy the project

1. Click **New → Web Service**
2. Connect your GitHub account
3. Select the `gsm-dashboard` repository
4. Fill in the settings:

   | Setting | Value |
   |---------|-------|
   | **Name** | gsm-dashboard |
   | **Runtime** | Node |
   | **Build Command** | `npm install` |
   | **Start Command** | `node server.js` |

5. Click **Create Web Service**

Render will deploy the project and give you a public URL.

---

### Step 4 — Use the deployed version

- Dashboard: `https://gsm-dashboard.onrender.com`
- Mobile input: `https://gsm-dashboard.onrender.com/mobile.html`

The mobile page will automatically point to the correct server URL — no changes needed.

> **Important:** Render's free tier uses ephemeral storage. This means `gsm_data.json` is reset when the server restarts. For persistent storage on Render, you would need a database (like MongoDB Atlas — ask for help if needed).

---

## ❓ Troubleshooting

| Problem | What to do |
|---------|------------|
| `node` or `npm` not found | Install Node.js from https://nodejs.org |
| `Cannot find module 'express'` | Run `npm install` in terminal |
| `Port 3000 is already in use` | Press `Ctrl+C` in all terminals and retry, or restart VS Code |
| Dashboard shows "Server offline" | Make sure `node server.js` is still running |
| Phone shows connection error | Check both devices are on the same Wi-Fi network |
| IP address not showing in terminal | Run `ipconfig` (Windows) manually to find it |
| Charts not loading | Check internet — Chart.js loads from Google CDN |

---

## API Reference (for testing or advanced use)

| Method | URL | What it does |
|--------|-----|-------------|
| GET | `/api/data` | Returns all readings |
| GET | `/api/latest` | Returns the newest reading only |
| GET | `/api/status` | Server health check |
| POST | `/api/data` | Submit a new reading |
| DELETE | `/api/data` | Clear all readings (reset) |

Example POST body:
```json
{
  "rssi": -72,
  "call_success": 1,
  "sms_delay": 3,
  "location": "Indoor - Library",
  "time": "10:30"
}
```

---

## Technical Stack

| Layer | Technology |
|-------|-----------|
| Backend | Node.js + Express |
| Frontend | HTML5, Vanilla CSS, Vanilla JavaScript |
| Charts | Chart.js 4.4.3 (CDN) |
| Fonts | Inter + JetBrains Mono (Google Fonts CDN) |
| Analysis | MATLAB (offline) |
| Data | JSON file (`data/gsm_data.json`) |
| Deployment | Render (free tier) |
