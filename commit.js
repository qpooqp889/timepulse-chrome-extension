const { execSync } = require('child_process');
const path = 'C:\\Users\\qpooq\\.qclaw\\workspace\\timepulse-chrome-extension';
const msg = 'Fix background.js - merge all modules inline, fix popup.html script path';
execSync('git add .', { cwd: path, encoding: 'utf8' });
execSync('git commit -m "' + msg + '"', { cwd: path, encoding: 'utf8' });
console.log('Done');
