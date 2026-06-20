# 🔍 Browser Fingerprint Audit

> Vanilla JavaScript diagnostic suite that exposes what enterprise anti-bot systems (Akamai, Cloudflare, PerimeterX) collect from your browser — zero dependencies, fully client-side.

![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-F7DF1E?style=flat-square&logo=javascript)
![Zero Dependencies](https://img.shields.io/badge/dependencies-zero-brightgreen?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

**Author:** [d3f4lt0](https://github.com/d3f4lt0)

---

## What This Is

Modern WAF bot detection doesn't rely on IP blocking alone — it operates a continuous browser telemetry pipeline that scores every session across dozens of signals. This tool runs that same diagnostic suite against your own browser, surfacing exactly what gets collected and how each signal maps to a real detection trigger.

Use cases:
- Security engineers auditing browser hardening posture
- Pentesters profiling their own tooling before engagements
- Researchers studying WAF fingerprinting mechanics
- Developers testing their own web applications for inadvertent automation signals

---

## Architecture

```
index.html
    │
    ├── audit.js              ← orchestrator, runs all modules in parallel
    │
    ├── modules/
    │   ├── environment.js    ← automation artifacts, headless signals
    │   ├── graphics.js       ← canvas hash, WebGL vendor/renderer
    │   └── behavioral.js     ← input events, timer resolution, sandbox detection
    │
    └── (no build step)       ← ES modules, runs directly in browser
```

All collection is **synchronous/local** — no data leaves the browser. No fetch calls, no beacons, no external dependencies.

---

## Detection Modules

### Module 1 — Environment Leaks (`environment.js`)

Audits automation artifacts injected by browser drivers and headless environments.

| Signal | What is checked | Risk level |
|---|---|---|
| `navigator.webdriver` | Boolean flag set by WebDriver protocol | 🔴 HIGH |
| `chrome.runtime` | Missing in headless Chromium builds | 🟡 MEDIUM |
| Automation globals | `__nightmare`, `_phantom`, `__webdriver_*` leaks | 🔴 HIGH |
| Plugin count | Headless Chrome ships with 0 plugins | 🔴 HIGH |
| `navigator.languages` | Empty array in most headless configurations | 🔴 HIGH |
| `hardwareConcurrency` | Unusually low core count signals VM | 🟡 MEDIUM |
| Permissions API mismatch | `permissions.query('notifications')` vs `Notification.permission` state conflict | 🔴 HIGH |

**WAF mapping:**

```
Akamai Bot Manager
  → "Sensor Data" payload includes webdriver flag + plugin entropy
  → Permission API mismatch contributes to anomaly score bucket

Cloudflare Bot Management
  → navigator.webdriver = true → immediate high bot score
  → chrome.runtime absence → JS fingerprint challenge trigger

PerimeterX
  → Global artifact scan runs on page load via injected script
  → Plugin/language entropy feeds device fingerprint classifier
```

---

### Module 2 — Hardware & Graphics Fingerprinting (`graphics.js`)

Renders a deterministic canvas scene and probes WebGL for GPU identity.

| Signal | What is checked | Risk level |
|---|---|---|
| Canvas hash | SHA-like hash of rendered pixel data | ℹ️ INFO |
| WebGL vendor | GPU vendor string (unmasked via extension) | 🟡 MEDIUM |
| WebGL renderer | Full GPU renderer string | 🔴 HIGH if virtual |
| SwiftShader/LLVMpipe | Software renderer = headless/VM environment | 🔴 HIGH |

**WAF mapping:**

```
Akamai Bot Manager
  → Canvas hash is one of ~60 signals in the device fingerprint envelope
  → Cross-session consistency check: same hash + rotating IP = suspicious
  → SwiftShader renderer string → immediate VM/headless classification

Cloudflare Bot Management
  → WebGL renderer feeds into CF-ray entropy scoring
  → "Microsoft Basic Render Driver" / "LLVMpipe" → challenge or block

PerimeterX / DataDome
  → Graphics fingerprint used for session stitching across IP rotations
  → Spoofed canvas (identical hash across all clients) is a known detection
     vector — PerimeterX maintains a blocklist of known-synthetic hashes
```

**Note on canvas spoofing:** injecting noise into canvas output to defeat fingerprinting produces a *different* signal — uniform noise distributions are themselves a fingerprint collected by advanced systems.

---

### Module 3 — Behavioral Capabilities (`behavioral.js`)

Inspects how input event infrastructure is natively structured — not what events fire, but how the browser declares support for them.

| Signal | What is checked | Risk level |
|---|---|---|
| Touch support consistency | `ontouchstart` vs `maxTouchPoints` mismatch | 🟡 MEDIUM |
| Timer resolution | `performance.now()` delta — zero = sandboxed | 🟡 MEDIUM |
| MouseEvent declaration | Native vs injected MouseEvent constructor | ℹ️ INFO |
| Iframe sandbox | `window.top !== window.self` | 🟡 MEDIUM |
| DevTools heuristic | `debugger` statement timing gap > 160ms | ℹ️ INFO |

**WAF mapping:**

```
Akamai Bot Manager
  → Touch/mouse inconsistency contributes to "device type coherence" score
  → Timer resolution anomalies detected in high-frequency sensor polling
  → Iframe embedding signals non-standard page load flow

Cloudflare Turnstile / Bot Management
  → Behavioral baseline established over first 3-5 interactions
  → maxTouchPoints=0 on a declared mobile UA → immediate mismatch flag
  → Devtools timing heuristic not collected directly by CF but indicates
     investigator/automation context

DataDome
  → Specializes in behavioral scoring — mouse event listener structure
     and event propagation paths are primary classification signals
```

---

## Risk Score Reference

| Badge | Meaning |
|---|---|
| 🔴 `HIGH` | Strong automation signal — collected and weighted heavily by all major WAFs |
| 🟡 `MEDIUM` | Contextual signal — weighted in combination with other factors |
| 🟢 `OK` | Signal present and consistent with a real browser session |
| ℹ️ `INFO` | Collected for fingerprinting but not a direct risk indicator |

---

## Setup & Usage

Zero build step — ES modules run natively in modern browsers.

```bash
# Clone
git clone https://github.com/d3f4lt0/fingerprint-audit.git
cd fingerprint-audit

# Serve (any static server works)
npx serve .
# or
python3 -m http.server 8000
```

Open `http://localhost:8000` — audit runs automatically on page load.

---

## Dashboard Output

```
🔍 Browser Fingerprint Audit

ENVIRONMENT
  webdriver         [OK]    value: false
  chromeRuntime     [OK]    value: true
  automationGlobals [OK]    value: "none"
  headless
    plugins         [OK]    value: 5
    languages       [OK]    value: ["en-US","en"]
    hardwareConcurrency [OK] value: 8
  permissionsBehavior [OK]  value: "prompt"

GRAPHICS
  canvasHash              value: "3f8a2c1d"
                          note: Unique per GPU+driver combo
  webGL         [OK]
    vendor:   Google Inc. (NVIDIA)
    renderer: ANGLE (NVIDIA GeForce RTX 3080 ...)

BEHAVIORAL
  touchSupport    [OK]    maxTouchPoints: 0, ontouchstart: false
  timerResolution [OK]    value: "0.100000ms"
  iframeSandbox   [OK]    value: false
  devtoolsHeuristic       value: false
```

---

## Project Structure

```
fingerprint-audit/
├── index.html              # Dashboard UI + renderer
├── audit.js                # Orchestrator — parallel module execution
├── modules/
│   ├── environment.js      # Automation artifact detection
│   ├── graphics.js         # Canvas hash + WebGL fingerprint
│   └── behavioral.js       # Input event + timer + sandbox audit
└── README.md
```

---

## Companion Project

Defensive backend middleware this tool helps audit against:
**[anti-bot-engine](https://github.com/d3f4lt0/anti-bot-engine)** — Go middleware stack with Token Bucket + Burst Entropy Detection + Honeypot trapping.

---

## License

MIT © [d3f4lt0](https://github.com/d3f4lt0)
