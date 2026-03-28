// ============================================================
// settings.js — 設定管理（讀/寫/監聽）
// ============================================================

var _cachedSettings = null;

/**
 * 初始化設定（合併預設值 + 存儲值）
 * @param {function} callback
 */
function initSettings(callback) {
    loadAllSettings(function(stored) {
        _cachedSettings = Object.assign({}, DEFAULT_SETTINGS, stored);
        if (callback) callback(_cachedSettings);
    });
}

/**
 * 取得當前設定（帶預設值）
 * @returns {object}
 */
function getSettings() {
    return _cachedSettings || Object.assign({}, DEFAULT_SETTINGS);
}

/**
 * 更新單一設定
 * @param {string} key
 * @param {*} value
 * @param {function} callback
 */
function updateSetting(key, value, callback) {
    if (_cachedSettings === null) _cachedSettings = Object.assign({}, DEFAULT_SETTINGS);
    _cachedSettings[key] = value;
    saveSetting(key, value, function(ok) {
        if (callback) callback(ok);
    });
}

/**
 * 批次更新設定
 * @param {object} newSettings
 * @param {function} callback
 */
function applySettings(newSettings, callback) {
    if (_cachedSettings === null) _cachedSettings = Object.assign({}, DEFAULT_SETTINGS);

    // 合併
    var keys = Object.keys(newSettings);
    for (var i = 0; i < keys.length; i++) {
        _cachedSettings[keys[i]] = newSettings[keys[i]];
    }

    saveSettings(newSettings, function(ok) {
        // 通知所有模組設定已更新
        if (typeof updateTrackerSettings === "function") {
            updateTrackerSettings(_cachedSettings);
        }
        if (typeof updateNotifierSettings === "function") {
            updateNotifierSettings(_cachedSettings);
        }
        if (callback) callback(ok);
    });
}

/**
 * 重置為預設設定
 * @param {function} callback
 */
function resetSettings(callback) {
    _cachedSettings = Object.assign({}, DEFAULT_SETTINGS);
    saveSettings(DEFAULT_SETTINGS, function(ok) {
        if (callback) callback(ok);
    });
}

/**
 * 驗證設定值（確保在合理範圍內）
 * @param {string} key
 * @param {*} value
 * @returns {*} 校正後的值
 */
function validateSetting(key, value) {
    switch (key) {
        case "dailyLimit":
            value = parseInt(value, 10);
            if (isNaN(value) || value < 600) value = 600;      // 最少10分鐘
            if (value > 43200) value = 43200;                  // 最多12小時
            break;
        case "pomodoroWork":
            value = parseInt(value, 10);
            if (isNaN(value) || value < 300) value = 300;       // 最少5分鐘
            if (value > 3600) value = 3600;                    // 最多60分鐘
            break;
        case "pomodoroBreak":
            value = parseInt(value, 10);
            if (isNaN(value) || value < 60) value = 60;        // 最少1分鐘
            if (value > 1800) value = 1800;                    // 最多30分鐘
            break;
        case "idleTimeout":
            value = parseInt(value, 10);
            if (isNaN(value) || value < 60) value = 60;        // 最少1分鐘
            if (value > 1800) value = 1800;                    // 最多30分鐘
            break;
        case "breakInterval":
            value = parseInt(value, 10);
            if (isNaN(value) || value < 300) value = 300;       // 最少5分鐘
            if (value > 3600) value = 3600;                     // 最多60分鐘
            break;
        case "retentionDays":
            value = parseInt(value, 10);
            if (isNaN(value) || value < 1) value = 1;
            if (value > 365) value = 365;
            break;
        case "notifications":
        case "breakReminders":
        case "trackIncognito":
            value = !!value;
            break;
    }
    return value;
}

/**
 * 訂閱設定變更（popup 可用）
 * @param {function} listener
 */
function onSettingsChanged(listener) {
    _settingsListener = listener;
}

/**
 * 通知設定已變更
 */
function notifySettingsChanged() {
    if (typeof _settingsListener === "function") {
        _settingsListener(_cachedSettings);
    }
}

var _settingsListener = null;
