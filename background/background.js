// ============================================================
// background.js — TimePulse Service Worker (Manifest V3)
// ============================================================

var CATEGORIES = {
    productive: { label: "💼 生產力", color: "#10B981", domains: ["github.com","gitlab.com","gitee.com","notion.so","figma.com","excalidraw.com","docs.google.com","mail.google.com","slack.com","linear.app","asana.com","trello.com","monday.com","jira.atlassian.com","zapier.com","make.com","miro.com","canva.com","dropbox.com","drive.google.com","office.com","outlook.live.com","protonmail.com","hey.com"] },
    social: { label: "💬 社交", color: "#6366F1", domains: ["twitter.com","x.com","facebook.com","instagram.com","threads.net","reddit.com","linkedin.com","discord.com","t.me","web.telegram.org","whatsapp.com","signal.org","snapchat.com","tiktok.com","weibo.com","pinterest.com","tumblr.com","mastodon.social","bsky.app"] },
    entertainment: { label: "🎬 娛樂", color: "#F59E0B", domains: ["youtube.com","youtu.be","netflix.com","twitch.tv","kick.com","bilibili.com","spotify.com","soundcloud.com","vimeo.com","dailymotion.com","crunchyroll.com","disneyplus.com","primevideo.com","hbomax.com","9gag.com","imgur.com","giphy.com"] },
    news: { label: "📰 資訊", color: "#0EA5E9", domains: ["news.ycombinator.com","theguardian.com","bbc.com","reuters.com","techcrunch.com","theverge.com","wired.com","arstechnica.com","medium.com","dev.to","hashnode.com","lobste.rs","hn.algolia.com"] },
    shopping: { label: "🛒 購物", color: "#EC4899", domains: ["amazon.com","amazon.co.jp","amazon.co.uk","shopee.tw","taobao.com","tmall.com","ebay.com","etsy.com","lazada.com","aliexpress.com","walmart.com","target.com","bestbuy.com","newegg.com","costco.com"] },
    other: { label: "📁 其他", color: "#94A3B8", domains: [] }
};
var DEFAULT_SETTINGS = { dailyLimit: 14400, pomodoroWork: 1500, pomodoroBreak: 300, idleTimeout: 300, notifications: true, breakReminders: true, breakInterval: 1500, trackIncognito: false, retentionDays: 90 };
var NOTIFY_THRESHOLDS = [0.5, 0.75, 0.9, 1.0];

// ─── FORMATT ─────────────────────────────────────────────────

function pad(n) { return (n < 10 ? "0" : "") + n; }
function getTodayUTC() { var now = new Date(); return now.getUTCFullYear() + "-" + pad(now.getUTCMonth() + 1) + "-" + pad(now.getUTCDate()); }
function formatDateUTC(d) { return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate()); }
function getPastDays(days) { var r=[], t=new Date(); for(var i=days-1;i>=0;i--){var d=new Date(t.getTime()-i*86400000); r.push(formatDateUTC(d));} return r; }
function getWeekRangeUTC() { var now=new Date(), dow=now.getUTCDay(), diff=(dow===0)?-6:1-dow; var mon=new Date(now.getTime()+diff*86400000), sun=new Date(mon.getTime()+6*86400000); return {start:formatDateUTC(mon),end:formatDateUTC(sun)}; }
function getMonthRangeUTC() { var now=new Date(), y=now.getUTCFullYear(), m=now.getUTCMonth(); var start=y+"-"+pad(m+1)+"-01"; var lastDay=new Date(Date.UTC(y,m+1,0)).getUTCDate(); return {start:start,end:y+"-"+pad(m+1)+"-"+pad(lastDay)}; }
function extractDomain(url) { if(!url)return""; try{return url.replace(/^https?:\/\//,"").replace(/^www\./,"").split("/")[0].split(":")[0].toLowerCase();}catch(e){return url;} }
function formatTimeHuman(s) { s=Math.max(0,Math.floor(s||0)); var h=Math.floor(s/3600),m=Math.floor((s%3600)/60); return h>0?h+"h "+pad(m)+"m":m+"m"; }

// ─── DATABASE ────────────────────────────────────────────────

var DB_NAME="TimePulseDB", DB_VERSION=1, db=null;
function initDB(cb) { if(typeof indexedDB==="undefined"){cb&&cb(null);return;} var req=indexedDB.open(DB_NAME,DB_VERSION); req.onerror=function(e){console.error("[TimePulse] IndexedDB錯誤:",e);cb&&cb(null);}; req.onsuccess=function(e){db=e.target.result;console.log("[TimePulse] IndexedDB OK");cb&&cb(db);}; req.onupgradeneeded=function(e){var d=e.target.result; if(!d.objectStoreNames.contains("sessions")){var s=d.createObjectStore("sessions",{keyPath:"id",autoIncrement:true}); s.createIndex("domain","domain",{unique:false}); s.createIndex("date","date",{unique:false}); s.createIndex("category","category",{unique:false});} if(!d.objectStoreNames.contains("settings"))d.createObjectStore("settings",{keyPath:"key"});}; }
function getOS(name,mode){if(!db)return null;return db.transaction(name,mode||"readonly").objectStore(name);}
function upsert(name,data,cb){var s=getOS(name,"readwrite");if(!s){cb&&cb(false);return;} var r=data.id!==undefined?s.put(data):s.add(data); r.onsuccess=function(){cb&&cb(true);}; r.onerror=function(e){console.error("[TimePulse] upsert錯誤");cb&&cb(false);};}
function getAll(name,cb){var s=getOS(name);if(!s){cb&&cb([]);return;} var r=s.getAll(); r.onsuccess=function(e){cb&&cb(e.target.result||[]);}; r.onerror=function(){cb&&cb([]);};}
function getByIdx(name,idx,val,cb){var s=getOS(name);if(!s){cb&&cb([]);return;} var r=s.index(idx).getAll(val); r.onsuccess=function(e){cb&&cb(e.target.result||[]);}; r.onerror=function(){cb&&cb([]);};}
function saveSetting(k,v,cb){upsert("settings",{key:k,value:v},cb);}
function saveSettings(obj,cb){var ks=Object.keys(obj),p=ks.length,d=0,ok=true; if(p===0){cb&&cb(true);return;} ks.forEach(function(k){saveSetting(k,obj[k],function(s){if(!s)ok=false;d++;if(d===p&&cb)cb(ok);});});}
function loadAllSettings(cb){getAll("settings",function(rs){var s={};if(rs&&rs.length)rs.forEach(function(r){s[r.key]=r.value;});cb&&cb(s);});}
function getSessionsInRange(a,b,cb){var s=getOS("sessions");if(!s){cb&&cb([]);return;}var r=[];var req=s.openCursor(); req.onsuccess=function(e){var c=e.target.result;if(c){var v=c.value;if(v.date>=a&&v.date<=b)r.push(v);c.continue();}else{cb&&cb(r);}}; req.onerror=function(){cb&&cb([]);};}
function getDailySessions(date,cb){getSessionsInRange(date,date,function(rs){if(!rs||!rs.length){cb&&cb({});return;}var m={};rs.forEach(function(r){if(!m[r.domain])m[r.domain]={domain:r.domain,title:r.title,category:r.category,date:r.date,seconds:0,sessions:0,lastSeen:0};m[r.domain].seconds+=r.seconds||0;m[r.domain].sessions+=1;if(r.lastSeen>m[r.domain].lastSeen)m[r.domain].lastSeen=r.lastSeen;});cb&&cb(m);});}
function saveSession(data,cb){var date=data.date||getTodayUTC(),domain=data.domain;getByIdx("sessions","domain",domain,function(ex){var match=null;if(ex&&ex.length){for(var i=0;i<ex.length;i++)if(ex[i].date===date){match=ex[i];break;}}if(match){match.seconds+=(data.seconds||0);match.sessions+=1;match.lastSeen=data.lastSeen||Date.now();match.updatedAt=Date.now();upsert("sessions",match,cb);}else{data.sessions=1;data.updatedAt=Date.now();upsert("sessions",data,cb);}});}
function pruneOld(days,cb){var cut=new Date();cut.setDate(cut.getDate()-days);var cs=formatDateUTC(cut);var s=getOS("sessions","readwrite");if(!s){cb&&cb(false);return;}var cnt=0;var req=s.openCursor(); req.onsuccess=function(e){var c=e.target.result;if(c){if(c.value.date<cs){c.delete();cnt++;}c.continue();}else{console.log("[TimePulse] 清理"+cnt+"筆舊數據");cb&&cb(true);}}; req.onerror=function(){cb&&cb(false);};}
function clearAll(cb){var ns=["sessions","settings"];var p=ns.length,suc=true;ns.forEach(function(n){var s=getOS(n,"readwrite");if(s){var r=s.clear();r.onsuccess=function(){p--;if(p===0)cb&&cb(suc);};r.onerror=function(){suc=false;p--;if(p===0)cb&&cb(false);};}else{p--;if(p===0)cb&&cb(false);}});}

// ─── CLASSIFIER ──────────────────────────────────────────────

function classifyURL(url){if(!url)return"other";var d=extractDomain(url);var ks=Object.keys(CATEGORIES);for(var i=0;i<ks.length;i++){var k=ks[i];if(k==="other")continue;var ds=CATEGORIES[k].domains;for(var j=0;j<ds.length;j++){var p=ds[j].toLowerCase();if(d===p||d.endsWith("."+p))return k;}}return"other";}
function getAllCategories(){var r=[],ks=Object.keys(CATEGORIES);for(var i=0;i<ks.length;i++){var k=ks[i];r.push({key:k,label:CATEGORIES[k].label,color:CATEGORIES[k].color});}return r;}
function addUserDomain(cat,domain){domain=(domain||"").toLowerCase().trim().replace(/^https?:\/\//,"").replace(/^www\./,"").split("/")[0];if(!domain)return;if(!CATEGORIES[cat])cat="other";var ds=CATEGORIES[cat].domains;for(var i=0;i<ds.length;i++)if(ds[i].toLowerCase()===domain)return;ds.push(domain);}
function removeUserDomain(cat,domain){domain=(domain||"").toLowerCase().trim();if(!CATEGORIES[cat])return;var ds=CATEGORIES[cat].domains;for(var i=ds.length-1;i>=0;i--)if(ds[i].toLowerCase()===domain)ds.splice(i,1);}
function getDomainsInCategory(cat){if(!CATEGORIES[cat])return[];return CATEGORIES[cat].domains.slice();}

// ─── TRACKER ─────────────────────────────────────────────────

var _st=null,_sets={},_ti=null,_sa=null,_lastTab=null,_nth={};
function initTracker(s){_sets=s||{};_st={currentDomain:null,currentTitle:null,currentTabId:null,startTime:null,elapsedSeconds:0,isIdle:false,isPaused:false,lastSaveTime:null,dailyTotal:0,breakActive:false,breakStartTime:null};restoreToday();startTicker();startAutoSave();console.log("[TimePulse] 追蹤器初始化");}
function startTicker(){if(_ti)clearInterval(_ti);_ti=setInterval(tick,1000);}
function stopTicker(){if(_ti){clearInterval(_ti);_ti=null;}}
function tick(){if(!_st||_st.isIdle||_st.isPaused||_st.breakActive)return;_st.elapsedSeconds++;_st.dailyTotal=(_st.dailyTotal||0)+1;broadcast();checkThresh();}
function broadcast(){var s=getState();chrome.runtime.sendMessage({type:"TRACKER_STATE_UPDATE",data:s},function(){});}
function sendNotif(title,msg){if(!_sets||!_sets.notifications)return;try{chrome.notifications.create("tp_"+Date.now(),{type:"basic",iconUrl:"assets/icons/icon128.png",title:title,message:msg,priority:2},function(){});}catch(e){console.error("[TimePulse] 通知錯誤",e);}}
function checkThresh(){if(!_sets||!_sets.dailyLimit)return;var total=(_st&&_st.dailyTotal)||0,limit=parseInt(_sets.dailyLimit,10),ratio=total/limit;var today=getTodayUTC();if(!_nth[today])_nth[today]={};var map={50:0.5,75:0.75,90:0.9,100:1.0};var msgs={50:"時間已過半！今天上網 "+formatTimeHuman(total)+"，繼續保持喔 💪",75:"使用已達 75%！剩下約 "+formatTimeHuman(Math.max(0,limit-total))+"，且用且珍惜 ⚖️",90:"⚠️ 使用已達 90%！只剩 "+formatTimeHuman(Math.max(0,limit-total))+"，準備收尾了！",100:"🚨 今日限時已用完！適當休息 🌿"};var ks=[50,75,90,100];for(var k=0;k<ks.length;k++){var key=ks[k];if(ratio>=map[key]&&!_nth[today][key]){_nth[today][key]=true;sendNotif("🌱 TimePulse — "+key+"% 限時提醒",msgs[key]);}}}
function onTab(tabId){if(!_st)return;if(tabId===_lastTab)return;if(_st.elapsedSeconds>0)saveCurrent();_lastTab=tabId;chrome.tabs.get(tabId,function(tab){if(!tab||!tab.url||tab.url.indexOf("chrome://")===0||tab.url.indexOf("about:")===0){_st.currentDomain=null;_st.currentTitle=null;_st.currentTabId=null;_st.elapsedSeconds=0;_st.startTime=null;broadcast();return;}_st.currentTabId=tabId;_st.currentDomain=extractDomain(tab.url);_st.currentTitle=tab.title||_st.currentDomain;_st.elapsedSeconds=0;_st.startTime=Date.now();_st.isIdle=false;broadcast();});}
function saveCurrent(){if(!_st||!_st.currentDomain||_st.elapsedSeconds<=0)return;saveSession({domain:_st.currentDomain,title:_st.currentTitle||_st.currentDomain,category:classifyURL("https://"+_st.currentDomain),date:getTodayUTC(),seconds:_st.elapsedSeconds,lastSeen:Date.now()},function(ok){if(ok)_st.elapsedSeconds=0;});}
function startAutoSave(){if(_sa)clearInterval(_sa);_sa=setInterval(saveCurrent,60000);}
function restoreToday(){var today=getTodayUTC();getDailySessions(today,function(m){var total=0,ds=Object.keys(m);for(var i=0;i<ds.length;i++)total+=m[ds[i]].seconds;if(_st)_st.dailyTotal=total;console.log("[TimePulse] 恢復今日:"+formatTimeHuman(total));});}
function onIdle(state){if(!_st)return;if(state==="idle"||state==="locked"){_st.isIdle=true;if(_st.elapsedSeconds>0)saveCurrent();_st.elapsedSeconds=0;}else if(state==="active"){_st.isIdle=false;if(_st.currentDomain)_st.startTime=Date.now();}broadcast();}
function startBreak(){if(!_st)return;if(_st.elapsedSeconds>0)saveCurrent();_st.breakActive=true;_st.breakStartTime=Date.now();broadcast();}
function endBreak(){if(!_st)return;_st.breakActive=false;_st.breakStartTime=null;_st.elapsedSeconds=0;_st.startTime=Date.now();broadcast();}
function getState(){if(!_st)return{domain:null,elapsed:0,dailyTotal:0,isIdle:false,isPaused:false,breakActive:false,settings:_sets};return{domain:_st.currentDomain,title:_st.currentTitle,elapsed:_st.elapsedSeconds,dailyTotal:_st.dailyTotal||0,isIdle:_st.isIdle,isPaused:_st.isPaused,breakActive:_st.breakActive,category:_st.currentDomain?classifyURL("https://"+_st.currentDomain):"other",settings:_sets};}
function flushStop(){saveCurrent();stopTicker();if(_sa){clearInterval(_sa);_sa=null;}console.log("[TimePulse] 追蹤器已停止");}

// ─── NOTIFIER ────────────────────────────────────────────────

var _nset={},_pomo=null,_lastBreak=null;
function initNotifier(s){_nset=s||{};startBreakReminder();}
function startBreakReminder(){if(_pomo){clearInterval(_pomo);_pomo=null;}if(!_nset||!_nset.breakReminders)return;_pomo=setInterval(checkBreak,(_nset.breakInterval||1500)*1000);}
function checkBreak(){if(!_nset||!_nset.breakReminders)return;if(!_st||_st.breakActive)return;var now=Date.now();if(_lastBreak&&(now-_lastBreak)<300000)return;_lastBreak=now;var ws=_nset.pomodoroWork||1500,bs=_nset.pomodoroBreak||300;sendBreakNotif("☕ 休息一下！","你已連續工作 "+formatTimeHuman(ws)+"，站起來走走吧！\n休息 "+formatTimeHuman(bs)+" 讓效率更高 🌿");}
function sendBreakNotif(title,msg){if(!_nset||!_nset.notifications)return;try{chrome.notifications.create("timepulse_break",{type:"basic",iconUrl:"assets/icons/icon128.png",title:title,message:msg,buttons:[{title:"🛑 開始休息"},{title:"⏱️ 稍後提醒"}],priority:1},function(){});}catch(e){console.error("[TimePulse] 休息通知錯誤",e);}}
function onNotifBtn(notifId,btnIdx){if(notifId==="timepulse_break"){if(btnIdx===0)startBreak();else if(btnIdx===1)_lastBreak=Date.now()-((_nset.breakInterval||1500)-900)*1000;}try{chrome.notifications.clear(notifId,function(){});}catch(e){}}

// ─── SETTINGS ────────────────────────────────────────────────

var _cached=null;
function initSettings(cb){loadAllSettings(function(st){_cached={};var ks=Object.keys(DEFAULT_SETTINGS);for(var i=0;i<ks.length;i++){_cached[ks[i]]=st[ks[i]]!==undefined?st[ks[i]]:DEFAULT_SETTINGS[ks[i]];}cb&&cb(_cached);});}
function getSettings(){return _cached||Object.assign({},DEFAULT_SETTINGS);}
function applySettings(ns,cb){if(!_cached)_cached=Object.assign({},DEFAULT_SETTINGS);var ks=Object.keys(ns);for(var i=0;i<ks.length;i++)_cached[ks[i]]=validate(ks[i],ns[ks[i]]);saveSettings(ns,function(ok){if(ok){if(typeof updateTrackerSettings==="function")updateTrackerSettings(_cached);if(typeof updateNotifierSettings==="function")updateNotifierSettings(_cached);}cb&&cb(ok);});}
function validate(k,v){switch(k){case"dailyLimit":case"pomodoroWork":case"pomodoroBreak":case"idleTimeout":case"breakInterval":case"retentionDays":v=parseInt(v,10);break;case"notifications":case"breakReminders":case"trackIncognito":v=!!v;break;}return v;}
function resetSettings(cb){_cached=Object.assign({},DEFAULT_SETTINGS);saveSettings(DEFAULT_SETTINGS,cb);}
function updateTrackerSettings(s){_sets=s;}
function updateNotifierSettings(s){_nset=s;startBreakReminder();}

// ─── STATS ───────────────────────────────────────────────────

function getTodayStats(cb){var today=getTodayUTC();getDailySessions(today,function(m){var r={date:today,totalSeconds:0,categories:{},domains:[]};var ds=Object.keys(m);ds.forEach(function(d){var rec=m[d];r.totalSeconds+=rec.seconds||0;var cat=rec.category||"other";if(!r.categories[cat])r.categories[cat]={seconds:0,domains:[]};r.categories[cat].seconds+=rec.seconds||0;r.categories[cat].domains.push({domain:d,title:rec.title||d,seconds:rec.seconds||0});});r.domains=ds.map(function(d){return m[d];}).sort(function(a,b){return b.seconds-a.seconds;});cb&&cb(r);});}
function getWeekStats(cb){var rg=getWeekRangeUTC();getSessionsInRange(rg.start,rg.end,function(rs){var days=getPastDays(7);var r={start:rg.start,end:rg.end,daily:{},weeklyTotal:0,dailyAverage:0,peakDay:null,peakSeconds:0};days.forEach(function(d){r.daily[d]={total:0,categories:{}};});if(rs)rs.forEach(function(rec){if(!r.daily[rec.date])r.daily[rec.date]={total:0,categories:{}};r.daily[rec.date].total+=rec.seconds||0;var cat=rec.category||"other";if(!r.daily[rec.date].categories[cat])r.daily[rec.date].categories[cat]=0;r.daily[rec.date].categories[cat]+=rec.seconds||0;});var dks=Object.keys(r.daily);dks.forEach(function(d){var t=r.daily[d].total;r.weeklyTotal+=t;if(t>r.peakSeconds){r.peakSeconds=t;r.peakDay=d;}});r.dailyAverage=Math.round(r.weeklyTotal/7);cb&&cb(r);});}
function getMonthStats(cb){var rg=getMonthRangeUTC();getSessionsInRange(rg.start,rg.end,function(rs){var r={start:rg.start,end:rg.end,days:{},monthlyTotal:0,dailyAverage:0,topDomains:[],categoryBreakdown:{}};var cur=new Date(rg.start+"T00:00:00Z"),end=new Date(rg.end+"T00:00:00Z");while(cur<=end){var ds=formatDateUTC(cur);r.days[ds]=0;cur.setUTCDate(cur.getUTCDate()+1);}var dt={};if(rs)rs.forEach(function(rec){if(r.days[rec.date]!==undefined)r.days[rec.date]+=rec.seconds||0;r.monthlyTotal+=rec.seconds||0;if(!dt[rec.domain])dt[rec.domain]={domain:rec.domain,title:rec.title,category:rec.category,seconds:0};dt[rec.domain].seconds+=rec.seconds||0;var cat=rec.category||"other";if(!r.categoryBreakdown[cat])r.categoryBreakdown[cat]=0;r.categoryBreakdown[cat]+=rec.seconds||0;});var dc=Object.keys(r.days).length;r.dailyAverage=Math.round(r.monthlyTotal/dc);var dks=Object.keys(dt);r.topDomains=dks.map(function(d){return dt[d];}).sort(function(a,b){return b.seconds-a.seconds;}).slice(0,10);cb&&cb(r);});}
function getLimitProgress(limit,cb){getTodayStats(function(s){var total=s.totalSeconds||0,lim=limit||14400;cb&&cb({total:total,limit:lim,remaining:Math.max(0,lim-total),percentage:lim>0?Math.min(100,Math.round((total/lim)*100)):0,overtime:total>lim});});}

// ─── SERVICE WORKER LIFECYCLE ────────────────────────────────

chrome.runtime.onInstalled.addListener(function(details){console.log("[TimePulse] 安裝 v1.0.0",details.reason);initDB(function(dbOK){if(dbOK){initSettings(function(sets){initTracker(sets);initNotifier(sets);if(sets.retentionDays)pruneOld(sets.retentionDays,function(){});console.log("[TimePulse] 系統就緒");});}});});
chrome.runtime.onStartup.addListener(function(){console.log("[TimePulse] 瀏覽器啟動");initDB(function(dbOK){if(dbOK){loadAllSettings(function(st){var m={};var ks=Object.keys(DEFAULT_SETTINGS);for(var i=0;i<ks.length;i++)m[ks[i]]=st[ks[i]]!==undefined?st[ks[i]]:DEFAULT_SETTINGS[ks[i]];initTracker(m);initNotifier(m);});}});});

// 分頁事件
chrome.tabs.onActivated.addListener(function(info){onTab(info.tabId);});
chrome.webNavigation.onCompleted.addListener(function(d){if(d.frameId===0)onTab(d.tabId);});

// 閒置
chrome.idle.onStateChanged.addListener(function(state){onIdle(state);});

// 通知
chrome.notifications.onButtonClicked.addListener(function(notifId,btnIdx){onNotifBtn(notifId,btnIdx);});

// 訊息路由
chrome.runtime.onMessage.addListener(function(req,sender,res){
    var t=req.type||"";
    if(t==="GET_STATE"){res(getState());return true;}
    if(t==="GET_SETTINGS"){res(getSettings());return true;}
    if(t==="UPDATE_SETTINGS"){var ns=req.settings||{};var ks=Object.keys(ns);for(var i=0;i<ks.length;i++)ns[ks[i]]=validate(ks[i],ns[ks[i]]);applySettings(ns,function(ok){res({success:ok,settings:ns});});return true;}
    if(t==="RESET_SETTINGS"){resetSettings(function(ok){res({success:ok});});return true;}
    if(t==="GET_TODAY_STATS"){getTodayStats(function(s){res(s);});return true;}
    if(t==="GET_WEEK_STATS"){getWeekStats(function(s){res(s);});return true;}
    if(t==="GET_MONTH_STATS"){getMonthStats(function(s){res(s);});return true;}
    if(t==="GET_LIMIT_PROGRESS"){getLimitProgress(req.dailyLimit||14400,function(p){res(p);});return true;}
    if(t==="GET_CLASSIFIER_CATEGORIES"){res(getAllCategories());return true;}
    if(t==="ADD_USER_DOMAIN"){addUserDomain(req.category||"other",req.domain||"");res({success:true});return true;}
    if(t==="REMOVE_USER_DOMAIN"){removeUserDomain(req.category||"other",req.domain||"");res({success:true});return true;}
    if(t==="GET_DOMAINS_IN_CATEGORY"){res(getDomainsInCategory(req.category||"other"));return true;}
    if(t==="START_BREAK"){startBreak();res({success:true});return true;}
    if(t==="END_BREAK"){endBreak();res({success:true});return true;}
    if(t==="CLEAR_ALL_DATA"){clearAll(function(ok){res({success:ok});});return true;}
    if(t==="EXPORT_DATA"){getSessionsInRange("2000-01-01",getTodayUTC(),function(rs){res({records:rs||[]});});return true;}
    if(t==="FLUSH_SESSION"){saveCurrent();res({success:true});return true;}
    res({error:"unknown type:"+t});return true;
});

chrome.runtime.onSuspend.addListener(function(){flushStop();});
console.log("[TimePulse] Service Worker 啟動");
