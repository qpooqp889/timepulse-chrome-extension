// ============================================================
// classifier.js — 網站分類引擎
// ============================================================

// CATEGORIES 由 constants.js 注入

/**
 * 對傳入的 URL 進行分類
 * @param {string} url
 * @returns {string} category key
 */
function classifyURL(url) {
    if (!url) return "other";

    var domain = extractDomain(url);

    // 遍歷所有分類（排除 other）
    var categoryKeys = Object.keys(CATEGORIES);
    for (var i = 0; i < categoryKeys.length; i++) {
        var catKey = categoryKeys[i];
        if (catKey === "other") continue;

        var domains = CATEGORIES[catKey].domains;
        for (var j = 0; j < domains.length; j++) {
            var pattern = domains[j].toLowerCase();
            // 精確匹配或子域名匹配
            if (domain === pattern || domain.endsWith("." + pattern)) {
                return catKey;
            }
        }
    }

    return "other";
}

/**
 * 取得分類的元數據
 * @param {string} categoryKey
 * @returns {object|null}
 */
function getCategoryInfo(categoryKey) {
    if (CATEGORIES[categoryKey]) {
        return {
            label: CATEGORIES[categoryKey].label,
            color: CATEGORIES[categoryKey].color
        };
    }
    return {
        label: CATEGORIES["other"].label,
        color: CATEGORIES["other"].color
    };
}

/**
 * 取得所有分類列表（帶元數據）
 * @returns {Array}
 */
function getAllCategories() {
    var result = [];
    var keys = Object.keys(CATEGORIES);
    for (var i = 0; i < keys.length; i++) {
        var key = keys[i];
        result.push({
            key: key,
            label: CATEGORIES[key].label,
            color: CATEGORIES[key].color
        });
    }
    return result;
}

/**
 * 使用者自訂分類網站（新增到某分類的 domains 陣列）
 * @param {string} categoryKey
 * @param {string} domain
 */
function addUserDomain(categoryKey, domain) {
    domain = (domain || "").toLowerCase().trim();
    if (!domain) return;

    // 移除協議前綴
    domain = domain.replace(/^https?:\/\//, "").replace(/^www\./, "");
    // 移除路徑
    domain = domain.split("/")[0];

    if (!CATEGORIES[categoryKey]) categoryKey = "other";

    var domains = CATEGORIES[categoryKey].domains;
    // 避免重複
    for (var i = 0; i < domains.length; i++) {
        if (domains[i].toLowerCase() === domain) return;
    }
    domains.push(domain);
}

/**
 * 從某分類中移除一個網站
 * @param {string} categoryKey
 * @param {string} domain
 */
function removeUserDomain(categoryKey, domain) {
    domain = (domain || "").toLowerCase().trim();
    if (!CATEGORIES[categoryKey]) return;

    var domains = CATEGORIES[categoryKey].domains;
    for (var i = domains.length - 1; i >= 0; i--) {
        if (domains[i].toLowerCase() === domain) {
            domains.splice(i, 1);
        }
    }
}

/**
 * 取得某分類下的所有網站（內建 + 用戶自訂）
 * @param {string} categoryKey
 * @returns {string[]}
 */
function getDomainsInCategory(categoryKey) {
    if (!CATEGORIES[categoryKey]) return [];
    return CATEGORIES[categoryKey].domains.slice();
}
