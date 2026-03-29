const { execSync } = require('child_process');
const path = 'C:\\Users\\qpooq\\.qclaw\\workspace\\timepulse-chrome-extension';
const msg = 'Add trilingual README (zh-TW, English, zh-CN)';
execSync('git add .', { cwd: path, encoding: 'utf8' });
try {
    execSync('git commit -m "' + msg + '"', { cwd: path, encoding: 'utf8' });
    console.log('Committed');
} catch (e) {
    console.log('Nothing to commit');
}
