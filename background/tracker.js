// ============================================================
// tracker.js — 核心時間追蹤邏輯
// ============================================================

var _trackerState = null;
var _settings = null;
var _tickInterval = null;
var _saveInterval = null;
var _lastActiveTabId = null;

/**
 * 初始化追蹤器（由 background.js 呼叫）
 * @param {object} settings
 */
function initTracker(settings) {
    _settings = settings || {};
    _trackerState = {
        currentDomain: null,
        currentTitle: null,
        currentTabId: null,
        startTime: null,
        elapsedSeconds: 0,
        isIdle: false,
        isPaused: false,
        lastSaveTime: null,
        breakActive: false,
        breakStartTime: null
    };

    // 恢復當日計時（如果瀏覽器重啟）
    restoreTodaySession();

    // 啟動計時器
    startTicker();

    // 啟動定期存檔
    startAutoSave();

    console.log("[TimePulse] 追蹤器已初始化");
}

/**
 * 啟動每秒計時器
 */
function startTicker() {
    if (_tickInterval) clearInterval(_tickInterval);
    _tickInterval = setInterval(function() {
        tick();
    }, 1000);
}

/**
 * 停止計時器
 */
function stopTicker() {
    if (_tickInterval) {
        clearInterval(_tickInterval);
        _tickInterval = null;
    }
}

/**
 * 每秒執行一次的邏輯
 */
function tick() {
    if (!_trackerState) return;
    if (_trackerState.isIdle) return;
    if (_trackerState.isPaused) return;
    if (_trackerState.breakActive) return;

    _trackerState.elapsedSeconds++;
    _trackerState.dailyTotal = (_trackerState.dailyTotal || 0) + 1;

    // 發送更新到 popup
    broadcastState();

    // 檢查限時閾值
    checkLimitThresholds();
}

/**
 * 廣播當前狀態到所有打開的 popup
 */
function broadcastState() {
    var state = getCurrentState();
    chrome.runtime.sendMessage({
        type: "TRACKER_STATE_UPDATE",
        data: state
    }, function() {
        // ignore error (popup might be closed)
    });
}

/**
 * 發送通知
 */
function sendNotification(title, message, buttons) {
    if (!_settings || _settings.notifications === false) return;

    var opts = {
        type: "basic",
        iconUrl: "assets/icons/icon128.png",
        title: title,
        message: message,
        priority: 2
    };

    if (buttons && buttons.length > 0) {
        opts.buttons = buttons;
    }

    try {
        chrome.notifications.create("timepulse_" + Date.now(), opts, function(id) {
            // notification created
        });
    } catch (e) {
        console.error("[TimePulse] 通知錯誤:", e);
    }
}

/**
 * 檢查限時閾值
 */
function checkLimitThresholds() {
    if (!_settings || !_settings.dailyLimit) return;

    var total = (_trackerState && _trackerState.dailyTotal) || 0;
    var limit = parseInt(_settings.dailyLimit, 10);
    var ratio = total / limit;

    // 每個閾值只通知一次（用 sessionStorage 追蹤）
    var notifiedKey = "notified_" + getTodayUTC() + "_" + Math.floor(ratio * 100);
    if (sessionStorage && sessionStorage.getItem(notifiedKey)) return;

    for (var i = 0; i < NOTIFY_THRESHOLDS.length; i++) {
        var threshold = NOTIFY_THRESHOLDS[i];
        if (ratio >= threshold) {
            var percent = Math.round(threshold * 100);
            var remaining = Math.max(0, limit - total);
            var title = "🌱 TimePulse — " + percent + "% 限時提醒";
            var msg;
            if (percent === 50) {
                msg = "時間已過半！今天上網 " + formatTimeHuman(total) + "，繼續保持喔 💪";
            } else if (percent === 75) {
                msg = "使用已達 75%！剩下約 " + formatTimeHuman(remaining) + "，且用且珍惜 ⚖️";
            } else if (percent === 90) {
                msg = "⚠️ 使用已達 90%！只剩 " + formatTimeHuman(remaining) + "，準備收尾了！";
            } else if (percent >= 100) {
                msg = "🚨 今日限時已用完！適當休息，讓眼睛和思維都放鬆一下吧 🌿";
            }

            if (msg) {
                sendNotification(title, msg);
                if (sessionStorage) {
                    sessionStorage.setItem(notifiedKey, "1");
                }
            }
        }
    }
}

/**
 * 處理分頁切換
 * @param {number} tabId
 */
function onTabChanged(tabId) {
    if (!_trackerState) return;
    if (tabId === _lastActiveTabId) return;

    // 先儲存當前 session
    if (_trackerState.currentDomain && _trackerState.elapsedSeconds > 0) {
        saveCurrentSession();
    }

    _lastActiveTabId = tabId;

    chrome.tabs.get(tabId, function(tab) {
        if (!tab || !tab.url || tab.url.startsWith("chrome://") || tab.url.startsWith("about:")) {
            _trackerState.currentDomain = null;
            _trackerState.currentTitle = null;
            _trackerState.currentTabId = null;
            _trackerState.elapsedSeconds = 0;
            _trackerState.startTime = null;
            broadcastState();
            return;
        }

        _trackerState.currentTabId = tabId;
        _trackerState.currentDomain = extractDomain(tab.url);
        _trackerState.currentTitle = tab.title || _trackerState.currentDomain;
        _trackerState.elapsedSeconds = 0;
        _trackerState.startTime = Date.now();
        _trackerState.isIdle = false;

        broadcastState();
    });
}

/**
 * 儲存當前 session 到 IndexedDB
 */
function saveCurrentSession() {
    if (!_trackerState || !_trackerState.currentDomain) return;

    var sessionData = {
        domain: _trackerState.currentDomain,
        title: _trackerState.currentTitle || _trackerState.currentDomain,
        category: classifyURL("https://" + _trackerState.currentDomain),
        date: getTodayUTC(),
        seconds: _trackerState.elapsedSeconds,
        lastSeen: Date.now()
    };

    saveSession(sessionData, function(ok) {
        if (ok) {
            _trackerState.elapsedSeconds = 0;
            _trackerState.lastSaveTime = Date.now();
        }
    });
}

/**
 * 啟動自動存檔（每60秒一次）
 */
function startAutoSave() {
    if (_saveInterval) clearInterval(_saveInterval);
    _saveInterval = setInterval(function() {
        saveCurrentSession();
    }, 60000);
}

/**
 * 從 IndexedDB 恢復今日 session 總時長
 */
function restoreTodaySession() {
    var today = getTodayUTC();
    getDailySessions(today, function(merged) {
        var total = 0;
        var domains = Object.keys(merged);
        for (var i = 0; i < domains.length; i++) {
            total += merged[domains[i]].seconds;
        }
        if (_trackerState) {
            _trackerState.dailyTotal = total;
        }
        console.log("[TimePulse] 恢復今日總時長: " + formatTimeHuman(total));
    });
}

/**
 * 處理閒置狀態
 * @param {string} state "active" | "idle" | "locked"
 */
function onIdleStateChanged(state) {
    if (!_trackerState) return;

    if (state === "idle" || state === "locked") {
        _trackerState.isIdle = true;
        // 儲存 session
        if (_trackerState.elapsedSeconds > 0) {
            saveCurrentSession();
        }
        _trackerState.elapsedSeconds = 0;
    } else if (state === "active") {
        _trackerState.isIdle = false;
        // 重新開始計時
        if (_trackerState.currentDomain) {
            _trackerState.startTime = Date.now();
        }
    }
    broadcastState();
}

/**
 * 處理休息模式
 */
function startBreak() {
    if (!_trackerState) return;
    if (_trackerState.elapsedSeconds > 0) {
        saveCurrentSession();
    }
    _trackerState.breakActive = true;
    _trackerState.breakStartTime = Date.now();
    broadcastState();
}

function endBreak() {
    if (!_trackerState) return;
    _trackerState.breakActive = false;
    _trackerState.breakStartTime = null;
    _trackerState.elapsedSeconds = 0;
    _trackerState.startTime = Date.now();
    broadcastState();
}

/**
 * 取得當前追蹤狀態（用於 popup 顯示）
 * @returns {object}
 */
function getCurrentState() {
    if (!_trackerState) {
        return {
            domain: null,
            title: null,
            elapsed: 0,
            dailyTotal: 0,
            isIdle: false,
            isPaused: false,
            breakActive: false,
            settings: _settings || {}
        };
    }

    return {
        domain: _trackerState.currentDomain,
        title: _trackerState.currentTitle,
        elapsed: _trackerState.elapsedSeconds,
        dailyTotal: _trackerState.dailyTotal || 0,
        isIdle: _trackerState.isIdle,
        isPaused: _trackerState.isPaused,
        breakActive: _trackerState.breakActive,
        category: _trackerState.currentDomain ? classifyURL("https://" + _trackerState.currentDomain) : "other",
        settings: _settings || {}
    };
}

/**
 * 停止追蹤並存檔（擴展卸載/瀏覽器關閉前）
 */
function flushAndStop() {
    saveCurrentSession();
    stopTicker();
    if (_saveInterval) {
        clearInterval(_saveInterval);
        _saveInterval = null;
    }
    console.log("[TimePulse] 追蹤器已停止，數據已存檔");
}

/**
 * 更新設定（由 background.js 在設定變更後呼叫）
 * @param {object} newSettings
 */
function updateSettings(newSettings) {
    _settings = newSettings;
}
