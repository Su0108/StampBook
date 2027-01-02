// patch-bump-cache.js — forces the app's service worker to drop its old
// cached copy of index.html/app.js/style.min.css and fetch the fresh OTA
// files. Run this after any patch that changes index.html/app.js/style*.css
// but forgets to bump the cache version (like patch-namaste.js did).
const fs = require('fs');

let html = fs.readFileSync('index.html', 'utf8');
html = html.replace(/(app\.js\?v=)(\d+)/, (_, a, n) => a + (parseInt(n, 10) + 1));
html = html.replace(/(style\.min\.css\?v=)(\d+)/, (_, a, n) => a + (parseInt(n, 10) + 1));
fs.writeFileSync('index.html', html);
console.log('bumped: app.js / style.min.css versions in index.html');

if (fs.existsSync('sw.js')) {
  let sw = fs.readFileSync('sw.js', 'utf8');
  const m = sw.match(/sb-shell-v(\d+)/);
  if (m) {
    const next = 'sb-shell-v' + (parseInt(m[1], 10) + 1);
    sw = sw.replace(/sb-shell-v\d+/g, next);
    fs.writeFileSync('sw.js', sw);
    console.log('bumped: sw.js cache version ->', next);
  } else {
    console.log('MISSING: sw.js cache version marker');
  }
} else {
  console.log('MISSING: sw.js not found');
}

console.log('done. Now re-commit/push, then in the app tap Update again.');
