# 🌱 TimePulse

### [繁體中文](./README.md) | English | [简体中文](./README.zh-CN.md)

An elegant browser time tracking extension that helps you visualize your digital time footprint.

---

## ✨ Features

- ⏱️ **Real-time Tracking** — Auto start/stop when switching tabs, second-level precision
- 📊 **Visual Statistics** — Bar charts & donut charts to see time distribution at a glance
- 🏷️ **Smart Classification** — Auto-categorizes sites into Productive, Social, Entertainment & more
- ⏰ **Limit Alerts** — Proactive notifications at 50%/75%/90%/100% thresholds
- ☕ **Pomodoro Timer** — Built-in break reminders to protect your wellbeing
- 💾 **Local Storage** — All data stored in IndexedDB, zero privacy concerns
- 📤 **Data Export** — One-click JSON export for backup & analysis
- 🎨 **Beautiful UI** — Emerald green theme, minimalist & modern design

## 📦 Installation

### Method 1: Load Unpacked (Development)

1. Open Chrome → go to `chrome://extensions/`
2. Enable **Developer Mode** (top-right toggle)
3. Click **Load unpacked**
4. Select the `timepulse-chrome-extension/` folder
5. 🌱 icon appears in toolbar — you're ready!

### Method 2: Package as .crx (Recommended for Long-term Use)

In Chrome Extensions page → **Pack extension** → select `timepulse-chrome-extension/` → drag the generated `.crx` into Chrome.

## 🗂️ Project Structure

```
TimePulse/
├── manifest.json           # Extension config (Manifest V3)
├── pages/
│   ├── popup.html         # Popup UI
│   └── popup.js           # Popup logic
├── background/
│   └── background.js      # Service Worker (all modules inlined)
├── styles/
│   └── popup.css          # Global styles
└── assets/
    └── icons/            # Extension icons
```

## 🔧 Tech Stack

- **Manifest V3** — Latest Chrome Extension API
- **IndexedDB** — Local persistent storage
- **Vanilla JS (ES5)** — No frameworks, lightweight & fast
- **Service Worker** — Runs in background, zero performance impact
- **Canvas API** — Donut chart rendering

## 🛠️ Development

```bash
# Install dependencies (for icon generation)
npm install

# Generate icons
node generate-icons.js

# After editing code, click 🔄 Reload in chrome://extensions/
```

## 📋 Built-in Site Categories

| Category | Example Sites |
|----------|--------------|
| 💼 Productive | GitHub, Notion, Figma, Gmail, Slack, Linear... |
| 💬 Social | Twitter/X, Reddit, LinkedIn, Discord, Telegram... |
| 🎬 Entertainment | YouTube, Netflix, Twitch, Spotify, Bilibili... |
| 📰 News | Hacker News, Medium, Dev.to, BBC, TechCrunch... |
| 🛒 Shopping | Amazon, Shopee, Taobao, eBay, Lazada... |

Users can add/remove domains in Settings.

## ⚠️ Notes

- Incognito mode is excluded by default (toggle in Settings)
- All data stays local — never sent to any server
- Idle detection pauses tracking after 5 minutes

## 📄 License

MIT
