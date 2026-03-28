// ============================================================
// background.js — Service Worker 主入口 (Manifest V3)
// ============================================================

// 引入所有依賴模組（按依賴順序）
importScripts(
    "background/database.js",
    "background/classifier.js",
    "background/tracker.js",
    "modules/notifier.js",
    "modules/settings.js",
    "modules/stats.js",
    "utils/formatters.js",
    "utils/constants.js"
);

// 追蹤器狀態引用（由 tracker.js 建立）
var _trackerState = null;

// ─── 生命週期 ────────────────────────────────────────────────

chrome.runtime.onInstalled.addListener(function(details) {
    console.log("[TimePulse] 擴展已安裝 v1.0.0", details.reason);
    // 初始化資料庫
    initDB(function(dbInstance) {
        if (dbInstance) {
            initSettings(function(settings) {
                // 初始化追蹤器
                initTracker(settings);
                // 初始化通知模組
                initNotifier(settings);
                // 清理舊數據
                if (settings.retentionDays) {
                    pruneOldData(settings.retentionDays, function() {});
                }
                console.log("[TimePulse] 系統初始化完成");
            });
        }
    });
});

chrome.runtime.onStartup.addListener(function() {
    console.log("[TimePulse] 瀏覽器啟動");
    initDB(function(dbInstance) {
        if (dbInstance) {
            loadAllSettings(function(settings) {
                var merged = Object.assign({}, DEFAULT_SETTINGS, settings);
                initTracker(merged);
                initNotifier(merged);
            });
        }
    });
});

// ─── 分頁事件 ────────────────────────────────────────────────

chrome.tabs.onActivated.addListener(function(activeInfo) {
    if (typeof onTabChanged === "function") {
        onTabChanged(activeInfo.tabId);
    }
});

chrome.webNavigation.onCompleted.addListener(function(details) {
    if (details.frameId === 0) { // 主框架
        if (typeof onTabChanged === "function") {
            onTabChanged(details.tabId);
        }
    }
});

// ─── 閒置狀態 ────────────────────────────────────────────────

chrome.idle.onStateChanged.addListener(function(state) {
    if (typeof onIdleStateChanged === "function") {
        onIdleStateChanged(state);
    }
});

// ─── 通知回調 ────────────────────────────────────────────────

chrome.notifications.onButtonClicked.addListener(function(notifId, btnIndex) {
    if (typeof onNotificationButtonClicked === "function") {
        onNotificationButtonClicked(notifId, btnIndex);
    }
});

chrome.notifications.onClosed.addListener(function(notifId, byUser) {
    if (typeof onNotificationClosed === "function") {
        onNotificationClosed(notifId);
    }
});

// ─── 訊息路由 ────────────────────────────────────────────────

chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
    var type = request.type || "";

    switch (type) {

        case "GET_STATE":
            // 取得當前追蹤狀態
            if (typeof getCurrentState === "function") {
                sendResponse(getCurrentState());
            } else {
                sendResponse({ error: "tracker not ready" });
            }
            break;

        case "GET_SETTINGS":
            // 取得設定
            if (typeof getSettings === "function") {
                sendResponse(getSettings());
            } else {
                sendResponse(DEFAULT_SETTINGS);
            }
            break;

        case "UPDATE_SETTINGS":
            // 更新設定
            var newSettings = request.settings || {};
            // 驗證每個值
            var keys = Object.keys(newSettings);
            for (var i = 0; i < keys.length; i++) {
                var key = keys[i];
                newSettings[key] = validateSetting(key, newSettings[key]);
            }
            if (typeof applySettings === "function") {
                applySettings(newSettings, function(ok) {
                    sendResponse({ success: ok, settings: newSettings });
                });
            } else {
                sendResponse({ success: false });
            }
            break;

        case "RESET_SETTINGS":
            if (typeof resetSettings === "function") {
                resetSettings(function(ok) {
                    sendResponse({ success: ok });
                });
            } else {
                sendResponse({ success: false });
            }
            break;

        case "GET_TODAY_STATS":
            if (typeof getTodayStats === "function") {
                getTodayStats(function(stats) {
                    sendResponse(stats);
                });
                return true; // 非同步，回應後再 sendResponse
            }
            break;

        case "GET_WEEK_STATS":
            if (typeof getWeekStats === "function") {
                getWeekStats(function(stats) {
                    sendResponse(stats);
                });
                return true;
            }
            break;

        case "GET_MONTH_STATS":
            if (typeof getMonthStats === "function") {
                getMonthStats(function(stats) {
                    sendResponse(stats);
                });
                return true;
            }
            break;

        case "GET_LIMIT_PROGRESS":
            if (typeof getLimitProgress === "function") {
                var limit = request.dailyLimit || 14400;
                getLimitProgress(limit, function(progress) {
                    sendResponse(progress);
                });
                return true;
            }
            break;

        case "GET_CLASSIFIER_CATEGORIES":
            if (typeof getAllCategories === "function") {
                sendResponse(getAllCategories());
            } else {
                sendResponse([]);
            }
            break;

        case "ADD_USER_DOMAIN":
            var cat = request.category || "other";
            var domain = request.domain || "";
            if (typeof addUserDomain === "function") {
                addUserDomain(cat, domain);
                sendResponse({ success: true });
            }
            break;

        case "REMOVE_USER_DOMAIN":
            var catR = request.category || "other";
            var domainR = request.domain || "";
            if (typeof removeUserDomain === "function") {
                removeUserDomain(catR, domainR);
                sendResponse({ success: true });
            }
            break;

        case "GET_DOMAINS_IN_CATEGORY":
            var catD = request.category || "other";
            if (typeof getDomainsInCategory === "function") {
                sendResponse(getDomainsInCategory(catD));
            } else {
                sendResponse([]);
            }
            break;

        case "START_BREAK":
            if (typeof startBreak === "function") {
                startBreak();
                sendResponse({ success: true });
            }
            break;

        case "END_BREAK":
            if (typeof endBreak === "function") {
                endBreak();
                sendResponse({ success: true });
            }
            break;

        case "CLEAR_ALL_DATA":
            if (typeof clearAllData === "function") {
                clearAllData(function(ok) {
                    sendResponse({ success: ok });
                });
            } else {
                sendResponse({ success: false });
            }
            break;

        case "EXPORT_DATA":
            // 匯出所有 sessions
            var today = getTodayUTC();
            getSessionsInRange("2000-01-01", today, function(records) {
                sendResponse({ records: records || [] });
            });
            return true;

        case "FLUSH_SESSION":
            if (typeof saveCurrentSession === "function") {
                saveCurrentSession();
                sendResponse({ success: true });
            }
            break;

        default:
            sendResponse({ error: "unknown type: " + type });
    }

    return true; // 保持訊息通道開啟（非同步回應）
});

// ─── 卸載前存檔 ───────────────────────────────────────────────

chrome.runtime.onSuspend.addListener(function() {
    if (typeof flushAndStop === "function") {
        flushAndStop();
    }
});

console.log("[TimePulse] Service Worker 已啟動");
