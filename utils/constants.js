// ============================================================
// constants.js — 分類規則、顏色常量、預設設定
// ============================================================

var CATEGORIES = {
    productive: {
        label: "💼 生產力",
        color: "#10B981",
        domains: [
            "github.com", "gitlab.com", "gitee.com",
            "notion.so", "figma.com", "excalidraw.com",
            "docs.google.com", "mail.google.com",
            "slack.com", "linear.app", "asana.com",
            "trello.com", "monday.com", "jira.atlassian.com",
            "zapier.com", "make.com", "notion.so",
            "miro.com", "canva.com", "dropbox.com",
            "drive.google.com", "office.com", "outlook.live.com",
            "protonmail.com", "hey.com"
        ]
    },
    social: {
        label: "💬 社交",
        color: "#6366F1",
        domains: [
            "twitter.com", "x.com", "facebook.com",
            "instagram.com", "threads.net",
            "reddit.com", "linkedin.com", "discord.com",
            "t.me", "web.telegram.org", "whatsapp.com",
            "signal.org", "snapchat.com", "tiktok.com",
            "weibo.com", "pinterest.com", "tumblr.com",
            "mastodon.social", "bsky.app"
        ]
    },
    entertainment: {
        label: "🎬 娛樂",
        color: "#F59E0B",
        domains: [
            "youtube.com", "youtu.be",
            "netflix.com", "twitch.tv", "kick.com",
            "bilibili.com", "spotify.com", "soundcloud.com",
            "vimeo.com", "dailymotion.com", "crunchyroll.com",
            "disneyplus.com", "primevideo.com", "hbomax.com",
            "9gag.com", "imgur.com", "giphy.com"
        ]
    },
    news: {
        label: "📰 資訊",
        color: "#0EA5E9",
        domains: [
            "news.ycombinator.com", "theguardian.com",
            "bbc.com", "reuters.com", "techcrunch.com",
            "theverge.com", "wired.com", "ars TECHNICA.com",
            "medium.com", "dev.to", "hashnode.com",
            " Lobste.rs", "hn.algolia.com",
            "feeds.feedburner.com", "feeds.bbci.co.uk"
        ]
    },
    shopping: {
        label: "🛒 購物",
        color: "#EC4899",
        domains: [
            "amazon.com", "amazon.co.jp", "amazon.co.uk",
            "shopee.tw", "taobao.com", "tmall.com",
            "ebay.com", "etsy.com", "lazada.com",
            "aliexpress.com", "walmart.com", "target.com",
            "bestbuy.com", "newegg.com", "costco.com"
        ]
    },
    other: {
        label: "📁 其他",
        color: "#94A3B8",
        domains: []
    }
};

// 預設設定
var DEFAULT_SETTINGS = {
    dailyLimit: 14400,         // 4小時，秒為單位
    pomodoroWork: 1500,        // 25分鐘
    pomodoroBreak: 300,         // 5分鐘
    idleTimeout: 300,          // 5分鐘 idle 視為離開
    notifications: true,       // 通知開關
    breakReminders: true,       // 休息提醒開關
    breakInterval: 1500,       // 每25分鐘提醒休息
    trackIncognito: false,      // 無痕模式不追蹤
    retentionDays: 90          // 數據保留天數
};

// 計時器狀態
var TrackerState = {
    currentDomain: null,
    currentTitle: null,
    currentTabId: null,
    startTime: null,
    elapsedSeconds: 0,
    isIdle: false,
    isPaused: false,
    lastSaveTime: null,
    dailyTotal: 0,
    breakActive: false,
    breakStartTime: null
};

// 通知級別閾值
var NOTIFY_THRESHOLDS = [0.5, 0.75, 0.9, 1.0];
