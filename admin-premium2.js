/* StampBook Admin — premium layer 2 (JS) + anti-"auto refresh" guard. */
(function(){
  var $ = function(i){ return document.getElementById(i); };
  var SV = function(p){ return '<svg viewBox="0 0 24 24">'+p+'</svg>'; };
  var IC = {
    bell: SV('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10 21a2 2 0 0 0 4 0"/>'),
    mail: SV('<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 8l9 6 9-6"/>'),
    shield: SV('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/><path d="M9 12l2 2 4-4"/>'),
    clock: SV('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    list: SV('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>')
  };

  /* ===== 1. Guard: ignore background re-renders of the admin screen ===== */
  var lastInput = 0, rendered = false;
  ['touchstart','click','keydown','input'].forEach(function(ev){
    document.addEventListener(ev, function(){ lastInput = Date.now(); }, true);
  });
  function adminActive(){ var a = document.querySelector('.screen.active'); return !!(a && a.id === 'screen-admin'); }
  function idle(){ return Date.now() - lastInput > 8000; }
  try{
    if(typeof window.goto === 'function'){
      var _goto = window.goto;
      window.goto = function(screen, opts){
        if(screen === 'admin' && rendered && adminActive() && idle()) return;   // background call: leave the screen alone
        return _goto.apply(this, arguments);
      };
    }
    if(typeof window.renderAdmin === 'function'){
      var _ra = window.renderAdmin;
      window.renderAdmin = function(){
        if(rendered && adminActive() && idle()) return Promise.resolve();
        rendered = true;
        return _ra.apply(this, arguments);
      };
    }
  }catch(e){}

  /* ===== 2. Section heads: icon chips ===== */
  var HEAD_IC = {
    'login activity':['clock','#2a5fa5','#1d4578'], 'email this user':['mail','#2a5fa5','#1d4578'],
    'push notification to this user':['bell','#c0392b','#9c2c1f'], 'app push notification':['bell','#c0392b','#9c2c1f'],
    'broadcast email':['mail','#2a5fa5','#1d4578']
  };
  function iconHeads(){
    document.querySelectorAll('#admin-user-detail-body .section-head h2, #admin-tab-broadcast .section-head h2').forEach(function(h){
      if(h.getAttribute('data-pm')) return;
      var k = h.textContent.trim().toLowerCase(), d = HEAD_IC[k]; if(!d) return;
      h.setAttribute('data-pm','1');
      var chip = document.createElement('span'); chip.className = 'pm-ic'; chip.innerHTML = IC[d[0]];
      chip.style.setProperty('--c1', d[1]); chip.style.setProperty('--c2', d[2]);
      h.insertBefore(chip, h.firstChild);
    });
  }

  /* ===== 3. Live notification preview + character counters ===== */
  var PAIRS = [['admin-push-title','admin-push-body'], ['admin-upush-title','admin-upush-body']];
  function ensurePreview(tid, bid){
    var t = $(tid), b = $(bid); if(!t || !b) return;
    var fld = b.closest('.field'); if(!fld || fld.getAttribute('data-pmp')) return;
    fld.setAttribute('data-pmp','1');
    var cnt = document.createElement('div'); cnt.className = 'pm-count'; cnt.id = bid + '-cnt'; fld.insertAdjacentElement('afterend', cnt);
    var pv = document.createElement('div'); pv.className = 'pm-prev'; pv.id = bid + '-pv';
    pv.innerHTML = '<div class="tp">Live preview</div><div class="row"><div class="ico">S</div><div><div class="meta">StampBook · now</div><div class="ttl"></div><div class="bdy"></div></div></div>';
    cnt.insertAdjacentElement('afterend', pv);
    paint(tid, bid);
  }
  function paint(tid, bid){
    var t = $(tid), b = $(bid), pv = $(bid+'-pv'), cnt = $(bid+'-cnt'); if(!t||!b||!pv) return;
    pv.querySelector('.ttl').textContent = t.value || 'Your title appears here';
    pv.querySelector('.bdy').textContent = b.value || 'Your message appears here';
    if(cnt) cnt.textContent = 'Title ' + t.value.length + '/100 · Message ' + b.value.length + '/1000';
  }
  document.addEventListener('input', function(e){
    PAIRS.forEach(function(p){ if(e.target && (e.target.id === p[0] || e.target.id === p[1])) paint(p[0], p[1]); });
  });

  /* ===== 4. Recent Push Notifications: dropdown ===== */
  function accordion(){
    var hist = $('admin-push-history'); if(!hist || hist.getAttribute('data-pma')) return;
    hist.setAttribute('data-pma','1');
    var label = hist.previousElementSibling;
    var acc = document.createElement('div'); acc.className = 'pm-acc';
    acc.innerHTML = '<div class="pm-acc-h"><span class="pm-ic" style="--c1:#5b5551;--c2:#3e3a37">'+IC.list+'</span><b>Recent Push Notifications</b><span class="n" id="pm-acc-n">0</span><span class="chev"></span></div><div class="pm-acc-b"><div><div class="pm-list"></div></div></div>';
    hist.parentNode.insertBefore(acc, hist);
    acc.querySelector('.pm-list').appendChild(hist);
    if(label && /Recent Push/i.test(label.textContent)) label.remove();
    acc.querySelector('.pm-acc-h').onclick = function(){ acc.classList.toggle('open'); };
    new MutationObserver(decorateHistory).observe(hist, { childList:true });
    decorateHistory();
  }
  function decorateHistory(){
    var hist = $('admin-push-history'); if(!hist) return;
    var items = hist.querySelectorAll('.listitem'), n = $('pm-acc-n');
    if(n) n.textContent = items.length;
    items.forEach(function(it){
      if(it.getAttribute('data-pm')) return;
      var meta = it.lastElementChild; if(!meta) return;
      var m = /^(.*?)\s*·\s*(.*?)\s*·\s*(\d+)\/(\d+) delivered/.exec(meta.textContent.trim()); if(!m) return;
      it.setAttribute('data-pm','1');
      var ok = +m[3], tot = +m[4], st = tot === 0 ? 'none' : (ok >= tot ? 'ok' : 'part');
      it.setAttribute('data-st', st);
      meta.className = 'pm-meta';
      meta.removeAttribute('style');
      meta.innerHTML = '<span>' + m[1] + '</span><span class="pm-chip">' + m[2] + '</span><span class="pm-chip ' + (st==='none'?'':st) + '">' + ok + '/' + tot + ' delivered</span>';
    });
  }

  function tick(){
    try{
      iconHeads(); accordion();
      PAIRS.forEach(function(p){ ensurePreview(p[0], p[1]); paint(p[0], p[1]); });
    }catch(e){}
  }
  setInterval(function(){ var a = document.querySelector('.screen.active'); if(a && /^screen-admin/.test(a.id)) tick(); }, 800);
  document.addEventListener('DOMContentLoaded', tick);
})();
