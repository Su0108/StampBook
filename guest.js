// guest.js - web-only guest/demo mode. Native APK is unaffected (always requires login).
(function(){
  var cap = window.Capacitor;
  var native = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  window.GUEST_OK = ['home','help','terms','privacy','refund','features','pricing','about'];
  window.__guest = false;
  function guestOn(){ try{ return !!(window.__guest && !getAuth()); }catch(e){ return false; } }

  var css = document.createElement('style');
  css.textContent =
    'body.guest .guest-hide{display:none!important}' +
    'body.guest ins.adsbygoogle,body.guest #anchor-ad-bar{display:none!important}' +
    '#guest-banner{margin:4px 16px 12px;padding:12px 14px;border-radius:14px;background:#fdf1ef;border:1px solid #f1d2cd;display:none}' +
    '#guest-banner b{display:block;font-size:13.5px;margin-bottom:3px}' +
    '#guest-banner span{display:block;font-size:12.5px;line-height:1.5;color:#6b5f5d;margin-bottom:10px}' +
    '#guest-banner button{border:0;border-radius:10px;background:#C0392B;color:#fff;font-weight:700;font-size:13px;padding:9px 16px}' +
    '#guest-explore{text-align:center;margin-top:14px;display:none}' +
    '#guest-explore button{background:none;border:0;color:#C0392B;font-weight:700;font-size:14px;text-decoration:underline}';
  document.head.appendChild(css);

  function begin(){
    window.__guest = true;
    try{ profile.name = 'Guest'; profile.designation = 'Demo mode'; }catch(e){}
    try{ paintStaticChrome(); }catch(e){}
  }
  window.guestEntry = function(){
    if(native || getAuth()) return false;
    if(/^#\/(login|register|otp)/.test(location.hash)) return false;
    begin(); return true;
  };
  window.startGuest = function(){ begin(); goto('home'); };

  // no ads while browsing as a guest
  var _off = window.adsCurrentlyOff;
  if(typeof _off === 'function') window.adsCurrentlyOff = function(){ return guestOn() || _off.apply(this, arguments); };

  function decorate(){
    var g = guestOn();
    document.body.classList.toggle('guest', g);
    var home = document.getElementById('screen-home');
    if(home){
      var b = document.getElementById('guest-banner');
      if(!b){
        b = document.createElement('div'); b.id = 'guest-banner';
        b.innerHTML = '<b>You are exploring StampBook as a guest</b><span>This is a demo. Log in to create invoices, add clients and record payments. Read about features, pricing and policies in Help &amp; Support.</span><button onclick="goto(\'login\')">Log in or sign up</button> <button style="background:#fff;color:#C0392B;border:1px solid #C0392B" onclick="goto(\'help\')">Help &amp; Support</button>';
        var tb = home.querySelector('.topbar');
        if(tb && tb.parentNode) tb.parentNode.insertBefore(b, tb.nextSibling); else home.insertBefore(b, home.firstChild);
      }
      b.style.display = g ? 'block' : 'none';
    }
    var hb = document.getElementById('help-back'); if(hb) hb.setAttribute('onclick', "goto('" + (g ? 'home' : 'profile') + "')");
    var ex = document.getElementById('guest-explore');
    if(ex) ex.style.display = (!native && !getAuth()) ? 'block' : 'none';
  }
  var _goto = window.goto;
  window.goto = function(){ var r = _goto.apply(this, arguments); try{ decorate(); }catch(e){} return r; };

  // About rows inside Help & Support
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
  try{ decorate(); }catch(e){}
})();
