// patch-namaste.js — Home header becomes "Namaste, <first name>" with a small
// status line underneath: a green tick if the account is phone/email verified
// ("Registered"), and — only when NOT running inside the native app — a
// "Download the app" link. Idempotent.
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

// 1) index.html: add a status line under the greeting
rep(
  'index.html',
  '<h1 id="home-username">Subhadip Mandal</h1>',
  '<h1 id="home-username">Subhadip Mandal</h1>\n          <div class="muted" id="home-substatus" style="font-size:12px;margin-top:2px;display:flex;align-items:center;gap:5px;"></div>',
  'index.html: home-substatus line'
);

// 2) app.js: greet by first name + fill in the status line
rep(
  'app.js',
  "$('home-username').textContent = profile.name;",
  `const _firstName = (profile.name || '').trim().split(/\\s+/)[0] || profile.name || '';
  $('home-username').textContent = 'Namaste, ' + _firstName;
  try{
    const _sub = $('home-substatus');
    if(_sub){
      if(window.__demoActive){
        _sub.style.display = 'none';
      } else {
        _sub.style.display = 'flex';
        const _verified = !!profile.phoneVerified;
        const _native = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
        let html = _verified
          ? '<span style="display:flex;align-items:center;gap:3px;color:var(--green);">' + ic('check',13) + ' Registered</span>'
          : '<span>Not verified</span>';
        if(!_native){
          html += '<span style="opacity:.45;">&middot;</span><a href="https://github.com/Su0108/StampBook-APK/releases/latest/download/StampBook.apk" style="color:var(--red);font-weight:700;text-decoration:none;">Download the app</a>';
        }
        _sub.innerHTML = html;
      }
    }
  }catch(e){}`,
  'app.js: Namaste greeting + registered/app-download status'
);

console.log('done.');
