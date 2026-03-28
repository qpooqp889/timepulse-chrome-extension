// ============================================================
// stats.js — 統計數據計算
// ============================================================

/**
 * 取得今日分類統計（當前 popup 使用）
 * @param {function} callback
 */
function getTodayStats(callback) {
    var today = getTodayUTC();
    getDailySessions(today, function(merged) {
        var result = {
            date: today,
            totalSeconds: 0,
            categories: {},
            domains: []
        };

        var domainList = Object.keys(merged);
        domainList.forEach(function(domain) {
            var rec = merged[domain];
            result.totalSeconds += rec.seconds || 0;

            var cat = rec.category || "other";
            if (!result.categories[cat]) {
                result.categories[cat] = {
                    seconds: 0,
                    domains: []
                };
            }
            result.categories[cat].seconds += rec.seconds || 0;
            result.categories[cat].domains.push({
                domain: domain,
                title: rec.title || domain,
                seconds: rec.seconds || 0,
                sessions: rec.sessions || 1
            });
        });

        // 排序：每秒數
        result.domains = domainList.map(function(domain) {
            return merged[domain];
        }).sort(function(a, b) {
            return b.seconds - a.seconds;
        });

        if (callback) callback(result);
    });
}

/**
 * 取得本週統計（柱狀圖用）
 * @param {function} callback
 */
function getWeekStats(callback) {
    var weekRange = getWeekRangeUTC();

    getSessionsInRange(weekRange.start, weekRange.end, function(records) {
        var days = getPastDays(7); // 過去7天
        var result = {
            start: weekRange.start,
            end: weekRange.end,
            daily: {},        // { "2026-03-28": { total, categories } }
            weeklyTotal: 0,
            dailyAverage: 0,
            peakDay: null,
            peakSeconds: 0
        };

        // 初始化每天
        days.forEach(function(date) {
            result.daily[date] = { total: 0, categories: {} };
        });

        // 合併記錄
        if (records && records.length > 0) {
            records.forEach(function(rec) {
                var date = rec.date;
                if (!result.daily[date]) {
                    result.daily[date] = { total: 0, categories: {} };
                }
                result.daily[date].total += rec.seconds || 0;

                var cat = rec.category || "other";
                if (!result.daily[date].categories[cat]) {
                    result.daily[date].categories[cat] = 0;
                }
                result.daily[date].categories[cat] += rec.seconds || 0;
            });
        }

        // 計算週統計
        var dayKeys = Object.keys(result.daily);
        dayKeys.forEach(function(date) {
            var dayTotal = result.daily[date].total;
            result.weeklyTotal += dayTotal;
            if (dayTotal > result.peakSeconds) {
                result.peakSeconds = dayTotal;
                result.peakDay = date;
            }
        });

        result.dailyAverage = Math.round(result.weeklyTotal / 7);

        if (callback) callback(result);
    });
}

/**
 * 取得本月統計（日曆熱力地圖用）
 * @param {function} callback
 */
function getMonthStats(callback) {
    var monthRange = getMonthRangeUTC();

    getSessionsInRange(monthRange.start, monthRange.end, function(records) {
        var result = {
            start: monthRange.start,
            end: monthRange.end,
            days: {},
            monthlyTotal: 0,
            dailyAverage: 0,
            topDomains: [],
            categoryBreakdown: {}
        };

        // 初始化當月所有天
        var current = new Date(monthRange.start + "T00:00:00Z");
        var endDate = new Date(monthRange.end + "T00:00:00Z");
        while (current <= endDate) {
            var dStr = formatDateUTC(current);
            result.days[dStr] = 0;
            current.setUTCDate(current.getUTCDate() + 1);
        }

        // 合併記錄
        var domainTotals = {};
        if (records && records.length > 0) {
            records.forEach(function(rec) {
                var date = rec.date;
                if (result.days[date] !== undefined) {
                    result.days[date] += rec.seconds || 0;
                }
                result.monthlyTotal += rec.seconds || 0;

                // domain 統計
                if (!domainTotals[rec.domain]) {
                    domainTotals[rec.domain] = {
                        domain: rec.domain,
                        title: rec.title,
                        category: rec.category,
                        seconds: 0
                    };
                }
                domainTotals[rec.domain].seconds += rec.seconds || 0;

                // 分類統計
                var cat = rec.category || "other";
                if (!result.categoryBreakdown[cat]) {
                    result.categoryBreakdown[cat] = 0;
                }
                result.categoryBreakdown[cat] += rec.seconds || 0;
            });
        }

        // 計算天數平均
        var dayCount = Object.keys(result.days).length;
        result.dailyAverage = Math.round(result.monthlyTotal / dayCount);

        // Top domains
        var domainKeys = Object.keys(domainTotals);
        result.topDomains = domainKeys
            .map(function(d) { return domainTotals[d]; })
            .sort(function(a, b) { return b.seconds - a.seconds; })
            .slice(0, 10);

        if (callback) callback(result);
    });
}

/**
 * 取得歷史每日總時長（跨月份）
 * @param {number} days
 * @param {function} callback
 */
function getHistoricalStats(days, callback) {
    var dates = getPastDays(days);
    var startDate = dates[0];
    var endDate = dates[dates.length - 1];

    getSessionsInRange(startDate, endDate, function(records) {
        var result = {};
        dates.forEach(function(d) { result[d] = 0; });

        if (records && records.length > 0) {
            records.forEach(function(rec) {
                if (result[rec.date] !== undefined) {
                    result[rec.date] += rec.seconds || 0;
                }
            });
        }

        if (callback) callback(result);
    });
}

/**
 * 計算一段時間內的總時長
 * @param {string} startDate
 * @param {string} endDate
 * @param {function} callback
 */
function getTotalSecondsInRange(startDate, endDate, callback) {
    getSessionsInRange(startDate, endDate, function(records) {
        var total = 0;
        if (records && records.length > 0) {
            records.forEach(function(r) { total += r.seconds || 0; });
        }
        if (callback) callback(total);
    });
}

/**
 * 取得限時進度
 * @param {number} dailyLimit 秒
 * @param {function} callback
 */
function getLimitProgress(dailyLimit, callback) {
    getTodayStats(function(stats) {
        var total = stats.totalSeconds || 0;
        var limit = dailyLimit || 14400;
        var pct = limit > 0 ? Math.min(100, Math.round((total / limit) * 100)) : 0;
        var remaining = Math.max(0, limit - total);

        if (callback) callback({
            total: total,
            limit: limit,
            remaining: remaining,
            percentage: pct,
            overtime: total > limit
        });
    });
}
