// ============================================================
// formatters.js — 時間格式化工具
// ============================================================

/**
 * 將秒數格式化為 HH:MM:SS
 * @param {number} totalSeconds
 * @returns {string}
 */
function formatTime(totalSeconds) {
    totalSeconds = Math.max(0, Math.floor(totalSeconds));
    var hours = Math.floor(totalSeconds / 3600);
    var minutes = Math.floor((totalSeconds % 3600) / 60);
    var seconds = totalSeconds % 60;
    return pad(hours) + ":" + pad(minutes) + ":" + pad(seconds);
}

/**
 * 將秒數格式化為人性化字串 "Xh Ym"
 * @param {number} totalSeconds
 * @returns {string}
 */
function formatTimeHuman(totalSeconds) {
    totalSeconds = Math.max(0, Math.floor(totalSeconds));
    var hours = Math.floor(totalSeconds / 3600);
    var minutes = Math.floor((totalSeconds % 3600) / 60);
    if (hours > 0) {
        return hours + "h " + pad(minutes) + "m";
    }
    return minutes + "m";
}

/**
 * 將秒數格式化為純分鐘 "X分"
 * @param {number} totalSeconds
 * @returns {string}
 */
function formatMinutes(totalSeconds) {
    totalSeconds = Math.max(0, Math.floor(totalSeconds));
    var minutes = Math.floor(totalSeconds / 60);
    return minutes + " 分鐘";
}

/**
 * 補零
 * @param {number} n
 * @returns {string}
 */
function pad(n) {
    return (n < 10 ? "0" : "") + n;
}

/**
 * 取得今天的 UTC 日期字串 (YYYY-MM-DD)
 * @returns {string}
 */
function getTodayUTC() {
    var now = new Date();
    var year = now.getUTCFullYear();
    var month = now.getUTCMonth() + 1;
    var day = now.getUTCDate();
    return year + "-" + pad(month) + "-" + pad(day);
}

/**
 * 取得本週的 UTC 日期範圍（週一 ~ 週日）
 * @returns {{ start: string, end: string }}
 */
function getWeekRangeUTC() {
    var now = new Date();
    var dayOfWeek = now.getUTCDay(); // 0=週日,1=週一...
    var diffToMonday = (dayOfWeek === 0) ? -6 : 1 - dayOfWeek;
    var monday = new Date(now.getTime() + diffToMonday * 86400000);
    var sunday = new Date(monday.getTime() + 6 * 86400000);
    return {
        start: formatDateUTC(monday),
        end: formatDateUTC(sunday)
    };
}

/**
 * 取得本月的 UTC 日期範圍
 * @returns {{ start: string, end: string }}
 */
function getMonthRangeUTC() {
    var now = new Date();
    var year = now.getUTCFullYear();
    var month = now.getUTCMonth();
    var start = year + "-" + pad(month + 1) + "-01";
    var lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    var end = year + "-" + pad(month + 1) + "-" + pad(lastDay);
    return { start: start, end: end };
}

/**
 * 將 Date 物件格式化為 UTC YYYY-MM-DD
 * @param {Date} date
 * @returns {string}
 */
function formatDateUTC(date) {
    var year = date.getUTCFullYear();
    var month = date.getUTCMonth() + 1;
    var day = date.getUTCDate();
    return year + "-" + pad(month) + "-" + pad(day);
}

/**
 * 從 URL 取得乾淨的域名
 * @param {string} url
 * @returns {string}
 */
function extractDomain(url) {
    if (!url) return "";
    try {
        // 移除協議和 www
        var hostname = url.replace(/^https?:\/\//, "").replace(/^www\./, "");
        var parts = hostname.split("/");
        return parts[0].split(":")[0].toLowerCase();
    } catch (e) {
        return url;
    }
}

/**
 * 計算百分比
 * @param {number} value
 * @param {number} total
 * @returns {number}
 */
function percentage(value, total) {
    if (total === 0) return 0;
    return Math.min(100, Math.round((value / total) * 100));
}

/**
 * 取得過去N天的日期字串陣列
 * @param {number} days
 * @returns {string[]}
 */
function getPastDays(days) {
    var result = [];
    var today = new Date();
    for (var i = days - 1; i >= 0; i--) {
        var d = new Date(today.getTime() - i * 86400000);
        result.push(formatDateUTC(d));
    }
    return result;
}
