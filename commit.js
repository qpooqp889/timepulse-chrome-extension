const { execSync } = require('child_process');
const path = 'C:\\Users\\qpooq\\.qclaw\\workspace\\timepulse-chrome-extension';
const msg = 'TimePulse v1.0.0 - initial commit';
execSync('git add .', { cwd: path, encoding: 'utf8' });
execSync('git commit -m "' + msg + '"', { cwd: path, encoding: 'utf8' });
console.log('Committed successfully');
