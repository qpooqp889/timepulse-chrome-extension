// ============================================================
// notifier.js — 提醒/通知模組
// ============================================================

var _notifierSettings = null;
var _pomodoroInterval = null;
var _pomodoroStartTime = null;
var _lastBreakNotifyTime = null;

/**
 * 初始化通知模組
 * @param {object} settings
 */
function initNotifier(settings) {
    _notifierSettings = settings || {};
    startBreakReminder();
}

/**
 * 開始休息提醒計時器
 */
function startBreakReminder() {
    if (_pomodoroInterval) {
        clearInterval(_pomodoroInterval);
        _pomodoroInterval = null;
    }

    if (!_notifierSettings || !_notifierSettings.breakReminders) return;

    var intervalMs = (_notifierSettings.breakInterval || 1500) * 1000; // 預設25min

    _pomodoroInterval = setInterval(function() {
        checkBreakReminder();
    }, intervalMs);
}

/**
 * 停止休息提醒
 */
function stopBreakReminder() {
    if (_pomodoroInterval) {
        clearInterval(_pomodoroInterval);
        _pomodoroInterval = null;
    }
}

/**
 * 檢查是否該提醒休息
 */
function checkBreakReminder() {
    if (!_notifierSettings || !_notifierSettings.breakReminders) return;
    if (!_trackerState || _trackerState.breakActive) return;

    // 避免重複提醒（5分鐘內只提醒一次）
    var now = Date.now();
    if (_lastBreakNotifyTime && (now - _lastBreakNotifyTime) < 300000) return;

    var workSeconds = _notifierSettings.pomodoroWork || 1500;
    var breakSeconds = _notifierSettings.pomodoroBreak || 300;

    var title = "☕ 休息一下！";
    var msg = "你已連續工作 " + formatTimeHuman(workSeconds) + "，站起來走走吧！\n";
    msg += "休息 " + formatTimeHuman(breakSeconds) + " 讓效率更高 🌿";

    _lastBreakNotifyTime = now;

    notify({
        id: "timepulse_break",
        title: title,
        message: msg,
        iconUrl: "assets/icons/icon128.png",
        buttons: [
            { title: "🛑 開始休息" },
            { title: "⏱️ 稍後提醒" }
        ]
    });
}

/**
 * 創建休息提醒通知
 * @param {object} opts
 */
function notify(opts) {
    if (!_notifierSettings || _notifierSettings.notifications === false) return;

    var notifOpts = {
        type: "basic",
        iconUrl: opts.iconUrl || "assets/icons/icon128.png",
        title: opts.title || "TimePulse",
        message: opts.message || "",
        priority: 1
    };

    if (opts.buttons && opts.buttons.length > 0) {
        notifOpts.buttons = opts.buttons;
    }

    try {
        chrome.notifications.create(opts.id || "timepulse_notif", notifOpts, function() {
            // created
        });
    } catch (e) {
        console.error("[TimePulse] 通知錯誤:", e);
    }
}

/**
 * 發送超時提醒
 * @param {number} overSeconds 超時秒數
 */
function notifyOvertime(overSeconds) {
    var title = "🚨 TimePulse — 今日限時已過";
    var msg = "已超時 " + formatTimeHuman(overSeconds) + "，記得適當休息喔！";
    notify({
        id: "timepulse_overtime",
        title: title,
        message: msg
    });
}

/**
 * 發送每日總結通知（可選：每天固定時間發送）
 * @param {object} summaryData { totalSeconds, topDomain, productiveSeconds }
 */
function notifyDailySummary(summaryData) {
    if (!_notifierSettings || !_notifierSettings.notifications) return;

    var title = "🌱 TimePulse — 今日報告";
    var msg = "今日線上: " + formatTimeHuman(summaryData.totalSeconds) + "\n";
    msg += "最常用: " + (summaryData.topDomain || "—") + "\n";
    if (summaryData.productiveSeconds) {
        msg += "生產力: " + formatTimeHuman(summaryData.productiveSeconds);
    }

    notify({
        id: "timepulse_daily_summary",
        title: title,
        message: msg
    });
}

/**
 * 更新通知設定
 * @param {object} newSettings
 */
function updateNotifierSettings(newSettings) {
    _notifierSettings = newSettings;
    startBreakReminder(); // 重啟計時器
}

/**
 * 處理通知按鈕點擊
 * @param {string} buttonIndex
 * @param {string} notificationId
 */
function onNotificationButtonClicked(notificationId, buttonIndex) {
    if (notificationId === "timepulse_break") {
        if (buttonIndex === 0) {
            // 開始休息
            startBreak();
            var breakSeconds = (_notifierSettings && _notifierSettings.pomodoroBreak) || 300;
            var breakMsg = "休息中... " + formatTimeHuman(breakSeconds) + " 後再繼續 🌿";
            notify({
                id: "timepulse_on_break",
                title: "☕ 休息模式開啟",
                message: breakMsg
            });
        } else if (buttonIndex === 1) {
            // 稍後提醒（推遲15分鐘）
            _lastBreakNotifyTime = Date.now() - ((_notifierSettings.breakInterval || 1500) - 900) * 1000;
        }
    }

    // 關閉通知
    try {
        chrome.notifications.clear(notificationId, function() {});
    } catch (e) {}
}

/**
 * 處理通知關閉
 * @param {string} notificationId
 */
function onNotificationClosed(notificationId) {
    // 可擴展：記錄用戶忽略的通知次數
}
