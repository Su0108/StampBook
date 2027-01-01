// patch-navbar-scope.js — bottom/side nav now shows ONLY on Home, Invoices,
// Reports and Profile. Every other screen (Create, Add Payment, Add Expense,
// Business Settings, Invoice detail, Client detail, Notifications, Help,
// Clients, Payments, History, Expenses, ...) hides it, like the user asked.
// Idempotent: safe to run more than once.
const fs = require('fs');

function rep(file, old, neu, label) {
  let s = fs.readFileSync(file, 'utf8');
  if (s.includes(neu)) { console.log('already applied:', label); return false; }
  if (!s.includes(old)) { console.log('MISSING:', label); return false; }
  s = s.replace(old, neu);
  fs.writeFileSync(file, s);
  console.log('applied:', label);
  return true;
}

// 1) app.js: define the allowlist and toggle a new body class every navigation
rep(
  'app.js',
  "const CHROMELESS_SCREENS = ['splash','login','register','otp','admin','admin-user-detail','admin-notices'];",
  "const CHROMELESS_SCREENS = ['splash','login','register','otp','admin','admin-user-detail','admin-notices'];\nconst NAV_SCREENS = ['home','invoices','reports','profile'];",
  'app.js: NAV_SCREENS allowlist'
);

rep(
  'app.js',
  "document.body.classList.toggle('no-chrome', CHROMELESS_SCREENS.includes(name) || isPublicInvoiceRoute);",
  "document.body.classList.toggle('no-chrome', CHROMELESS_SCREENS.includes(name) || isPublicInvoiceRoute);\n  document.body.classList.toggle('no-navbar', !NAV_SCREENS.includes(name));",
  'app.js: toggle no-navbar on every goto()'
);

// 2) style.css: hide nav + reclaim its bottom padding when no-navbar is set
rep(
  'style.css',
  'body.no-chrome .bottomnav{\n  display:none\n}',
  "body.no-chrome .bottomnav{\n  display:none\n}\nbody.no-navbar .bottomnav{\n  display:none\n}\nbody.no-navbar .screen{\n  padding-bottom:24px\n}",
  'style.css: hide nav + adjust screen padding on non-nav screens'
);

// 3) index.html actually loads style.min.css, not style.css, so the same
//    rule (minified form) has to go there too or nothing changes on screen.
let minChanged = false;
if (fs.existsSync('style.min.css')) {
  minChanged = rep(
    'style.min.css',
    'body.no-chrome .bottomnav{display:none}',
    'body.no-chrome .bottomnav{display:none}body.no-navbar .bottomnav{display:none}body.no-navbar .screen{padding-bottom:24px}',
    'style.min.css: hide nav + adjust screen padding on non-nav screens'
  );
} else {
  console.log('MISSING: style.min.css not found (skipped; only style.css was patched)');
}

// 4) bump the style.min.css cache-busting version + sw.js cache version,
//    but only the first time this patch actually changes style.min.css,
//    so re-running the patch never double-bumps versions.
if (minChanged) {
  let html = fs.readFileSync('index.html', 'utf8');
  html = html.replace(/(style\.min\.css\?v=)(\d+)/, (_, a, n) => a + (parseInt(n, 10) + 1));
  fs.writeFileSync('index.html', html);
  console.log('bumped: style.min.css?v= in index.html');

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
  }
}

console.log('done.');
