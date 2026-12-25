// Web-only "install the app" popup. Shown to visitors who are not using the app, at most once every 6 hours.
(function(){
  try{
    var cap = window.Capacitor;
    if(cap && cap.isNativePlatform && cap.isNativePlatform()) return;           // already inside the app
    if(/iPhone|iPad|iPod/i.test(navigator.userAgent)) return;                   // no iOS build
    if(window.matchMedia && matchMedia('(display-mode: standalone)').matches) return; // installed as PWA
  }catch(e){ return; }

  var KEY_LAST = 'sb_install_popup_last', KEY_DONE = 'sb_install_popup_done';
  var EVERY_MS = 6 * 60 * 60 * 1000;
  function get(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  function set(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }
  if(get(KEY_DONE) === '1') return;

  // Don't interrupt a client who opened a payment link.
  function onPaymentLink(){ return /^#\/(p|pay|invoice)\//.test(location.hash) || (typeof publicInvoiceView !== 'undefined' && publicInvoiceView); }

  var APK = 'https://github.com/Su0108/StampBook-APK/releases/latest/download/StampBook.apk';

  function close(){ var el = document.getElementById('sb-install-pop'); if(el) el.remove(); }
  function show(){
    if(document.getElementById('sb-install-pop')) return;
    set(KEY_LAST, String(Date.now()));
    var wrap = document.createElement('div');
    wrap.id = 'sb-install-pop';
    wrap.setAttribute('role','dialog'); wrap.setAttribute('aria-modal','true');
    wrap.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center;padding:16px;';
    wrap.innerHTML =
      '<div style="position:relative;width:100%;max-width:420px;background:var(--card,#fff);color:var(--ink,#1b1b1b);border-radius:20px;padding:22px 20px 18px;box-shadow:0 20px 50px rgba(0,0,0,.3);font-family:inherit">'
      + '<button id="sb-ip-x" aria-label="Close" style="position:absolute;top:10px;right:12px;border:0;background:transparent;font-size:24px;line-height:1;color:var(--muted,#777);cursor:pointer">&times;</button>'
      + '<div style="font-size:18px;font-weight:800;margin-right:26px">Get the StampBook app</div>'
      + '<div style="font-size:13.5px;line-height:1.55;margin-top:8px;color:var(--muted,#666)">Install the app and log in: invoices, payments and reminders are faster, everything stays saved, and payment notifications reach you instantly.</div>'
      + '<button id="sb-ip-dl" style="margin-top:16px;width:100%;height:46px;border:0;border-radius:12px;background:var(--red,#C0392B);color:#fff;font-weight:700;font-size:15px;cursor:pointer">Download app</button>'
      + '<div style="display:flex;gap:10px;margin-top:10px">'
      + '<button id="sb-ip-later" style="flex:1;height:40px;border:1px solid var(--line,#ddd);border-radius:10px;background:transparent;color:inherit;font-size:13px;cursor:pointer">Maybe later</button>'
      + '<button id="sb-ip-done" style="flex:1;height:40px;border:1px solid var(--line,#ddd);border-radius:10px;background:transparent;color:inherit;font-size:13px;cursor:pointer">I already installed it</button>'
      + '</div></div>';
    document.body.appendChild(wrap);
    document.getElementById('sb-ip-x').onclick = close;
    document.getElementById('sb-ip-later').onclick = close;
    document.getElementById('sb-ip-done').onclick = function(){ set(KEY_DONE,'1'); close(); };
    document.getElementById('sb-ip-dl').onclick = function(){ close(); window.location.href = APK; };
    wrap.addEventListener('click', function(e){ if(e.target === wrap) close(); });
  }

  function due(){ var last = Number(get(KEY_LAST) || 0); return !last || (Date.now() - last) >= EVERY_MS; }

  // Wait until the visitor has actually reached the app (past the splash/login screen is not required, but not mid-boot).
  var tries = 0;
  (function tick(){
    if(onPaymentLink()) return;                 // never on payment links
    if(!due()) return;
    var active = document.querySelector('.screen.active');
    if(!active || active.id === 'screen-splash'){ if(++tries < 40) return setTimeout(tick, 500); return; }
    setTimeout(function(){ if(!onPaymentLink() && due()) show(); }, 2500);
  })();
})();
