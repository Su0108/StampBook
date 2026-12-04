/* Invoice template gallery: mini previews + tap-to-pick. Works with the #biz-template select. */
(function(){
  var NAMES = ['Classic','Minimal','Bold','Modern','Luxe','Editorial','Aster','Ledger','Stamp','Spine',
               'Ocean','Sunset','Forest','Slate','Rose','Indigo','Press','Seal','Cobalt'];
  var P = window.TPL_PRESETS || {};
  var DEFAULT = '#c0392b';

  function baseOf(n){ return P[n] ? P[n].base : n; }
  function colorOf(n, userHex){
    var u = String(userHex||'').trim().toLowerCase();
    if(P[n] && (!u || u === DEFAULT)) return P[n].hex;
    return u || DEFAULT;
  }
  function ln(x,y,w,c,h){ return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+(h||1.6)+'" rx=".8" fill="'+(c||'#d9d3ce')+'"/>'; }

  function thumb(name, userHex){
    var b = baseOf(name), c = colorOf(name, userHex), s = '';
    var L = 8, R = 92, W = 100, H = 141, dark = '#1f1c1b', gold = '#d6aa53';
    var bg = b==='Ledger' ? '#f3f7f1' : '#fff';
    s += '<rect width="'+W+'" height="'+H+'" fill="'+bg+'"/>';
    var hY = 24; // header bottom
    if(b==='Classic'){ s+='<rect width="100" height="24" fill="'+c+'"/><circle cx="14" cy="12" r="5" fill="#fff"/>'+ln(24,9,28,'#fff',2.4)+ln(24,14,18,'#ffffffaa')+ln(70,9,22,'#fff',2.4)+ln(76,14,16,'#ffffffaa'); }
    else if(b==='Bold'){ hY=30; s+='<rect width="100" height="30" fill="'+c+'"/><circle cx="14" cy="15" r="5.5" fill="#fff"/>'+ln(24,11,26,'#fff',2.6)+ln(24,17,16,'#ffffffaa')+'<rect x="62" y="9" width="30" height="7" rx="1" fill="#fff"/>'; }
    else if(b==='Minimal'){ hY=24; s+='<circle cx="14" cy="12" r="5" fill="#fff" stroke="#ddd"/>'+ln(24,9,28,'#444',2.4)+ln(24,14,18)+ln(70,9,22,c,2.4)+'<rect x="'+L+'" y="21" width="84" height="1.4" fill="'+c+'"/>'; }
    else if(b==='Modern'||b==='Aster'){ var lc=b==='Aster'?'#cde4e0':'#e6ded8'; s+='<rect width="2.5" height="'+H+'" fill="'+c+'"/><circle cx="17" cy="12" r="5" fill="#fff" stroke="#ddd"/>'+ln(26,9,26,'#444',2.4)+ln(26,14,16)+ln(70,9,22,c,2.4)+'<rect x="12" y="21" width="80" height="1.2" fill="'+c+'"/><rect x="12" y="23" width="80" height=".6" fill="'+lc+'"/>'; L=12; }
    else if(b==='Luxe'){ hY=26; s+='<rect width="100" height="26" fill="'+dark+'"/><rect x="'+L+'" y="22" width="84" height="3" fill="'+gold+'"/><circle cx="14" cy="11" r="5" fill="#fff"/>'+ln(24,8,28,'#eac673',2.4)+ln(24,13,18,'#f6e0aa')+ln(70,8,22,'#eac673',2.4); }
    else if(b==='Editorial'){ s+='<rect x="'+L+'" y="6" width="24" height="1.6" fill="#221d1b"/><rect x="'+(L+26)+'" y="6" width="58" height="2.4" fill="'+c+'"/><circle cx="14" cy="16" r="4.5" fill="#fff" stroke="#ddd"/>'+ln(23,13,28,'#222',2.4)+ln(23,18,18)+ln(70,13,22,c,2.4); }
    else if(b==='Ledger'){ s+='<rect x="5" y="0" width=".8" height="'+H+'" fill="'+c+'"/><circle cx="16" cy="12" r="5" fill="#fff"/>'+ln(26,9,28,'#222',2.8)+ln(26,14,18)+ln(70,9,22,c,2.8)+'<rect x="10" y="20" width="82" height="1.4" fill="#221d1b"/><rect x="10" y="22.5" width="82" height=".6" fill="#221d1b"/>'; L=10; }
    else if(b==='Stamp'){ s+='<rect x="3" y="3" width="94" height="135" fill="none" stroke="'+c+'" stroke-width="1.4"/><rect x="5" y="5" width="90" height="131" fill="none" stroke="'+c+'" stroke-width=".4"/><circle cx="16" cy="14" r="5" fill="#fff" stroke="#ddd"/>'+ln(26,11,26,'#333',2.4)+ln(26,16,16)+ln(70,11,22,c,2.4); L=10; R=90; }
    else if(b==='Spine'){ s+='<rect width="14" height="'+H+'" fill="'+c+'"/><rect x="5" y="95" width="3" height="30" rx="1" fill="#ffffffcc"/><circle cx="26" cy="12" r="5" fill="#fff" stroke="#ddd"/>'+ln(35,9,26,'#444',2.4)+ln(35,14,16)+ln(72,9,20,c,2.4); L=20; }
    // client block
    var y = hY + 8;
    s += ln(L,y,22,'#aaa')+ln(L,y+5,32,'#555',2)+ln(L,y+10,26);
    s += ln(64,y,22,'#aaa')+ln(64,y+5,28,'#555',2);
    // table
    var ty = y + 20, fillHead = ['Classic','Bold','Ledger'].indexOf(b)>-1 ? c : (b==='Luxe' ? dark : null);
    if(fillHead) s += '<rect x="'+L+'" y="'+ty+'" width="'+(R-L)+'" height="6" fill="'+fillHead+'"/>' + ln(L+2,ty+2.2,14,'#fff')+ln(R-18,ty+2.2,14,'#fff');
    else s += ln(L,ty+5.5,R-L,c,1) + ln(L,ty+1.5,14,'#666')+ln(R-16,ty+1.5,14,'#666');
    for(var i=0;i<4;i++){ var ry=ty+10+i*8; s+=ln(L+2,ry,34+((i*13)%20))+ln(R-14,ry,12)+'<rect x="'+L+'" y="'+(ry+4.5)+'" width="'+(R-L)+'" height=".5" fill="#e6ded8"/>'; }
    // totals
    var tY = ty+46;
    if(b==='Bold'||b==='Luxe'){ s+='<rect x="52" y="'+tY+'" width="40" height="10" rx="1.5" fill="'+(b==='Luxe'?gold:c)+'"/>'+ln(56,tY+4,16,b==='Luxe'?dark:'#fff',2)+ln(78,tY+4,10,b==='Luxe'?dark:'#fff',2); }
    else { s+=ln(56,tY,16,'#999')+ln(78,tY,12,'#999')+'<rect x="52" y="'+(tY+5)+'" width="40" height=".8" fill="'+c+'"/>'+ln(56,tY+8,16,'#333',2.2)+ln(76,tY+8,14,c,2.2); }
    // footer
    s += ln(L,128,40,'#ccc',1.2);
    var frame = (b==='Stamp') ? '' : '<rect width="100" height="141" fill="none" stroke="#e2dcd7" stroke-width=".8"/>';
    return '<svg viewBox="0 0 100 141" xmlns="http://www.w3.org/2000/svg" width="100%" style="display:block">'+s+frame+'</svg>';
  }
  window.SBTplThumb = thumb;
  window.SBTplNames = NAMES;

  /* ---------- in-app gallery ---------- */
  var last = '';
  function build(){
    var sel = document.getElementById('biz-template');
    if(!sel) return;
    var host = document.getElementById('tpl-gallery');
    if(!host){
      host = document.createElement('div');
      host.id = 'tpl-gallery';
      host.style.cssText = 'margin:-4px 0 18px;';
      var fld = sel.closest('.field');
      (fld && fld.parentNode) ? fld.parentNode.insertBefore(host, fld.nextSibling) : sel.parentNode.appendChild(host);
    }
    var color = (document.getElementById('biz-theme-color')||{}).value || DEFAULT;
    var key = sel.value+'|'+color;
    if(key === last && host.firstChild) return;
    last = key;
    var cur = sel.value;
    var html = '<div style="display:flex;gap:14px;align-items:flex-start;margin-bottom:12px;">'
      + '<div style="width:46%;max-width:190px;border-radius:8px;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,.18);flex:none;">'+thumb(cur,color)+'</div>'
      + '<div style="font-size:12px;line-height:1.5;"><div style="font-weight:800;font-size:14px;">'+cur+'</div>'
      + '<div class="muted">Preview of how your invoice PDF will look. Tap any style below to pick it, then press Save.</div></div></div>'
      + '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;">';
    NAMES.forEach(function(n){
      var on = n===cur;
      html += '<div data-tpl="'+n+'" style="cursor:pointer;text-align:center;">'
        + '<div style="border-radius:6px;overflow:hidden;border:2px solid '+(on?'var(--red,#c0392b)':'transparent')+';box-shadow:0 1px 5px rgba(0,0,0,.16);">'+thumb(n,color)+'</div>'
        + '<div style="font-size:11px;margin-top:4px;font-weight:'+(on?'800':'600')+';">'+n+'</div></div>';
    });
    html += '</div>';
    host.innerHTML = html;
    host.querySelectorAll('[data-tpl]').forEach(function(el){
      el.onclick = function(){ sel.value = el.getAttribute('data-tpl'); last=''; build(); };
    });
  }
  setInterval(function(){ try{ build(); }catch(e){} }, 700);
})();
