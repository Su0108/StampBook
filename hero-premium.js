/* StampBook — premium Total Revenue hero: collection progress, privacy eye, count-up. */
(function(){
  var $ = function(i){ return document.getElementById(i); };
  var EYE_ON = '<svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  var EYE_OFF = '<svg viewBox="0 0 24 24"><path d="M3 3l18 18"/><path d="M10.6 6.1A9.8 9.8 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 3.9M6.5 6.8C3.8 8.6 2 12 2 12s3.6 7 10 7c1.6 0 3-.4 4.2-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
  var hero, fill, pctEl, last = '', busy = false;

  function num(t){ var n = parseFloat(String(t||'').replace(/[^0-9.\-]/g,'')); return isFinite(n) ? n : NaN; }
  function hidden(){ try{ return localStorage.getItem('sb_hide_rev') === '1'; }catch(e){ return false; } }

  function build(){
    hero = document.querySelector('#screen-home .hero') || document.querySelector('.hero');
    if(!hero || hero.getAttribute('data-hz')) return !!(hero && hero.getAttribute('data-hz'));
    var amt = $('home-total-billed'), split = hero.querySelector('.split');
    if(!amt || !split) return false;
    hero.setAttribute('data-hz','1');
    var lbl = amt.previousElementSibling;                       // the "Total Revenue" caption
    var top = document.createElement('div'); top.className = 'hz-top';
    var l = document.createElement('div'); l.className = 'hz-lbl'; l.innerHTML = '<i></i>' + (lbl ? lbl.textContent : 'Total Revenue');
    var eye = document.createElement('div'); eye.className = 'hz-eye'; eye.title = 'Show / hide amounts';
    top.appendChild(l); top.appendChild(eye);
    if(lbl) lbl.remove();
    hero.insertBefore(top, amt);
    var prog = document.createElement('div'); prog.className = 'hz-prog';
    prog.innerHTML = '<div class="hz-row"><span>Collected</span><b id="hz-pct">0%</b></div><div class="hz-bar"><div class="hz-fill" id="hz-fill"></div></div>';
    hero.insertBefore(prog, split);
    fill = $('hz-fill'); pctEl = $('hz-pct');
    function paint(){ var h = hidden(); hero.classList.toggle('hz-hide', h); eye.innerHTML = h ? EYE_OFF : EYE_ON; }
    eye.onclick = function(e){ e.stopPropagation(); try{ localStorage.setItem('sb_hide_rev', hidden() ? '0' : '1'); }catch(x){} paint(); };
    paint();
    return true;
  }

  function style(){                                   // small ₹ on the big number
    var amt = $('home-total-billed'); if(!amt || amt.querySelector('.cur') || amt.querySelector('.sk, [class*="skel"]')) return;
    var t = amt.textContent.trim();
    if(/^₹/.test(t) && !isNaN(num(t))){ amt.innerHTML = '<span class="cur">₹</span>' + t.replace(/^₹\s*/, ''); }
  }

  function update(){
    if(!build()) return;
    var a = num($('home-total-billed') && $('home-total-billed').textContent);
    var r = num($('home-received') && $('home-received').textContent);
    if(isNaN(a) || isNaN(r)) return;
    var key = a + '|' + r; if(key === last) { style(); return; } last = key;
    var p = a > 0 ? Math.max(0, Math.min(100, Math.round(r / a * 100))) : 0;
    if(pctEl) pctEl.textContent = p + '%';
    if(fill) requestAnimationFrame(function(){ fill.style.width = p + '%'; });
    style();
  }
  setInterval(function(){ try{ update(); }catch(e){} }, 600);
  document.addEventListener('DOMContentLoaded', function(){ try{ update(); }catch(e){} });
})();
