// guest.js - web-only demo mode (works with demo.js). Native APK is unaffected: it always requires login.
(function(){
  var cap = window.Capacitor;
  var native = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  function isDemo(){ try{ return !!(currentAuth && currentAuth.id === 'demo-user'); }catch(e){ return false; } }

  var css = document.createElement('style');
  css.textContent =
    'body.guest .adblock-wrap,body.guest ins.adsbygoogle,body.guest #anchor-ad-bar,body.guest #sbchat-entry,body.guest #sbchat-fab{display:none!important}' +
    '#guest-banner{margin:4px 16px 12px;padding:12px 14px;border-radius:14px;background:#fdf1ef;border:1px solid #f1d2cd;display:none}' +
    '#guest-banner b{display:block;font-size:13.5px;margin-bottom:3px}' +
    '#guest-banner span{display:block;font-size:12.5px;line-height:1.5;color:#6b5f5d;margin-bottom:10px}' +
    '#guest-banner button{border:0;border-radius:10px;background:#C0392B;color:#fff;font-weight:700;font-size:13px;padding:9px 16px}' +
    '#guest-explore{text-align:center;margin-top:14px;display:none}' +
    '#guest-explore button{background:none;border:0;color:#C0392B;font-weight:700;font-size:14px;text-decoration:underline}';
  document.head.appendChild(css);

  async function startDemo(){
    if(window.__demoReset) window.__demoReset();
    currentAuth = { id:'demo-user', email:'demo@stampbook.shop', name:'Demo User', role:'user', loggedInAt:new Date().toISOString() };
    window.__demoActive = true;
    try{ profile.name = 'Demo User'; profile.designation = 'Demo account'; profile.email = 'demo@stampbook.shop'; profile.adsEnabled = false; }catch(e){}
    try{ await fetchAllData(); }catch(e){}
    try{ paintStaticChrome(); }catch(e){}
  }
  function exitDemo(){
    window.__demoActive = false;
    currentAuth = null;
    try{ clients = []; invoices = []; payments = []; expenses = []; activity = []; }catch(e){}
    try{ profile.name = ''; profile.designation = ''; profile.email = ''; profile.adsEnabled = true; }catch(e){}
    try{ paintStaticChrome(); }catch(e){}
  }
  window.guestEntry = async function(){
    if(native || (typeof getAuth === 'function' && getAuth())) return false;
    if(/^#\/(register|otp)/.test(location.hash)) return false;
    // '#/login' left over in the address bar or history still opens the demo; only a reload on the login screen stays there
    if(/^#\/login/.test(location.hash)){ try{ if(isReloadNavigation()) return false; }catch(e){} }
    await startDemo();
    return true;
  };
  window.startGuest = async function(){ await startDemo(); goto('home'); };

  var _off = window.adsCurrentlyOff;
  if(typeof _off === 'function') window.adsCurrentlyOff = function(){ return isDemo() || _off.apply(this, arguments); };

  function decorate(){
    var d = isDemo();
    document.body.classList.toggle('guest', d);
    var home = document.getElementById('screen-home');
    if(home){
      var b = document.getElementById('guest-banner');
      if(!b){
        b = document.createElement('div'); b.id = 'guest-banner';
        b.innerHTML = '<b>Demo mode</b><span>You are exploring StampBook with sample data. Everything works, but nothing is saved. Log in or sign up to use it for real.</span><button onclick="goto(\'login\')">Log in or sign up</button> <button style="background:#fff;color:#C0392B;border:1px solid #C0392B" onclick="goto(\'help\')">Help &amp; Support</button>';
        var tb = home.querySelector('.topbar');
        if(tb && tb.parentNode) tb.parentNode.insertBefore(b, tb.nextSibling); else home.insertBefore(b, home.firstChild);
      }
      b.style.display = d ? 'block' : 'none';
    }
    var ex = document.getElementById('guest-explore');
    if(ex) ex.style.display = (!native && !isDemo()) ? 'block' : 'none';
  }
  var _goto = window.goto;
  window.goto = function(name){
    if(name === 'login' && isDemo()) exitDemo();
    var r = _goto.apply(this, arguments);
    try{ decorate(); }catch(e){}
    return r;
  };

  var _help = window.renderHelp;
  window.renderHelp = function(){
    var r = _help.apply(this, arguments);
    try{
      [['help-features','invoice',' Features'],['help-pricing','wallet',' Pricing &amp; Payments'],['help-about','user',' About StampBook']].forEach(function(x){
        var e = document.getElementById(x[0]); if(e) e.innerHTML = ic(x[1],17) + x[2];
      });
      ['help-chevA','help-chevB','help-chevC'].forEach(function(id){ var e = document.getElementById(id); if(e) e.innerHTML = ic('chevron',16); });
    }catch(e){}
    return r;
  };
  ['features','pricing','about'].forEach(function(n){
    var e = document.getElementById(n + '-back'); if(e) e.innerHTML = ic('back',18);
  });
  // ---- demo polish: profile + sharing ----
  var _logout = window.doLogout;
  window.doLogout = function(){ if(isDemo()){ goto('login'); return; } return _logout.apply(this, arguments); };
  var _share = window.shareInvoice;
  window.shareInvoice = function(){
    if(isDemo()){ try{ showToast('This is sample data. Log in to share real invoices.'); }catch(e){} return; }
    return _share.apply(this, arguments);
  };
  function demoProfile(){
    try{
      var d = isDemo(), b = document.getElementById('logout-btn');
      if(b){
        b.innerHTML = d ? ic('user',16) + ' Log In' : ic('logout',16) + ' Log Out';
        b.className = d ? 'btn' : 'btn line';
        b.style.cssText = d ? 'margin-top:6px;' : 'color:var(--red);border-color:var(--red-100);margin-top:6px;';
      }
      ['menu-editprofile','menu-turnoffads','menu-notif'].forEach(function(id){
        var e = document.getElementById(id), row = e && e.closest('.menurow');
        if(row) row.style.display = d ? 'none' : '';
      });
    }catch(e){}
  }
  var _goto2 = window.goto;
  window.goto = function(){ var r = _goto2.apply(this, arguments); demoProfile(); return r; };
  var _paint = window.paintStaticChrome;
  if(typeof _paint === 'function') window.paintStaticChrome = function(){ var r = _paint.apply(this, arguments); demoProfile(); return r; };
  demoProfile();
  try{ decorate(); }catch(e){}
})();
