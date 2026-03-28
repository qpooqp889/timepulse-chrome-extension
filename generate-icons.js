// generate-icons.js — 生成 TimePulse 擴展圖標
const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const SIZES = [16, 32, 48, 128];
const OUT_DIR = path.join(__dirname, 'assets', 'icons');

// 確保目錄存在
if (!fs.existsSync(OUT_DIR)) {
    fs.mkdirSync(OUT_DIR, { recursive: true });
}

// Emerald 綠色
const GREEN = { r: 16, g: 185, b: 129, alpha: 1 };
const WHITE = { r: 255, g: 255, b: 255, alpha: 1 };

/**
 * 根據尺寸生成 SVG 圖標
 */
function buildSVG(size) {
    const cx = size / 2;
    const cy = size / 2;
    const r = size * 0.36;

    // 時鐘錶盤
    const circleR = size * 0.38;

    // 時針/分針
    const hourAngle = -Math.PI / 3;  // 10點10分
    const minAngle = Math.PI / 6;

    const hourX = cx + r * 0.45 * Math.cos(hourAngle);
    const hourY = cy + r * 0.45 * Math.sin(hourAngle);
    const minX = cx + r * 0.7 * Math.cos(minAngle);
    const minY = cy + r * 0.7 * Math.sin(minAngle);

    const stroke = size / 9;
    const smallR = size / 16;

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <!-- 背景圓形 -->
  <circle cx="${cx}" cy="${cy}" r="${circleR}" fill="#10B981"/>
  <!-- 錶盤 -->
  <circle cx="${cx}" cy="${cy}" r="${circleR * 0.82}" fill="none" stroke="rgba(255,255,255,0.3)" stroke-width="${stroke * 0.6}"/>
  <!-- 時針 -->
  <line x1="${cx}" y1="${cy}" x2="${hourX}" y2="${hourY}" stroke="white" stroke-width="${stroke}" stroke-linecap="round"/>
  <!-- 分針 -->
  <line x1="${cx}" y1="${cy}" x2="${minX}" y2="${minY}" stroke="white" stroke-width="${stroke * 0.75}" stroke-linecap="round"/>
  <!-- 秒針（紅色小點） -->
  <line x1="${cx}" y1="${cy}" x2="${cx + r * 0.8 * Math.cos(2.1)}" y2="${cy + r * 0.8 * Math.sin(2.1)}" stroke="#FCA5A5" stroke-width="${stroke * 0.4}" stroke-linecap="round"/>
  <!-- 中心點 -->
  <circle cx="${cx}" cy="${cy}" r="${smallR}" fill="white"/>
  <!-- 葉子（脈搏效果） -->
  <path d="M ${cx + r * 0.15} ${cy - r * 0.55} Q ${cx + r * 0.6} ${cy - r * 0.8} ${cx + r * 0.85} ${cy - r * 0.3} Q ${cx + r * 0.65} ${cy - r * 0.15} ${cx + r * 0.5} ${cy + r * 0.1} Q ${cx + r * 0.3} ${cy - r * 0.1} ${cx + r * 0.15} ${cy - r * 0.55} Z" fill="#6EE7B7" opacity="0.9"/>
</svg>`;
}

async function generateIcons() {
    console.log('🎨 生成 TimePulse 圖標...');

    for (const size of SIZES) {
        const svg = buildSVG(size);
        const outPath = path.join(OUT_DIR, `icon${size}.png`);

        await sharp(Buffer.from(svg))
            .resize(size, size)
            .png()
            .toFile(outPath)
            .then(() => console.log(`  ✅ icon${size}.png`))
            .catch(err => console.error(`  ❌ icon${size}.png:`, err));
    }

    // 為 popup 也生成一個大一點的
    const svg128 = buildSVG(512);
    await sharp(Buffer.from(svg128))
        .resize(128, 128)
        .png()
        .toFile(path.join(OUT_DIR, 'icon128.png'))
        .then(() => console.log('  ✅ icon128.png'));

    console.log('\n✨ 所有圖標生成完成！');
}

generateIcons().catch(console.error);
