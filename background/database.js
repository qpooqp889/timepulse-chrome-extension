// ============================================================
// database.js — IndexedDB CRUD 操作
// ============================================================

var DB_NAME = "TimePulseDB";
var DB_VERSION = 1;
var db = null;

/**
 * 初始化資料庫
 * @param {function} callback
 */
function initDB(callback) {
    if (typeof indexedDB === "undefined") {
        console.error("[TimePulse] IndexedDB 不可用");
        if (callback) callback(null);
        return;
    }

    var request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = function(e) {
        console.error("[TimePulse] IndexedDB 錯誤:", e);
        if (callback) callback(null);
    };

    request.onsuccess = function(e) {
        db = e.target.result;
        console.log("[TimePulse] IndexedDB 初始化成功");
        if (callback) callback(db);
    };

    request.onupgradeneeded = function(e) {
        var database = e.target.result;
        console.log("[TimePulse] 升級資料庫至版本 " + DB_VERSION);

        // sessions store
        if (!database.objectStoreNames.contains("sessions")) {
            var sessionStore = database.createObjectStore("sessions", {
                keyPath: "id",
                autoIncrement: true
            });
            sessionStore.createIndex("domain", "domain", { unique: false });
            sessionStore.createIndex("date", "date", { unique: false });
            sessionStore.createIndex("category", "category", { unique: false });
            sessionStore.createIndex("updatedAt", "updatedAt", { unique: false });
        }

        // settings store
        if (!database.objectStoreNames.contains("settings")) {
            database.createObjectStore("settings", { keyPath: "key" });
        }

        // daily totals store (for quick stats)
        if (!database.objectStoreNames.contains("dailyTotals")) {
            var dailyStore = database.createObjectStore("dailyTotals", { keyPath: "date" });
            dailyStore.createIndex("date", "date", { unique: true });
        }
    };
}

/**
 * 通用：取得 object store
 */
function getObjectStore(storeName, mode) {
    if (!db) return null;
    var transaction = db.transaction(storeName, mode || "readonly");
    return transaction.objectStore(storeName);
}

/**
 * 新增或更新一筆記錄（Upsert）
 * @param {string} storeName
 * @param {object} data
 * @param {function} callback
 */
function upsertRecord(storeName, data, callback) {
    var store = getObjectStore(storeName, "readwrite");
    if (!store) {
        if (callback) callback(false);
        return;
    }

    var request;
    if (data.id !== undefined) {
        request = store.put(data);
    } else {
        request = store.add(data);
    }

    request.onsuccess = function() {
        if (callback) callback(true);
    };
    request.onerror = function(e) {
        console.error("[TimePulse] upsert 錯誤:", e);
        if (callback) callback(false);
    };
}

/**
 * 依 key 取得單筆記錄
 * @param {string} storeName
 * @param {string|number} key
 * @param {function} callback
 */
function getRecord(storeName, key, callback) {
    var store = getObjectStore(storeName, "readonly");
    if (!store) {
        if (callback) callback(null);
        return;
    }

    var request = store.get(key);
    request.onsuccess = function(e) {
        if (callback) callback(e.target.result || null);
    };
    request.onerror = function() {
        if (callback) callback(null);
    };
}

/**
 * 依 index 取得所有符合條件的記錄
 * @param {string} storeName
 * @param {string} indexName
 * @param {string|number} value
 * @param {function} callback
 */
function getRecordsByIndex(storeName, indexName, value, callback) {
    var store = getObjectStore(storeName, "readonly");
    if (!store) {
        if (callback) callback([]);
        return;
    }

    var index = store.index(indexName);
    var request = index.getAll(value);
    request.onsuccess = function(e) {
        if (callback) callback(e.target.result || []);
    };
    request.onerror = function() {
        if (callback) callback([]);
    };
}

/**
 * 取得所有記錄
 * @param {string} storeName
 * @param {function} callback
 */
function getAllRecords(storeName, callback) {
    var store = getObjectStore(storeName, "readonly");
    if (!store) {
        if (callback) callback([]);
        return;
    }

    var request = store.getAll();
    request.onsuccess = function(e) {
        if (callback) callback(e.target.result || []);
    };
    request.onerror = function() {
        if (callback) callback([]);
    };
}

/**
 * 依 index 刪除所有符合條件的記錄
 * @param {string} storeName
 * @param {string} indexName
 * @param {string|number} value
 * @param {function} callback
 */
function deleteRecordsByIndex(storeName, indexName, value, callback) {
    var store = getObjectStore(storeName, "readwrite");
    if (!store) {
        if (callback) callback(false);
        return;
    }

    var index = store.index(indexName);
    var request = index.getAll(value);
    request.onsuccess = function(e) {
        var records = e.target.result || [];
        records.forEach(function(record) {
            store.delete(record.id);
        });
        if (callback) callback(true);
    };
    request.onerror = function() {
        if (callback) callback(false);
    };
}

/**
 * 刪除過期資料（保留N天）
 * @param {number} retentionDays
 * @param {function} callback
 */
function pruneOldData(retentionDays, callback) {
    var cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - retentionDays);
    var cutoffStr = formatDateUTC(cutoff);

    var store = getObjectStore("sessions", "readwrite");
    if (!store) {
        if (callback) callback(false);
        return;
    }

    var count = 0;
    var request = store.openCursor();
    request.onsuccess = function(e) {
        var cursor = e.target.result;
        if (cursor) {
            if (cursor.value.date < cutoffStr) {
                cursor.delete();
                count++;
            }
            cursor.continue();
        } else {
            console.log("[TimePulse] 刪除了 " + count + " 筆過期記錄");
            if (callback) callback(true);
        }
    };
    request.onerror = function() {
        if (callback) callback(false);
    };
}

/**
 * 依日期範圍取得 sessions
 * @param {string} startDate YYYY-MM-DD
 * @param {string} endDate YYYY-MM-DD
 * @param {function} callback
 */
function getSessionsInRange(startDate, endDate, callback) {
    var store = getObjectStore("sessions", "readonly");
    if (!store) {
        if (callback) callback([]);
        return;
    }

    var results = [];
    var request = store.openCursor();
    request.onsuccess = function(e) {
        var cursor = e.target.result;
        if (cursor) {
            var record = cursor.value;
            if (record.date >= startDate && record.date <= endDate) {
                results.push(record);
            }
            cursor.continue();
        } else {
            if (callback) callback(results);
        }
    };
    request.onerror = function() {
        if (callback) callback([]);
    };
}

/**
 * 依日期取得當日所有 sessions，並按 domain 合併
 * @param {string} date YYYY-MM-DD
 * @param {function} callback
 */
function getDailySessions(date, callback) {
    getSessionsInRange(date, date, function(records) {
        if (!records || records.length === 0) {
            if (callback) callback({});
            return;
        }
        // 按 domain 合併
        var merged = {};
        records.forEach(function(rec) {
            if (!merged[rec.domain]) {
                merged[rec.domain] = {
                    domain: rec.domain,
                    title: rec.title,
                    category: rec.category,
                    date: rec.date,
                    seconds: 0,
                    sessions: 0,
                    lastSeen: 0
                };
            }
            merged[rec.domain].seconds += rec.seconds || 0;
            merged[rec.domain].sessions += rec.sessions || 1;
            if (rec.lastSeen > merged[rec.domain].lastSeen) {
                merged[rec.domain].lastSeen = rec.lastSeen;
            }
        });
        if (callback) callback(merged);
    });
}

/**
 * 儲存或更新當日網站記錄（合併寫入）
 * @param {object} sessionData
 * @param {function} callback
 */
function saveSession(sessionData, callback) {
    var date = sessionData.date || getTodayUTC();
    var domain = sessionData.domain;

    getRecordsByIndex("sessions", "domain", domain, function(existing) {
        // 找到同 domain + date 的記錄
        var match = null;
        if (existing && existing.length > 0) {
            for (var i = 0; i < existing.length; i++) {
                if (existing[i].date === date) {
                    match = existing[i];
                    break;
                }
            }
        }

        if (match) {
            // 更新現有記錄
            match.seconds += sessionData.seconds || 0;
            match.sessions += 1;
            match.lastSeen = sessionData.lastSeen || Date.now();
            match.updatedAt = Date.now();
            upsertRecord("sessions", match, callback);
        } else {
            // 新增記錄
            sessionData.sessions = 1;
            sessionData.updatedAt = Date.now();
            upsertRecord("sessions", sessionData, callback);
        }
    });
}

/**
 * 儲存設定
 * @param {string} key
 * @param {*} value
 * @param {function} callback
 */
function saveSetting(key, value, callback) {
    upsertRecord("settings", { key: key, value: value }, callback);
}

/**
 * 批次儲存多個設定
 * @param {object} settingsObj
 * @param {function} callback
 */
function saveSettings(settingsObj, callback) {
    var keys = Object.keys(settingsObj);
    var pending = keys.length;
    var success = true;

    keys.forEach(function(key) {
        saveSetting(key, settingsObj[key], function(ok) {
            if (!ok) success = false;
            pending--;
            if (pending === 0 && callback) {
                callback(success);
            }
        });
    });
}

/**
 * 讀取所有設定
 * @param {function} callback
 */
function loadAllSettings(callback) {
    getAllRecords("settings", function(records) {
        var settings = {};
        if (records && records.length > 0) {
            records.forEach(function(r) {
                settings[r.key] = r.value;
            });
        }
        if (callback) callback(settings);
    });
}

/**
 * 清除所有數據（工廠重置）
 * @param {function} callback
 */
function clearAllData(callback) {
    var storeNames = ["sessions", "settings", "dailyTotals"];
    var pending = storeNames.length;
    var success = true;

    storeNames.forEach(function(name) {
        var store = getObjectStore(name, "readwrite");
        if (store) {
            var req = store.clear();
            req.onsuccess = function() {
                pending--;
                if (pending === 0 && callback) callback(success);
            };
            req.onerror = function() {
                success = false;
                pending--;
                if (pending === 0 && callback) callback(false);
            };
        } else {
            pending--;
            if (pending === 0 && callback) callback(false);
        }
    });
}
