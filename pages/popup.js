// ============================================================
// popup.js — Popup UI 主邏輯
// ============================================================

// 全域狀態
var _currentView = "home";
var _currentStatsRange = "week";
var _categories = [];
var _selectedCategory = "productive";
var _currentState = null;
var _updateInterval = null;
var _categoriesExpanded = false;

// ─── DOM 元素快取 ────────────────────────────────────────────

var $ = function(id) { return document.getElementById(id); };

// ─── 初始化 ─────────────────────────────────────────────────

document.addEventListener("DOMContentLoaded", function() {
    // 隱藏 stat tabs 中的 "月" tab（目前功能先用週）
    loadCategories();
    bindEvents();
    initPopup();
});

function initPopup() {
    // 請求初始狀態
    sendMessage({ type: "GET_STATE" }, function(state) {
        _currentState = state || {};
        renderHomeView(_currentState);
    });

    // 請求設定
    sendMessage({ type: "GET_SETTINGS" }, function(settings) {
        renderSettings(settings || {});
    });

    // 開始每秒更新
    startUIPoll();
}

// ─── UI 更新輪詢 ────────────────────────────────────────────

function startUIPoll() {
    if (_updateInterval) clearInterval(_updateInterval);
    _updateInterval = setInterval(function() {
        refreshCurrentView();
    }, 1000);

    // 也監聽來自 background 的廣播
    chrome.runtime.onMessage.addListener(function(request) {
        if (request.type === "TRACKER_STATE_UPDATE") {
            _currentState = request.data;
            renderHomeView(_currentState);
        }
    });
}

function refreshCurrentView() {
    if (_currentView === "home") {
        sendMessage({ type: "GET_STATE" }, function(state) {
            if (state) _currentState = state;
            renderHomeView(_currentState);
        });
    } else if (_currentView === "stats") {
        loadStatsData(_currentStatsRange);
    }
}

// ─── 視圖切換 ──────────────────────────────────────────────

function switchView(viewName) {
    var views = document.querySelectorAll(".view");
    for (var i = 0; i < views.length; i++) {
        views[i].classList.remove("active");
    }

    var target = $( "view-" + viewName);
    if (target) target.classList.add("active");

    var btns = document.querySelectorAll(".header-actions .icon-btn");
    for (var j = 0; j < btns.length; j++) {
        btns[j].classList.remove("active");
    }

    if (viewName === "home") {
        $("btn-home") && $("btn-home").classList.add("active");
    } else if (viewName === "stats") {
        $("btn-stats") && $("btn-stats").classList.add("active");
        loadStatsData(_currentStatsRange);
    } else if (viewName === "settings") {
        $("btn-settings") && $("btn-settings").classList.add("active");
    }

    _currentView = viewName;
}

// ─── 首頁視圖渲染 ───────────────────────────────────────────

function renderHomeView(state) {
    state = state || {};

    // 計時器
    var domain = state.domain || null;
    var elapsed = state.elapsed || 0;
    var dailyTotal = state.dailyTotal || 0;
    var category = state.category || "other";
    var isIdle = state.isIdle;
    var isPaused = state.isPaused;
    var breakActive = state.breakActive;
    var settings = state.settings || {};

    var timerTimeEl = $("timer-display") && $("timer-display").querySelector(".timer-time");
    var timerDomainEl = $("timer-domain");
    var timerStatusBar = $("timer-status-bar");
    var stateDot = $("state-dot");
    var stateText = $("state-text");
    var domainIcon = $("timer-domain-icon");

    if (timerTimeEl) {
        timerTimeEl.textContent = formatTime(elapsed);
    }

    if (timerDomainEl) {
        timerDomainEl.textContent = domain || "—";
    }

    // 狀態指示燈
    var catColor = getCategoryColor(category);
    if (timerStatusBar) {
        timerStatusBar.style.background = domain ? catColor : "#94A3B8";
    }
    if (stateDot) {
        if (breakActive) {
            stateDot.style.background = "#0EA5E9";
            stateDot.className = "state-dot pulse-blue";
        } else if (isIdle || isPaused) {
            stateDot.style.background = "#94A3B8";
            stateDot.className = "state-dot";
        } else if (domain) {
            stateDot.style.background = "#10B981";
            stateDot.className = "state-dot pulse-green";
        } else {
            stateDot.style.background = "#94A3B8";
            stateDot.className = "state-dot";
        }
    }
    if (stateText) {
        if (breakActive) stateText.textContent = "☕ 休息中";
        else if (isIdle) stateText.textContent = "💤 閒置";
        else if (isPaused) stateText.textContent = "⏸ 已暫停";
        else if (domain) stateText.textContent = "🟢 記錄中 — " + domain;
        else stateText.textContent = "等待開始";
    }

    // 限時進度
    var dailyLimit = settings.dailyLimit || 14400;
    var pct = dailyLimit > 0 ? Math.min(100, Math.round((dailyTotal / dailyLimit) * 100)) : 0;
    var progressFill = $("progress-fill");
    var progressTrack = $("progress-track");
    var limitDisplay = $("limit-display");

    if (progressFill) {
        progressFill.style.width = pct + "%";
        progressFill.style.background = pctColor(pct);
    }
    if (progressTrack && pct > 90) {
        progressTrack.classList.add("overtime");
    } else if (progressTrack) {
        progressTrack.classList.remove("overtime");
    }
    if (limitDisplay) {
        limitDisplay.textContent = pct + "% / " + formatTimeHuman(dailyLimit);
    }

    // 填充今日統計
    loadTodayStats();
}

function pctColor(pct) {
    if (pct >= 90) return "#EF4444";
    if (pct >= 75) return "#F59E0B";
    return "#10B981";
}

function getCategoryColor(cat) {
    var colors = {
        productive: "#10B981",
        social: "#6366F1",
        entertainment: "#F59E0B",
        news: "#0EA5E9",
        shopping: "#EC4899",
        other: "#94A3B8"
    };
    return colors[cat] || "#94A3B8";
}

function loadTodayStats() {
    sendMessage({ type: "GET_TODAY_STATS" }, function(stats) {
        if (!stats) return;

        // 分類柱
        var categoryBarsEl = $("category-bars");
        if (categoryBarsEl) {
            renderCategoryBars(stats.categories, stats.totalSeconds);
        }

        // TOP 網站
        var topSitesEl = $("top-sites");
        if (topSitesEl) {
            renderTopSites(stats.domains, 5);
        }
    });
}

function renderCategoryBars(categories, total) {
    var el = $("category-bars");
    if (!el) return;
    total = total || 1;

    var catKeys = Object.keys(categories || {});
    // 按秒數排序
    catKeys.sort(function(a, b) {
        return (categories[b].seconds || 0) - (categories[a].seconds || 0);
    });

    var html = "";
    catKeys.slice(0, 4).forEach(function(key) {
        var cat = categories[key];
        var seconds = cat.seconds || 0;
        var pct = Math.round((seconds / total) * 100);
        var color = getCategoryColor(key);
        var label = getCategoryLabel(key);
        html += '<div class="category-bar-row">';
        html += '<div class="cat-bar-label">' + label + '</div>';
        html += '<div class="cat-bar-track">';
        html += '<div class="cat-bar-fill" style="width:' + pct + '%;background:' + color + '"></div>';
        html += '</div>';
        html += '<div class="cat-bar-time">' + formatTimeHuman(seconds) + '</div>';
        html += '</div>';
    });

    el.innerHTML = html || '<div class="empty-state"><i class="mdi mdi-chart-bar"></i><span>尚無分類數據</span></div>';
}

function getCategoryLabel(key) {
    var labels = {
        productive: "💼 生產力",
        social: "💬 社交",
        entertainment: "🎬 娛樂",
        news: "📰 資訊",
        shopping: "🛒 購物",
        other: "📁 其他"
    };
    return labels[key] || "📁 其他";
}

function renderTopSites(domains, limit) {
    var el = $("top-sites");
    if (!el || !domains || domains.length === 0) {
        if (el) el.innerHTML = '<div class="empty-state"><i class="mdi mdi-clock-outline"></i><span>尚無瀏覽記錄</span></div>';
        return;
    }

    var total = 0;
    domains.forEach(function(d) { total += d.seconds || 0; });
    total = total || 1;

    var html = "";
    domains.slice(0, limit).forEach(function(d, i) {
        var pct = Math.round((d.seconds / total) * 100);
        var color = getCategoryColor(d.category);
        var rankClass = i === 0 ? "rank-1" : (i === 1 ? "rank-2" : (i === 2 ? "rank-3" : ""));
        html += '<div class="site-item ' + rankClass + '">';
        html += '<div class="site-rank">' + (i + 1) + '</div>';
        html += '<div class="site-color" style="background:' + color + '"></div>';
        html += '<div class="site-info">';
        html += '<div class="site-name">' + escapeHtml(d.title || d.domain) + '</div>';
        html += '<div class="site-domain">' + escapeHtml(d.domain) + '</div>';
        html += '</div>';
        html += '<div class="site-bar-wrap">';
        html += '<div class="site-bar" style="width:' + pct + '%"></div>';
        html += '</div>';
        html += '<div class="site-time">' + formatTimeHuman(d.seconds) + '</div>';
        html += '</div>';
    });

    el.innerHTML = html;
}

// ─── 統計視圖 ────────────────────────────────────────────────

function loadStatsData(range) {
    if (range === "month") {
        sendMessage({ type: "GET_MONTH_STATS" }, function(stats) {
            renderMonthStats(stats);
        });
    } else {
        sendMessage({ type: "GET_WEEK_STATS" }, function(stats) {
            renderWeekStats(stats);
        });
    }
}

function renderWeekStats(stats) {
    if (!stats) return;

    // 摘要
    var totalEl = $("stat-total-time");
    var avgEl = $("stat-daily-avg");
    var peakEl = $("stat-peak-day");
    if (totalEl) totalEl.textContent = formatTimeHuman(stats.weeklyTotal || 0);
    if (avgEl) avgEl.textContent = formatTimeHuman(stats.dailyAverage || 0);
    if (peakEl) peakEl.textContent = formatDayName(stats.peakDay || "");

    // 柱狀圖
    var chartEl = $("bar-chart");
    var labelsEl = $("chart-labels");
    if (chartEl) {
        chartEl.innerHTML = "";
        var labels = ["一", "二", "三", "四", "五", "六", "日"];
        var days = getPastDays(7);
        var maxSec = 0;
        for (var i = 0; i < days.length; i++) {
            var dayData = stats.daily && stats.daily[days[i]];
            if (dayData && dayData.total > maxSec) maxSec = dayData.total;
        }
        maxSec = maxSec || 1;

        var html = "";
        for (var j = 0; j < days.length; j++) {
            var dayData = stats.daily && stats.daily[days[j]];
            var daySec = dayData ? dayData.total : 0;
            var heightPct = Math.round((daySec / maxSec) * 100);
            html += '<div class="bar-col">';
            html += '<div class="bar-value">' + formatTimeHuman(daySec) + '</div>';
            html += '<div class="bar-rect" style="height:' + Math.max(4, heightPct) + '%"></div>';
            html += '</div>';
        }
        chartEl.innerHTML = html;
    }
    if (labelsEl) {
        labelsEl.innerHTML = '<span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span><span>日</span>';
    }

    // 甜甜圈圖（今日）
    sendMessage({ type: "GET_TODAY_STATS" }, function(todayStats) {
        renderDonutChart(todayStats);
    });
}

function renderMonthStats(stats) {
    if (!stats) return;

    var totalEl = $("stat-total-time");
    var avgEl = $("stat-daily-avg");
    var peakEl = $("stat-peak-day");
    if (totalEl) totalEl.textContent = formatTimeHuman(stats.monthlyTotal || 0);
    if (avgEl) avgEl.textContent = formatTimeHuman(stats.dailyAverage || 0);

    // 找 Peak 日
    var maxDaySec = 0;
    var peakDay = null;
    var dayKeys = Object.keys(stats.days || {});
    for (var i = 0; i < dayKeys.length; i++) {
        if (stats.days[dayKeys[i]] > maxDaySec) {
            maxDaySec = stats.days[dayKeys[i]];
            peakDay = dayKeys[i];
        }
    }
    if (peakEl) peakEl.textContent = formatDayName(peakDay || "");

    // 柱狀圖：本月每天
    var chartEl = $("bar-chart");
    if (chartEl) {
        chartEl.innerHTML = "";
        var allDays = Object.keys(stats.days || {});
        var maxSec = 0;
        for (var j = 0; j < allDays.length; j++) {
            if (stats.days[allDays[j]] > maxSec) maxSec = stats.days[allDays[j]];
        }
        maxSec = maxSec || 1;

        var html = "";
        for (var k = 0; k < allDays.length; k++) {
            var daySec = stats.days[allDays[k]] || 0;
            var heightPct = Math.round((daySec / maxSec) * 100);
            var dayNum = allDays[k].split("-")[2];
            html += '<div class="bar-col">';
            html += '<div class="bar-value">' + formatTimeHuman(daySec) + '</div>';
            html += '<div class="bar-rect" style="height:' + Math.max(4, heightPct) + '%"></div>';
            html += '</div>';
        }
        chartEl.innerHTML = html;
    }
    if ($("chart-labels")) {
        $("chart-labels").innerHTML = "";
    }

    // 甜甜圈：本月分類
    renderDonutChart({
        totalSeconds: stats.monthlyTotal,
        categories: {}
    });
}

function renderDonutChart(stats) {
    var canvas = $("donut-canvas");
    var legendEl = $("donut-legend");
    var centerTotal = $("donut-total");

    if (!canvas) return;

    var ctx = canvas.getContext("2d");
    var W = canvas.width;
    var H = canvas.height;
    var cx = W / 2;
    var cy = H / 2;
    var R = 60;
    var innerR = 36;

    ctx.clearRect(0, 0, W, H);

    var categories = stats && stats.categories ? stats.categories : {};
    var total = stats && stats.totalSeconds ? stats.totalSeconds : 0;

    if (centerTotal) {
        centerTotal.textContent = formatTimeHuman(total);
    }

    var catKeys = Object.keys(categories);
    if (catKeys.length === 0) {
        // 空心
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.arc(cx, cy, innerR, 0, Math.PI * 2, true);
        ctx.fillStyle = "#F1F5F9";
        ctx.fill();

        if (legendEl) legendEl.innerHTML = '<div class="legend-item"><span class="legend-dot" style="background:#F1F5F9"></span><span>尚無數據</span></div>';
        return;
    }

    // 排序
    catKeys.sort(function(a, b) {
        return (categories[b].seconds || 0) - (categories[a].seconds || 0);
    });

    var legendHtml = "";
    var startAngle = -Math.PI / 2;
    catKeys.forEach(function(key) {
        var seconds = categories[key].seconds || 0;
        var ratio = seconds / total;
        var endAngle = startAngle + ratio * Math.PI * 2;
        var color = getCategoryColor(key);

        // 繪製弧
        ctx.beginPath();
        ctx.arc(cx, cy, R, startAngle, endAngle);
        ctx.arc(cx, cy, innerR, endAngle, startAngle, true);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();

        // Legend
        var pct = Math.round(ratio * 100);
        legendHtml += '<div class="legend-item">';
        legendHtml += '<span class="legend-dot" style="background:' + color + '"></span>';
        legendHtml += '<span class="legend-label">' + getCategoryLabel(key) + '</span>';
        legendHtml += '<span class="legend-pct">' + pct + '%</span>';
        legendHtml += '</div>';

        startAngle = endAngle;
    });

    if (legendEl) legendEl.innerHTML = legendHtml;
}

function formatDayName(dateStr) {
    if (!dateStr) return "—";
    var dayNames = ["日", "一", "二", "三", "四", "五", "六"];
    var parts = dateStr.split("-");
    if (parts.length !== 3) return dateStr;
    var d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
    return parts[1] + "/" + parts[2] + "(" + dayNames[d.getDay()] + ")";
}

// ─── 設定視圖 ────────────────────────────────────────────────

function renderSettings(settings) {
    settings = settings || {};

    var keys = ["dailyLimit", "breakReminders", "breakInterval", "notifications", "retentionDays"];
    var secondsKeys = { dailyLimit: 3600, breakInterval: 60 };

    keys.forEach(function(key) {
        var el = $( "setting-" + key);
        if (!el) return;

        if (key === "breakReminders" || key === "notifications") {
            el.checked = !!settings[key];
        } else {
            var multiplier = secondsKeys[key] || 1;
            var val = settings[key] || 0;
            el.value = Math.round(val / multiplier);
        }
    });

    // 渲染分類網站列表
    renderCategoryTabs();
    renderDomainList(_selectedCategory);
}

function loadCategories() {
    sendMessage({ type: "GET_CLASSIFIER_CATEGORIES" }, function(cats) {
        _categories = cats || [];
    });
}

function renderCategoryTabs() {
    var el = $("category-tabs");
    if (!el) return;

    var catKeys = ["productive", "social", "entertainment", "news", "shopping", "other"];
    var html = "";
    catKeys.forEach(function(key) {
        var label = getCategoryLabel(key);
        var color = getCategoryColor(key);
        var active = key === _selectedCategory ? "active" : "";
        html += '<button class="cat-tab ' + active + '" ';
        html += 'data-cat="' + key + '" ';
        html += 'style="border-bottom:2px solid ' + (active ? color : "transparent") + '">';
        html += label + '</button>';
    });
    el.innerHTML = html;

    // 綁定點擊
    var tabs = el.querySelectorAll(".cat-tab");
    for (var i = 0; i < tabs.length; i++) {
        tabs[i].addEventListener("click", function() {
            _selectedCategory = this.getAttribute("data-cat");
            renderCategoryTabs();
            renderDomainList(_selectedCategory);
        });
    }
}

function renderDomainList(category) {
    var el = $("domain-list");
    if (!el) return;

    sendMessage({ type: "GET_DOMAINS_IN_CATEGORY", category: category }, function(domains) {
        domains = domains || [];
        var html = "";
        domains.forEach(function(domain) {
            html += '<div class="domain-item" data-domain="' + escapeHtml(domain) + '">';
            html += '<span class="domain-name">' + escapeHtml(domain) + '</span>';
            html += '<button class="remove-domain-btn" data-cat="' + category + '" data-domain="' + escapeHtml(domain) + '">';
            html += '<i class="mdi mdi-close"></i></button>';
            html += '</div>';
        });

        if (!domains.length) {
            html = '<div class="empty-state small"><span>尚無自訂網站</span></div>';
        }

        el.innerHTML = html;

        // 綁定移除
        var removeBtns = el.querySelectorAll(".remove-domain-btn");
        for (var i = 0; i < removeBtns.length; i++) {
            removeBtns[i].addEventListener("click", function() {
                var cat = this.getAttribute("data-cat");
                var domain = this.getAttribute("data-domain");
                sendMessage({ type: "REMOVE_USER_DOMAIN", category: cat, domain: domain }, function() {
                    renderDomainList(cat);
                });
            });
        }
    });
}

function saveCurrentSettings() {
    var newSettings = {};

    var dailyLimitH = parseFloat($("setting-dailyLimit") && $("setting-dailyLimit").value) || 4;
    newSettings.dailyLimit = Math.round(dailyLimitH * 3600);

    newSettings.breakReminders = !!($("setting-breakReminders") && $("setting-breakReminders").checked);
    newSettings.notifications = !!($("setting-notifications") && $("setting-notifications").checked);

    var breakIntervalM = parseInt($("setting-breakInterval") && $("setting-breakInterval").value) || 25;
    newSettings.breakInterval = breakIntervalM * 60;

    var retention = parseInt($("setting-retentionDays") && $("setting-retentionDays").value) || 90;
    newSettings.retentionDays = retention;

    sendMessage({ type: "UPDATE_SETTINGS", settings: newSettings }, function(res) {
        if (res && res.success) {
            showToast("設定已儲存 ✓");
        }
    });
}

// ─── 事件綁定 ────────────────────────────────────────────────

function bindEvents() {
    // Header 導航
    $("btn-home") && $("btn-home").addEventListener("click", function() { switchView("home"); });
    $("btn-stats") && $("btn-stats").addEventListener("click", function() { switchView("stats"); });
    $("btn-settings") && $("btn-settings").addEventListener("click", function() { switchView("settings"); });

    // 統計 tab 切換
    var statTabs = document.querySelectorAll(".stats-tab");
    for (var i = 0; i < statTabs.length; i++) {
        statTabs[i].addEventListener("click", function() {
            var range = this.getAttribute("data-range");
            _currentStatsRange = range;
            var tabs = document.querySelectorAll(".stats-tab");
            for (var j = 0; j < tabs.length; j++) tabs[j].classList.remove("active");
            this.classList.add("active");
            loadStatsData(range);
        });
    }

    // 分類展開
    $("btn-expand-categories") && $("btn-expand-categories").addEventListener("click", function() {
        _categoriesExpanded = !_categoriesExpanded;
        var listEl = $("category-list");
        var arrow = $("cat-arrow");
        if (listEl) listEl.style.display = _categoriesExpanded ? "block" : "none";
        if (arrow) {
            arrow.className = _categoriesExpanded ? "mdi mdi-chevron-up" : "mdi mdi-chevron-down";
        }
    });

    // 休息按鈕
    $("btn-break") && $("btn-break").addEventListener("click", function() {
        sendMessage({ type: "START_BREAK" }, function() {
            showToast("☕ 休息模式已開啟！");
        });
    });

    // 匯出
    $("btn-export") && $("btn-export").addEventListener("click", function() {
        exportData();
    });

    // 設定頁面設定變更（即時儲存）
    var settingInputs = document.querySelectorAll("#view-settings input, #view-settings .toggle input");
    for (var k = 0; k < settingInputs.length; k++) {
        settingInputs[k].addEventListener("change", function() {
            saveCurrentSettings();
        });
    }

    // 新增網站
    $("btn-add-domain") && $("btn-add-domain").addEventListener("click", function() {
        var input = $("new-domain-input");
        if (!input) return;
        var domain = input.value.trim();
        if (!domain) return;
        sendMessage({ type: "ADD_USER_DOMAIN", category: _selectedCategory, domain: domain }, function() {
            input.value = "";
            renderDomainList(_selectedCategory);
            showToast("已新增 " + domain);
        });
    });
    $("new-domain-input") && $("new-domain-input").addEventListener("keydown", function(e) {
        if (e.key === "Enter") $("btn-add-domain") && $("btn-add-domain").click();
    });

    // 匯出數據按鈕
    $("btn-export-data") && $("btn-export-data").addEventListener("click", function() {
        exportData();
    });

    // 清除全部數據
    $("btn-clear-data") && $("btn-clear-data").addEventListener("click", function() {
        if (confirm("確定要清除所有時間追蹤數據嗎？此操作不可恢復。")) {
            if (confirm("再次確認：所有歷史數據將被永久刪除！")) {
                sendMessage({ type: "CLEAR_ALL_DATA" }, function(res) {
                    if (res && res.success) {
                        showToast("所有數據已清除");
                        refreshCurrentView();
                    }
                });
            }
        }
    });

    // 重置設定
    $("btn-reset-settings") && $("btn-reset-settings").addEventListener("click", function() {
        if (confirm("確定要重置所有設定為預設值？")) {
            sendMessage({ type: "RESET_SETTINGS" }, function(res) {
                if (res && res.success) {
                    sendMessage({ type: "GET_SETTINGS" }, function(settings) {
                        renderSettings(settings || {});
                    });
                    showToast("設定已重置");
                }
            });
        }
    });
}

// ─── 匯出功能 ────────────────────────────────────────────────

function exportData() {
    sendMessage({ type: "EXPORT_DATA" }, function(response) {
        var records = response && response.records ? response.records : [];
        var blob = new Blob([JSON.stringify(records, null, 2)], { type: "application/json" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = "timepulse_export_" + getTodayUTC() + ".json";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast("已匯出 " + records.length + " 筆記錄");
    });
}

// ─── 工具函式 ────────────────────────────────────────────────

function sendMessage(msg, callback) {
    try {
        chrome.runtime.sendMessage(msg, function(response) {
            if (callback) callback(response);
        });
    } catch (e) {
        console.error("[TimePulse popup] sendMessage 錯誤:", e);
        if (callback) callback(null);
    }
}

function showToast(msg) {
    var existing = document.querySelector(".toast");
    if (existing) existing.remove();

    var toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = msg;
    document.body.appendChild(toast);

    requestAnimationFrame(function() {
        toast.classList.add("show");
    });

    setTimeout(function() {
        toast.classList.remove("show");
        setTimeout(function() { toast.remove(); }, 300);
    }, 2500);
}

function escapeHtml(str) {
    if (!str) return "";
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// ─── 格式化覆蓋（popup 端使用，不依賴 formatters.js）───

function formatTime(totalSeconds) {
    totalSeconds = Math.max(0, Math.floor(totalSeconds));
    var h = Math.floor(totalSeconds / 3600);
    var m = Math.floor((totalSeconds % 3600) / 60);
    var s = totalSeconds % 60;
    return (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
}

function formatTimeHuman(totalSeconds) {
    totalSeconds = Math.max(0, Math.floor(totalSeconds));
    var h = Math.floor(totalSeconds / 3600);
    var m = Math.floor((totalSeconds % 3600) / 60);
    if (h > 0) return h + "h " + (m < 10 ? "0" : "") + m + "m";
    return m + "m";
}

function getTodayUTC() {
    var now = new Date();
    var y = now.getUTCFullYear();
    var mo = now.getUTCMonth() + 1;
    var d = now.getUTCDate();
    return y + "-" + (mo < 10 ? "0" : "") + mo + "-" + (d < 10 ? "0" : "") + d;
}

function getPastDays(days) {
    var result = [];
    var today = new Date();
    for (var i = days - 1; i >= 0; i--) {
        var dt = new Date(today.getTime() - i * 86400000);
        var y = dt.getUTCFullYear();
        var mo = dt.getUTCMonth() + 1;
        var d = dt.getUTCDate();
        result.push(y + "-" + (mo < 10 ? "0" : "") + mo + "-" + (d < 10 ? "0" : "") + d);
    }
    return result;
}

// 將 GET_TODAY_STATS 路由到正確的處理
// popup 的 sendMessage 會發到 background，background.js 裡有對應處理
// 這裡直接使用 chrome.runtime.sendMessage，popup.js 和 background.js 通過訊息通訊
// 由於 popup 內沒有直接的方法，我們依賴 background 的訊息監聽
// GET_TODAY_STATS, GET_WEEK_STATS 等在 background.js 裡有處理
