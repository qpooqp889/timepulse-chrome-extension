# 🌱 TimePulse

### [繁體中文](./README.md) | [English](./README.en.md) | 简体中文

一款优雅的浏览器时间追踪工具，帮助你看见自己的数字时间分布。

---

## ✨ 功能特色

- ⏱️ **即时追踪** — 切换标签页时自动开始/停止计时，精确到秒
- 📊 **可视化统计** — 柱状图、甜甜圈图，直观看见时间分布
- 🏷️ **智能分类** — 自动将网站分为生产力、社交、娱乐等类别
- ⏰ **限时提醒** — 50%/75%/90%/100% 各阶段主动通知
- ☕ **番茄钟** — 定时休息提醒，保护身心健康
- 💾 **本地存储** — IndexedDB 本地持久化，无隐私顾虑
- 📤 **数据导出** — 一键导出 JSON，方便备份分析
- 🎨 **优雅 UI** — Emerald 绿色主题，极简现代设计

## 📦 安装方式

### 方法一：加载未打包扩展（开发用）

1. 打开 Chrome，进入 `chrome://extensions/`
2. 开启右上角「开发者模式」
3. 点击「加载未打包项目」
4. 选择本项目文件夹 `timepulse-chrome-extension/`
5. 🌱 图标出现在工具栏即成功

### 方法二：打包为 .crx（推荐长期使用）

在 Chrome 扩展页面点击「打包扩展功能」→ 选择 `timepulse-chrome-extension/` → 生成的 `.crx` 文件拖入 Chrome 即可。

## 🗂️ 项目架构

```
TimePulse/
├── manifest.json           # 扩展配置 (Manifest V3)
├── pages/
│   ├── popup.html         # 弹出界面
│   └── popup.js           # Popup UI 逻辑
├── background/
│   └── background.js      # Service Worker 主入口（含所有模块）
├── styles/
│   └── popup.css          # 全局样式
└── assets/
    └── icons/            # 扩展图标
```

## 🔧 技术栈

- **Manifest V3** — Chrome 扩展最新 API
- **IndexedDB** — 本地数据持久化
- **Vanilla JS (ES5)** — 无外部框架，轻量快速
- **Service Worker** — 后台运行，不影响效能
- **Canvas API** — 甜甜圈图表渲染

## 🛠️ 开发

```bash
# 安装依赖（用于生成图标）
npm install

# 生成图标
node generate-icons.js

# 修改代码后，在 chrome://extensions 点击 🔄 重新加载
```

## 📋 内置分类规则

| 分类 | 代表网站 |
|------|---------|
| 💼 生产力 | GitHub, Notion, Figma, Gmail, Slack, Linear... |
| 💬 社交 | Twitter/X, Reddit, LinkedIn, Discord, Telegram... |
| 🎬 娱乐 | YouTube, Netflix, Twitch, Spotify, Bilibili... |
| 📰 资讯 | Hacker News, Medium, Dev.to, BBC, TechCrunch... |
| 🛒 购物 | Amazon, Shopee, Taobao, eBay, Lazada... |

用户可在设置中自定义增减。

## ⚠️ 注意事项

- 无痕模式默认不追踪（可在设置中开启）
- 数据完全存在本地，不上传任何服务器
- 闲置 5 分钟自动暂停计时

## 📄 License

MIT
