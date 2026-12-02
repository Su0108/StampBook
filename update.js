(function(){
  var cap = window.Capacitor;
  if(!(cap && cap.isNativePlatform && cap.isNativePlatform())) return;
  var REPO = 'Su0108/StampBook';

  function popup(ver, url){
    if(document.getElementById('sb-update')) return;
    var o = document.createElement('div');
    o.id = 'sb-update';
    o.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:99999;display:flex;align-items:center;justify-content:center;padding:24px;';
    var b = document.createElement('div');
    b.style.cssText = 'background:#fff;color:#111;border-radius:16px;padding:22px;max-width:320px;width:100%;text-align:center;font-family:sans-serif;';
    var h = document.createElement('div');
    h.style.cssText = 'font-size:18px;font-weight:800;margin-bottom:8px;';
    h.textContent = 'Update available';
    var p = document.createElement('div');
    p.style.cssText = 'font-size:14px;margin-bottom:18px;color:#444;';
    p.textContent = 'A new version of StampBook is ready.';
    var y = document.createElement('button');
    y.textContent = 'Update now';
    y.style.cssText = 'width:100%;padding:12px;border:0;border-radius:10px;background:#d90000;color:#fff;font-weight:700;font-size:15px;margin-bottom:8px;';
    var n = document.createElement('button');
    n.textContent = 'Later';
    n.style.cssText = 'width:100%;padding:10px;border:0;background:none;color:#666;font-size:14px;';
    y.onclick = function(){ o.remove(); cap.Plugins.Browser.open({ url: url }); };
    n.onclick = function(){
      try{ sessionStorage.setItem('sb_update_later', String(ver)); }catch(e){}
      o.remove();
    };
    b.append(h, p, y, n);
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
      popup(latest, apk.browser_download_url);
    }catch(e){}
  }

  setTimeout(check, 3000);
  cap.Plugins.App.addListener('appStateChange', function(s){ if(s && s.isActive) check(); });
})();
