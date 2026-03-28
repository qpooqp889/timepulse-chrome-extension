# 🌱 TimePulse — Chrome 時間追蹤擴展

一款優雅的瀏覽器時間追蹤工具，幫助你看見自己的數位時間分佈。

## ✨ 功能特色

- ⏱️ **即時追蹤** — 切換分頁時自動開始/停止計時，精確到秒
- 📊 **視覺化統計** — 柱狀圖、甜甜圈圖，直觀看見時間分佈
- 🏷️ **智能分類** — 自動將網站分為生產力、社交、娛樂等類別
- ⏰ **限時提醒** — 50%/75%/90%/100% 各階段主動通知
- ☕ **番茄鐘** — 定时休息提醒，保护身心健康
- 💾 **本地存儲** — IndexedDB 本地持久化，無隱私顧慮
- 📤 **數據匯出** — 一鍵匯出 JSON，方便備份分析
- 🎨 **優雅 UI** — Emerald 綠色主題，極簡現代設計

## 📦 安裝方式

### 方法一：載入未封裝擴展（開發用）

1. 打開 Chrome，進入 `chrome://extensions/`
2. 開啟右上角「開發人員模式」
3. 點擊「載入未封裝項目」
4. 選擇本專案資料夾 `timepulse-chrome-extension/`
5. 看到 🌱 TimePulse 圖標出現在工具列即成功

### 方法二：封裝為 .crx（推薦長期使用）

```bash
# 在 Chrome 擴展頁面點擊「封裝擴展功能」
# 選擇 timepulse-chrome-extension 資料夾
# 產生 .crx 文件，拖入 Chrome 即可安裝
```

## 🗂️ 專案架構

```
TimePulse/
├── manifest.json          # 擴展配置 (Manifest V3)
├── pages/
│   ├── popup.html         # 彈出介面
│   └── popup.js           # Popup UI 邏輯
├── background/
│   ├── background.js      # Service Worker 主入口
│   ├── database.js        # IndexedDB CRUD
│   ├── classifier.js      # 網站分類引擎
│   └── tracker.js        # 核心追蹤邏輯
├── modules/
│   ├── stats.js           # 統計計算
│   ├── notifier.js        # 提醒通知
│   └── settings.js        # 設定管理
├── utils/
│   ├── constants.js       # 分類規則/常量
│   └── formatters.js      # 時間格式化
├── styles/
│   └── popup.css          # 全域樣式
└── assets/
    └── icons/             # 擴展圖標
```

## 🔧 技術棧

- **Manifest V3** — Chrome 擴展最新 API
- **IndexedDB** — 本地數據持久化
- **Vanilla JS (ES5)** — 無外部框架，輕量快速
- **Service Worker** — 後台運行，不影響效能
- **Canvas API** — 甜甜圈圖表渲染

## 🛠️ 開發

```bash
# 安裝依賴（用於生成圖標）
npm install

# 生成圖標
node generate-icons.js

# 修改代碼後，在 chrome://extensions 點擊 🔄 重新載入
```

## 📋 內建分類規則

| 分類 | 代表網站 |
|------|---------|
| 💼 生產力 | GitHub, Notion, Figma, Gmail, Slack, Linear... |
| 💬 社交 | Twitter/X, Reddit, LinkedIn, Discord, Telegram... |
| 🎬 娛樂 | YouTube, Netflix, Twitch, Spotify, Bilibili... |
| 📰 資訊 | Hacker News, Medium, Dev.to, BBC, TechCrunch... |
| 🛒 購物 | Amazon, Shopee, Taobao, eBay, Lazada... |

用戶可在設定中自訂增減。

## ⚠️ 注意事項

- 無痕模式預設不追蹤（可在設定中開啟）
- 數據完全存在本地，不上傳任何伺服器
- 閒置 5 分鐘自動暫停計時
- 每天 UTC 00:00 自動日結

## 📄 License

MIT
