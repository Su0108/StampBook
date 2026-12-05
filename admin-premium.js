/* StampBook Admin — premium enhancements (visual + quick actions + filters). Non-destructive. */
(function(){
  var SVG = function(p){ return '<svg viewBox="0 0 24 24">'+p+'</svg>'; };
  var ICON = {
    gateway: SVG('<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20M6 15h4"/>'),
    ads: SVG('<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M15 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>'),
    broadcast: SVG('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10 21a2 2 0 0 0 4 0"/>'),
    tickets: SVG('<path d="M21 12a8 8 0 0 1-11.5 7.2L4 20l1-4.5A8 8 0 1 1 21 12z"/>'),
    users: SVG('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14.2a5 5 0 0 1 4.5 5.8"/>'),
    crashes: SVG('<path d="M12 3 2 20h20L12 3z"/><path d="M12 10v4M12 17.5v.01"/>'),
    churn: SVG('<path d="M3 7l6 6 4-4 8 8"/><path d="M15 17h6v-6"/>'),
    failures: SVG('<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>'),
    sessions: SVG('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    chat: SVG('<path d="M4 5h16v11H9l-5 4V5z"/>'),
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>'
  };
  var $ = function(id){ return document.getElementById(id); };

  function goTab(key, focusId){
    try{ if(typeof setAdminMainTab === 'function') setAdminMainTab(key); }catch(e){}
    var bar = $('admin-main-tabs');
    if(bar) setTimeout(function(){ bar.scrollIntoView({ behavior:'smooth', block:'start' }); }, 40);
    if(focusId) setTimeout(function(){ var el=$(focusId); if(el) el.focus({preventScroll:true}); }, 400);
  }

  /* ----- hero + quick actions ----- */
  function ensureTop(){
    var scr = $('screen-admin'); if(!scr || $('adm-hero')) return;
    var top = scr.querySelector('.topbar'); if(!top) return;
    var h = new Date().getHours();
    var greet = h<5 ? 'Late night' : h<12 ? 'Good morning' : h<17 ? 'Good afternoon' : 'Good evening';
    var name = 'Admin';
    try{ var a = window.getAuth && getAuth(); if(a && (a.name||a.email)) name = String(a.name || a.email).split(' ')[0].split('@')[0]; }catch(e){}
    var hero = document.createElement('div'); hero.id = 'adm-hero';
    hero.innerHTML = '<div class="hi"><span class="live"></span>Live · '+greet+'</div><div class="nm">'+name+'</div><div class="dt">'
      + new Date().toLocaleDateString(undefined,{weekday:'long', day:'numeric', month:'long', year:'numeric'}) + '</div>';
    var q = document.createElement('div'); q.id = 'adm-quick';
    var items = [
      ['Push','broadcast','#c0392b','#9c2c1f', function(){ goTab('broadcast','admin-push-title'); }],
      ['Email','broadcast','#2a5fa5','#1d4578', function(){ goTab('broadcast','admin-broadcast-subject'); }],
      ['Chats','chat','#0e8f5c','#0a6b45', function(){ var f=$('sbchat-fab'); if(f) f.click(); else goTab('tickets'); }],
      ['Tickets','tickets','#c1601b','#964812', function(){ goTab('tickets'); }],
      ['Users','users','#5b5551','#3e3a37', function(){ goTab('users','admin-search-input'); }],
      ['Gateway','gateway','#7c3aed','#5b21b6', function(){ goTab('gateway'); }]
    ];
    items.forEach(function(it, i){
      var d = document.createElement('div'); d.className = 'pmqa'; d.style.animationDelay = (i*0.05)+'s';
      d.style.setProperty('--c1', it[2]); d.style.setProperty('--c2', it[3]);
      d.innerHTML = '<i>'+ICON[it[1]]+'</i><span>'+it[0]+'</span>'; d.onclick = it[4]; q.appendChild(d);
    });
    top.insertAdjacentElement('afterend', hero);
    hero.insertAdjacentElement('afterend', q);
  }

  /* ----- tabs: icons + badges ----- */
  var tabObs;
  function decorateTabs(){
    var bar = $('admin-main-tabs'); if(!bar) return;
    if(tabObs) tabObs.disconnect();
    bar.querySelectorAll('.chip').forEach(function(ch){
      if(ch.getAttribute('data-pm')) return;
      var m = /setAdminMainTab\('(\w+)'\)/.exec(ch.getAttribute('onclick')||''); if(!m) return;
      var txt = ch.textContent.trim(), cm = /^(.*?)\s*\((\d+)\)$/.exec(txt);
      var label = cm ? cm[1] : txt, n = cm ? cm[2] : '';
      ch.innerHTML = (ICON[m[1]]||'') + '<span>'+label+'</span>' + (n && n!=='0' ? '<b class="bd">'+n+'</b>' : '');
      ch.setAttribute('data-pm','1');
    });
    var act = bar.querySelector('.chip.active');
    if(act && act.scrollIntoView) { try{ act.scrollIntoView({ inline:'center', block:'nearest' }); }catch(e){} }
    if(tabObs) tabObs.observe(bar, { childList:true });
  }
  function watchTabs(){
    var bar = $('admin-main-tabs'); if(!bar || bar.getAttribute('data-pmw')) return;
    bar.setAttribute('data-pmw','1');
    tabObs = new MutationObserver(function(){ decorateTabs(); });
    decorateTabs();
  }

  /* ----- collapsible analytics sections ----- */
  function foldSections(){
    var scr = $('screen-admin'); if(!scr) return;
    scr.querySelectorAll(':scope > .section-head').forEach(function(sh){
      if(sh.getAttribute('data-pmf')) return;
      var nxt = sh.nextElementSibling;
      if(!nxt || !nxt.classList.contains('px')) return;
      sh.setAttribute('data-pmf','1'); sh.classList.add('pm-fold');
      sh.onclick = function(){ var s = sh.classList.toggle('shut'); nxt.classList.toggle('pm-hidden', s); };
    });
  }

  /* ----- per-tab filter box (tabs that have a list but no search) ----- */
  var FILTER_TABS = { gateway:'Search gateways…', tickets:'Search tickets…', crashes:'Search crashes…', churn:'Search users…', failures:'Search failures…', sessions:'Search sessions…' };
  function addFilters(){
    Object.keys(FILTER_TABS).forEach(function(key){
      var tab = $('admin-tab-'+key); if(!tab || tab.querySelector('.pm-filter')) return;
      var w = document.createElement('div'); w.className = 'pm-filter';
      w.innerHTML = ICON.search + '<input type="search" placeholder="'+FILTER_TABS[key]+'" autocomplete="off">';
      var head = tab.querySelector('.section-head');
      if(head) head.insertAdjacentElement('afterend', w); else tab.insertBefore(w, tab.firstChild);
      var inp = w.querySelector('input');
      inp.addEventListener('input', function(){ applyFilter(tab, inp.value); });
    });
  }
  function rowsOf(tab){
    var rows = tab.querySelectorAll('.listitem, .admin-userrow, .admin-row');
    if(rows.length) return rows;
    var out = [];
    tab.querySelectorAll('.px > div > .card, .px > .card, .px > div').forEach(function(el){ if(!el.closest('.pm-filter') && el.children.length) out.push(el); });
    return out;
  }
  function applyFilter(tab, q){
    q = (q||'').trim().toLowerCase(); var shown = 0, rows = rowsOf(tab);
    rows.forEach(function(r){ var ok = !q || r.textContent.toLowerCase().indexOf(q) > -1; r.classList.toggle('pm-hidden', !ok); if(ok) shown++; });
    var none = tab.querySelector('.pm-none');
    if(q && rows.length && !shown){ if(!none){ none = document.createElement('div'); none.className='pm-none'; none.textContent='No matches'; tab.appendChild(none); } }
    else if(none) none.remove();
  }

  function tick(){
    try{ ensureTop(); watchTabs(); foldSections(); addFilters(); }catch(e){}
  }
  setInterval(tick, 1200);
  document.addEventListener('DOMContentLoaded', tick);
})();
