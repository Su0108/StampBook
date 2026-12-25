(function(){
  var cap = window.Capacitor;
  if(!(cap && cap.isNativePlatform && cap.isNativePlatform())) return;
  var REPO = 'Su0108/StampBook-APK';
  var STARTED = 'sb_update_started';
  var busy = false;

  // ---------- small popup UI ----------
  var refs = {};
  function ui(title, msg, pct, buttons){
    var old = document.getElementById('sb-update');
    if(old) old.remove();
    var o = document.createElement('div');
    o.id = 'sb-update';
    o.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:99999;display:flex;align-items:center;justify-content:center;padding:24px;';
    var b = document.createElement('div');
    b.style.cssText = 'background:#fff;color:#111;border-radius:16px;padding:22px;max-width:320px;width:100%;text-align:center;font-family:sans-serif;';
    var h = document.createElement('div');
    h.style.cssText = 'font-size:18px;font-weight:800;margin-bottom:8px;';
    h.textContent = title;
    var p = document.createElement('div');
    p.style.cssText = 'font-size:14px;color:#444;white-space:pre-line;';
    p.textContent = msg;
    b.append(h, p);
    refs = {};
    if(pct !== null && pct !== undefined){
      var track = document.createElement('div');
      track.style.cssText = 'height:10px;background:#eee;border-radius:6px;margin-top:16px;overflow:hidden;';
      var bar = document.createElement('div');
      bar.style.cssText = 'height:100%;width:0;background:#d90000;transition:width .2s;';
      track.appendChild(bar);
      var label = document.createElement('div');
      label.style.cssText = 'font-size:13px;color:#666;margin-top:6px;';
      b.append(track, label);
      refs.bar = bar; refs.label = label;
      progress(pct);
    }
    (buttons || []).forEach(function(x){
      var btn = document.createElement('button');
      btn.textContent = x.text;
      btn.style.cssText = 'width:100%;padding:12px;border:0;border-radius:10px;font-size:15px;font-weight:700;margin-top:10px;background:' + (x.bg || '#d90000') + ';color:' + (x.color || '#fff') + ';';
      btn.onclick = x.fn;
      b.appendChild(btn);
    });
    o.appendChild(b);
    document.body.appendChild(o);
  }
  function close(){
    var o = document.getElementById('sb-update');
    if(o) o.remove();
  }
  function progress(pct){
    if(!refs.bar) return;
    if(pct < 0){
      refs.bar.style.width = '40%';
      refs.label.textContent = 'Downloading…';
    } else {
      refs.bar.style.width = pct + '%';
      refs.label.textContent = pct + '%';
    }
  }

  // ---------- update flows ----------
  function startOta(latest, zipUrl){
    var AU = cap.Plugins.AppUpdater;
    var handle = null;
    function done(){ if(handle){ try{ handle.remove(); }catch(e){} handle = null; } }
    ui('Downloading update', 'Please keep the app open.', 0, []);
    try{
      var l = AU.addListener('progress', function(d){ progress(d && typeof d.percent === 'number' ? d.percent : -1); });
      if(l && l.then) l.then(function(x){ handle = x; });
    }catch(e){}
    AU.downloadBundle({ url: zipUrl, version: String(latest) }).then(function(){
      done();
      ui('Update ready', 'The new version is downloaded. Restart to finish the update.', null, [
        { text: 'Restart now', fn: function(){
            ui('Updating…', 'The app will restart.', null, []);
            AU.applyBundle({ version: String(latest) }).catch(function(e){
              ui('Update failed', String(e && e.message ? e.message : e), null, [{ text: 'Close', fn: close }]);
            });
        } },
        { text: 'Later', bg: 'transparent', color: '#666', fn: close }
      ]);
    }).catch(function(e){
      done();
      ui('Update failed', String(e && e.message ? e.message : e), null, [
        { text: 'Try again', fn: function(){ startOta(latest, zipUrl); } },
        { text: 'Close', bg: 'transparent', color: '#666', fn: close }
      ]);
    });
  }

  function startApk(latest, apkUrl){
    try{ localStorage.setItem(STARTED, String(Date.now())); }catch(e){}
    var started = false;
    try{
      if(cap.Plugins && cap.Plugins.AppUpdater && cap.Plugins.AppUpdater.download){
        cap.Plugins.AppUpdater.download({ url: apkUrl, name: 'StampBook-v' + latest + '.apk' })
          .catch(function(){ window.location.href = apkUrl; });
        started = true;
      }
    }catch(e){}
    if(!started) window.location.href = apkUrl;
    ui('Downloading update',
      'This update needs a full app install.\n\nPull down the notification bar to see the download progress. When it finishes, the install screen opens. If Android asks, allow "Install unknown apps" for StampBook, then tap Install.',
      null, [{ text: 'OK', fn: close }]);
  }

  // ---------- version check ----------
  async function webBuild(apkBuild){
    try{
      var r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
      if(r.ok){
        var j = await r.json();
        var n = parseInt(j && j.build, 10);
        if(n) return n;
      }
    }catch(e){}
    return apkBuild;
  }

  async function check(){
    if(busy) return;
    try{
      var info = await cap.Plugins.App.getInfo();
      var apkBuild = parseInt(info.build, 10) || 0;
      var curWeb = await webBuild(apkBuild);
      var r = await fetch('https://api.github.com/repos/' + REPO + '/releases/latest');
      if(!r.ok) return;
      var rel = await r.json();
      var latest = parseInt(String(rel.tag_name).replace(/\D/g, ''), 10) || 0;
      if(latest <= curWeb) return;
      var assets = rel.assets || [];
      var apk = assets.find(function(a){ return /\.apk$/i.test(a.name); });
      var zip = assets.find(function(a){ return a.name === 'www.zip'; });
      var m = /minApk=(\d+)/.exec(rel.body || '');
      var minApk = m ? parseInt(m[1], 10) : latest;
      var needApk = !zip || apkBuild < minApk;
      if(needApk && !apk) return;
      try{ if(sessionStorage.getItem('sb_update_later') === String(latest)) return; }catch(e){}
      if(needApk){
        try{
          var t = parseInt(localStorage.getItem(STARTED) || '0', 10);
          if(Date.now() - t < 15 * 60 * 1000) return;
        }catch(e){}
      }
      if(document.getElementById('sb-update')) return;
      busy = true;
      ui('Update available',
        needApk ? 'A new version of StampBook is ready.' : 'A new version of StampBook is ready. It downloads inside the app, no reinstall needed.',
        null, [
          { text: 'Update now', fn: function(){
              if(needApk) startApk(latest, apk.browser_download_url);
              else startOta(latest, zip.browser_download_url);
          } },
          { text: 'Later', bg: 'transparent', color: '#666', fn: function(){
              try{ sessionStorage.setItem('sb_update_later', String(latest)); }catch(e){}
              busy = false;
              close();
          } }
        ]);
    }catch(e){ busy = false; }
  }

  setTimeout(check, 3000);
  cap.Plugins.App.addListener('appStateChange', function(s){ if(s && s.isActive) check(); });
})();
