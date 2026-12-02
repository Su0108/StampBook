(function(){
  var cap = window.Capacitor;
  if(!(cap && cap.isNativePlatform && cap.isNativePlatform())) return;
  var REPO = 'Su0108/StampBook';
  var STARTED = 'sb_update_started';

  function btn(text, bg, color){
    var b = document.createElement('button');
    b.textContent = text;
    b.style.cssText = 'width:100%;padding:12px;border:0;border-radius:10px;font-size:15px;font-weight:700;margin-top:8px;background:' + bg + ';color:' + color + ';';
    return b;
  }

  function render(ver, url, stage){
    var old = document.getElementById('sb-update');
    if(old) old.remove();
    var o = document.createElement('div');
    o.id = 'sb-update';
    o.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:99999;display:flex;align-items:center;justify-content:center;padding:24px;';
    var b = document.createElement('div');
    b.style.cssText = 'background:#fff;color:#111;border-radius:16px;padding:22px;max-width:320px;width:100%;text-align:center;font-family:sans-serif;';
    var h = document.createElement('div');
    h.style.cssText = 'font-size:18px;font-weight:800;margin-bottom:8px;';
    var p = document.createElement('div');
    p.style.cssText = 'font-size:14px;color:#444;white-space:pre-line;text-align:left;';
    b.append(h, p);
    if(stage === 'ask'){
      h.textContent = 'Update available';
      p.style.textAlign = 'center';
      p.textContent = 'A new version of StampBook is ready.';
      var y = btn('Update now', '#d90000', '#fff');
      var n = btn('Later', 'transparent', '#666');
      y.onclick = function(){
        try{ localStorage.setItem(STARTED, String(Date.now())); }catch(e){}
        // Native downloader: shows a normal download notification with progress, then opens the installer.
        var started = false;
        try{
          if(cap.Plugins && cap.Plugins.AppUpdater){
            cap.Plugins.AppUpdater.download({ url: url, name: 'StampBook-v' + ver + '.apk' })
              .catch(function(){ window.location.href = url; });
            started = true;
          }
        }catch(e){}
        if(!started){
          try{
            if(cap.Plugins && cap.Plugins.Browser){ cap.Plugins.Browser.open({ url: url }); }
            else { window.location.href = url; }
          }catch(e){ window.location.href = url; }
        }
        render(ver, url, 'steps');
      };
      n.onclick = function(){
        try{ sessionStorage.setItem('sb_update_later', String(ver)); }catch(e){}
        o.remove();
      };
      b.append(y, n);
    } else {
      h.textContent = 'Downloading update';
      p.textContent = 'Download started. Pull down the notification bar to see the progress.\n\nWhen it finishes, the install screen opens by itself. If Android asks, allow "Install unknown apps" for StampBook, then tap Install.';
      var ok = btn('OK', '#d90000', '#fff');
      ok.onclick = function(){ o.remove(); };
      b.append(ok);
    }
    o.appendChild(b);
    document.body.appendChild(o);
  }

  async function check(){
    try{
      var info = await cap.Plugins.App.getInfo();
      var cur = parseInt(info.build, 10) || 0;
      var r = await fetch('https://api.github.com/repos/' + REPO + '/releases/latest');
      if(!r.ok) return;
      var rel = await r.json();
      var latest = parseInt(String(rel.tag_name).replace(/\D/g, ''), 10) || 0;
      if(latest <= cur) return;
      var apk = (rel.assets || []).find(function(a){ return /\.apk$/i.test(a.name); });
      if(!apk) return;
      try{ if(sessionStorage.getItem('sb_update_later') === String(latest)) return; }catch(e){}
      try{
        var t = parseInt(localStorage.getItem(STARTED) || '0', 10);
        if(Date.now() - t < 15 * 60 * 1000) return;
      }catch(e){}
      if(document.getElementById('sb-update')) return;
      render(latest, apk.browser_download_url, 'ask');
    }catch(e){}
  }

  setTimeout(check, 3000);
  cap.Plugins.App.addListener('appStateChange', function(s){ if(s && s.isActive) check(); });
})();
