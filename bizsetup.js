// Suggest finishing Business Settings. Shown on Home; repeats once a day until the settings are filled in.
(function(){
  var tries = 0;
  function key(){ try{ return 'sb_biz_nudge_' + currentAuth.id; }catch(e){ return null; } }
  function incomplete(){ try{ return !business.upi && !business.address && !business.gstin; }catch(e){ return false; } }
  function close(){ var e = document.getElementById('sb-biz-nudge'); if(e) e.remove(); }
  function show(k){
    try{ localStorage.setItem(k, String(Date.now())); }catch(e){}
    var d = document.createElement('div');
    d.id = 'sb-biz-nudge';
    d.setAttribute('role','dialog');
    d.style.cssText = 'position:fixed;inset:0;z-index:99998;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center;padding:16px';
    d.innerHTML = '<div style="width:100%;max-width:420px;background:var(--card,#fff);color:var(--ink,#1b1b1b);border-radius:20px;padding:22px 20px 18px;box-shadow:0 10px 40px rgba(0,0,0,.25)">'
      + '<div style="font-size:18px;font-weight:700">Set up your business first</div>'
      + '<div style="font-size:13.5px;line-height:1.55;margin-top:8px;color:var(--muted,#666)">Go to Profile and open Business Settings. Add your business name, address, UPI ID and logo, so your invoices look professional and clients can pay you easily.</div>'
      + '<button id="sb-bn-go" style="margin-top:16px;width:100%;height:46px;border:0;border-radius:12px;background:var(--red,#C0392B);color:#fff;font-weight:600;font-size:15px;cursor:pointer">Open Business Settings</button>'
      + '<button id="sb-bn-later" style="margin-top:10px;width:100%;height:40px;border:1px solid var(--line,#ddd);border-radius:10px;background:transparent;color:inherit;font-size:14px;cursor:pointer">Later</button></div>';
    document.body.appendChild(d);
    document.getElementById('sb-bn-later').onclick = close;
    document.getElementById('sb-bn-go').onclick = function(){ close(); try{ goto('business'); }catch(e){} };
  }
  var t = setInterval(function(){
    if(++tries > 400){ clearInterval(t); return; }
    try{
      if(performance.now() < 8000) return;
      if(window.__demoActive || typeof currentAuth === 'undefined' || !currentAuth || currentAuth.id === 'demo-user') return;
      if(currentAuth.role === 'admin') return;
      var k = key(); if(!k) return;
      var last = +localStorage.getItem(k) || 0;
      if(last === 1) { clearInterval(t); return; }
      if(last && Date.now() - last < 24*3600*1000) { clearInterval(t); return; }
      var act = document.querySelector('.screen.active');
      if(!act || act.id !== 'screen-home') return;
      if(typeof dataLoading !== 'undefined' && dataLoading) return;
      if(document.getElementById('sb-install-pop') || document.getElementById('sb-biz-nudge')) return;
      if(!incomplete()){ try{ localStorage.setItem(k,'1'); }catch(e){} clearInterval(t); return; }
      clearInterval(t); show(k);
    }catch(e){}
  }, 1500);
})();
