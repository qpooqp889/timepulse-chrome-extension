# 🌱 TimePulse — Chrome 時間追蹤擴展

## 1. Concept & Vision

**TimePulse** 是一款優雅的瀏覽器時間追蹤工具，像心跳一樣記錄你的數位生活節奏。
不同於冷冰冰的數據報表，它用柔和的漸層色彩和流暢動畫讓你看見自己的時間分佈，
像看見一天的能量圖譜一樣，直觀且激勵人心。核心理念：**看見時間，才能管理時間。**

---

## 2. Design Language

### 🎨 美學方向
參考綠色環保 + 極簡數據視覺化風格，類似 Linear App 的乾淨精緻感。
大量留白、輕盈的卡片、微妙的陰影，數據用顏色說故事而非冰冷的數字牆。

### 🌈 色彩系統
```
Primary:     #10B981  (Emerald 綠 — 生機/成長)
Secondary:   #6366F1  (Indigo 藍 — 專注/深度)
Accent:      #F59E0B  (Amber 橙 — 警示/超時)
Danger:      #EF4444  (Red 紅 — 危險/過度)
Background:  #F8FAFC  (淺灰白)
Surface:     #FFFFFF  (純白卡片)
Text:        #1E293B  (深灰)
Muted:       #94A3B8  (淺灰文字)

時間分類色彩:
  生產力 (Productive):   #10B981
  社交 (Social):         #6366F1
  娛樂 (Entertainment):  #F59E0B
  資訊 (News):           #0EA5E9
  購物 (Shopping):       #EC4899
  其他 (Other):          #94A3B8
```

### 📝 字體
- 顯示數字: **JetBrains Mono** (等寬，數據清晰)
- UI 文字: **Inter** (清晰現 代)
- Fallback: system-ui, sans-serif

### 🖼️ 圖標
Material Design Icons (mdi) via CDN，用 `@mdi/font` 或 SVG sprite
主要圖標：
- `mdi-clock-outline` — 總覽
- `mdi-chart-bar` — 統計
- `mdi-cog` — 設定
- `mdi-alarm` — 限時
- `mdi-coffee` — 休息提醒
- `mdi-folder` — 分類

### 📐 動效哲學
- 過渡: 200ms ease-out（快速響應，不拖沓）
- 卡片懸停: `transform: translateY(-2px)` + shadow 加深
- 數據載入: 漸現動畫（fade + scale from 0.95）
- 計時器: 每秒平穩更新，數字無跳躍感
- 彈出提醒: 從右側滑入，auto-dismiss 3秒

---

## 3. Layout & Structure

### 📂 檔案架構（每功能一個 JS 模組）
```
/TimePulse/
├── manifest.json              # 擴展配置 (Manifest V3)
├── popup.html                 # 主彈出介面
├── popup.js                   # 彈出 UI 邏輯（入口）
├── styles/
│   └── popup.css              # 所有樣式
├── background/
│   ├── background.js          # Service Worker 主入口
│   ├── tracker.js            # 時間追蹤邏輯
│   ├── database.js            # IndexedDB CRUD 操作
│   └── classifier.js         # 網站分類引擎
├── modules/
│   ├── stats.js               # 統計數據計算
│   ├── notifier.js            # 提醒/通知模組
│   └── settings.js            # 設定管理（讀/寫/監聽）
├── pages/
│   ├── popup.html             # 主彈出
│   ├── stats.html             # 統計視圖
│   └── settings.html           # 設定視圖
├── assets/
│   └── icons/                 # 擴展圖標（16/32/48/128）
└── utils/
    ├── formatters.js          # 時間格式化
    └── constants.js           # 分類規則/常量
```

### 🗺️ 介面佈局（popup.html — 三視圖）

**視圖 A: 總覽（預設）**
```
┌─────────────────────────────────┐
│  🌱 TimePulse     [⚙️] [📊]    │  ← Header
├─────────────────────────────────┤
│  ⏱️ 今日線上時間                 │
│     3h 24m 15s                  │  ← 主計時器（大）
│  ▓▓▓▓▓▓▓▓░░░░░░  70%           │  ← 限時進度條
├─────────────────────────────────┤
│  📂 網站分類                     │
│  生產力 ████████████░░  2h 12m  │
│  社交   ████░░░░░░░░░░   38m    │
│  娛樂   ████░░░░░░░░░░   34m    │
│  其他   ██░░░░░░░░░░░░   12m    │
├─────────────────────────────────┤
│  🏆 今日TOP網站                  │
│  1. github.com      1h 22m     │
│  2. twitter.com      45m       │
│  3. notion.so        38m       │
└─────────────────────────────────┘
```

**視圖 B: 統計（📊按鈕切換）**
- 本週/本月視圖切換
- 柱狀圖：每日線上總時長
- 餅圖：分類佔比
- 趨勢線：專注度變化

**視圖 C: 設定（⚙️按鈕切換）**
- 每日限時設定（滑桿 + 輸入）
- 分類網站名單管理（新增/刪除）
- 休息提醒開關 + 頻率設定
- 數據匯出（JSON）
- 數據清除

---

## 4. Features & Interactions

### 4.1 核心功能：時間追蹤

**邏輯：**
- `background.js` 監聽 `chrome.tabs.onActivated` 和 `chrome.webNavigation.onCompleted`
- 每次切換分頁，停止當前計時，啟動新計時
- 每 60 秒主動存檔一次（避免關閉丢失）
- 進入閒置（Idle）超過 5 分鐘 → 自動暫停計時
- 結束當天（UTC 00:00）自動日結，存歷史

**追蹤的數據：**
```js
{
  url: "https://github.com/user/repo",
  domain: "github.com",
  title: "GitHub",
  category: "productive",
  date: "2026-03-28",       // UTC 日期
  seconds: 4820,            // 當日累計秒數
  sessions: 3,              // 當日訪問次數
  lastSeen: 1743175200      // Unix timestamp
}
```

**⚠️ Edge Cases：**
- 同一網站多個分頁 → 只計算第一個活躍分頁
- 瀏覽器關閉 → Service Worker 卸載前自動 flush 數據
- 無痕模式 → 可設定跳過追蹤

---

### 4.2 網站分類引擎（classifier.js）

**內建分類規則（可自訂）：**
```js
CATEGORIES = {
  productive: {
    label: "💼 生產力",
    color: "#10B981",
    domains: [
      "github.com", "gitlab.com", "notion.so", "figma.com",
      "docs.google.com", "mail.google.com", "slack.com",
      "linear.app", "asana.com", "trello.com"
    ]
  },
  social: {
    label: "💬 社交",
    color: "#6366F1",
    domains: [
      "twitter.com", "x.com", "facebook.com", "instagram.com",
      "reddit.com", "linkedin.com", "discord.com", "t.me"
    ]
  },
  entertainment: {
    label: "🎬 娛樂",
    color: "#F59E0B",
    domains: [
      "youtube.com", "netflix.com", "twitch.tv",
      "bilibili.com", "spotify.com", "soundcloud.com"
    ]
  },
  news: {
    label: "📰 資訊",
    color: "#0EA5E9",
    domains: [
      "news.ycombinator.com", "reddit.com/r/news",
      "bbc.com", "reuters.com", "techcrunch.com"
    ]
  },
  shopping: {
    label: "🛒 購物",
    color: "#EC4899",
    domains: [
      "amazon.com", "shopee.tw", "taobao.com",
      "ebay.com", "etsy.com", "lazada.com"
    ]
  }
}
```

**分類邏輯：**
1. 精確匹配二級域名（如 `github.com`）
2. 萬用字元匹配（如 `*.google.com` → productive）
3. 未匹配 → 預設 `other`

---

### 4.3 每日限時提醒（notifier.js）

**觸發條件：**
- 設定每日限時（預設 4h，可調整 1-12h）
- 每使用 50%、75%、90%、100% 發送一次通知
- 超時後每 30 分鐘提醒一次（可關閉）

**通知外觀（Chrome Notification API）：**
```
🌱 TimePulse
你今天已上網 3h，使用了限時的 75%
還有 1h 剩餘，合理分配吧！
[查看詳情]  [暫停提醒 1h]
```

---

### 4.4 強制休息提醒（Break Reminder）

**番茄鐘邏輯：**
- 每連續工作 N 分鐘（預設 25min，可設定）
- 提醒一次：「該休息了！站起來走走吧 ☕」
- 可設定休息時長（預設 5min）
- 休息期間計時器暫停（需手動確認結束休息）

**兩種模式：**
1. **主動模式**：計時器倒數，時間到主動提醒
2. **被動模式**：只在即將超時前提醒

---

### 4.5 統計視圖（stats.js + stats.html）

**本週視圖：**
- 柱狀圖：每日線上時長（Mon-Sun）
- 顯示每日 Top 3 網站
- 週總結：總時長、平均每日、Peak Day

**本月視圖：**
- 日曆熱力地圖（GitHub 風格）
- 分類月榜：TOP 5 最常用網站
- 環比上月：增加/減少百分比

---

### 4.6 設定面板（settings.js + settings.html）

**可調參數：**
| 設定項 | 預設值 | 範圍 |
|--------|--------|------|
| 每日時限 | 4h | 1-12h |
| 工作時段 | 09:00-18:00 | 可設 |
| 番茄時長 | 25min | 5-60min |
| 休息時長 | 5min | 1-30min |
| 閒置超時 | 5min | 1-30min |
| 通知開關 | ON | ON/OFF |
| 休息提醒開關 | ON | ON/OFF |

**數據管理：**
- 匯出：下載 `timepulse_export_YYYYMMDD.json`
- 清除：二次確認後刪除 IndexedDB 全部數據
- 保留天數：可設定只保留 N 天內數據

---

## 5. Component Inventory

### 5.1 主計時器卡片（TimerCard）
- **Default**: 大字顯示 `HH:MM:SS`，下方分類色彩條
- **Hover**: 卡片輕微上浮
- **Running**: 左側綠色 pulse 動畫指示燈
- **Paused**: 數字變灰 + 「已暫停」標籤
- **Overtime**: 數字變紅 + 警示震動動效

### 5.2 限時進度條（ProgressBar）
- 預設：灰底漸變填滿（依照分類色彩）
- 50%：`#10B981`（安全）
- 75%：`#F59E0B`（警告）
- 90%：`#EF4444`（危險）
- 100%：滿格 + 閃爍動效

### 5.3 網站列表項（SiteListItem）
- 左側：分類色彩小方塊
- 中間：網站名 + 當日時長
- 右側：Mini 橫條比例圖
- Hover：顯示「刪除」微按鈕

### 5.4 開關按鈕（ToggleSwitch）
- Off：灰色滑塊左側
- On：綠色滑塊右側 + 輕微彈簧動效
- Disabled：半透明不可點擊

### 5.5 分類柱（CategoryBar）
- 高度固定，寬度按比例
- Hover：顯示百分比浮層
- 點擊：展開該分類所有網站列表

---

## 6. Technical Approach

### 🔧 技術棧
- **Manifest V3**（Chrome Extension）
- **IndexedDB**（本地持久化，使用 `idb` 封裝庫的簡化實現）
- **JavaScript ES5**（兼容優先，無需 Babel）
- **Material Design Icons**（CDN 或 inline SVG）
- **無外部框架**（純原生 JS，輕量快速）

### 🗃️ IndexedDB Schema

```js
DB: "TimePulseDB"
Version: 1

ObjectStore: "sessions"
  keyPath: "id" (auto-increment)
  Indexes:
    - "domain" (unique: false)
    - "date" (unique: false)
    - "category" (unique: false)

  Record: {
    id: auto,
    domain: "github.com",
    title: "GitHub",
    category: "productive",
    date: "2026-03-28",
    seconds: 4820,
    sessions: 3,
    lastSeen: 1743175200,
    updatedAt: 1743175200
  }

ObjectStore: "settings"
  keyPath: "key"
  Record: { key: "dailyLimit", value: 14400 }
  Record: { key: "pomodoroWork", value: 1500 }
  Record: { key: "pomodoroBreak", value: 300 }
  Record: { key: "idleTimeout", value: 300 }
  Record: { key: "notifications", value: true }
  Record: { key: "breakReminders", value: true }
```

### 🔄 通訊機制
- `background.js ↔ popup.js`: `chrome.runtime.sendMessage` / `onMessage`
- `popup.js ↔ stats.js`: 直接函數調用（同一 popup 上下文）
- `background.js → Notification`: `chrome.notifications.create`

### ⚡ 效能考量
- Service Worker 每分鐘喚醒不超過 1 次
- IndexedDB 寫操作批次化（每 60 秒寫一次，而非實時）
- Popup 打開時一次性讀取全量數據，不做持續輪詢
- 圖表渲染使用 Canvas 而非 SVG（大量數據點時效能更好）

---

## 7. 驗收標準

- [ ] 擴展可正常安裝到 Chrome（載入未封裝擴展）
- [ ] 切換分頁時計時器正確更新（誤差不超過 2 秒）
- [ ] 關閉瀏覽器後數據不丢失（IndexedDB 持久化）
- [ ] 每日限時到達時觸發 Chrome 通知
- [ ] Popup 三個視圖正確切換
- [ ] 分類規則正確識別主要網站
- [ ] 統計頁面本週柱狀圖正確渲染
- [ ] 設定修改後即時生效
- [ ] 所有 JS 模組獨立，無循環依賴
- [ ] 純 ES5 語法，Chrome 72+ 全相容
