// autosave.js - Business Settings saves itself ~1.5s after you stop typing.
(function(){
  var scr = document.getElementById('screen-business');
  if(!scr) return;
  var timer = null, running = false, again = false;

  var chip = document.createElement('span');
  chip.id = 'biz-autosave';
  chip.style.cssText = 'margin-left:auto;font-size:12px;font-weight:700;color:#8a7f7d;opacity:0;transition:opacity .25s;white-space:nowrap';
  var back = scr.querySelector('.backrow');
  if(back){ back.style.alignItems = 'center'; back.appendChild(chip); }
  var hide = null;
  function say(t, color, keep){
    chip.textContent = t; chip.style.color = color || '#8a7f7d'; chip.style.opacity = '1';
    clearTimeout(hide);
    if(!keep) hide = setTimeout(function(){ chip.style.opacity = '0'; }, 1800);
  }
  function v(id){ var e = document.getElementById(id); return e ? e.value : ''; }

  async function doSave(){
    if(running){ again = true; return; }
    try{ if(!getAuth()) return; }catch(e){ return; }
    var upi = v('biz-upi').trim();
    if(upi && !isMerchantUpiId(upi)){ say('Fix the UPI ID to save', '#C0392B', true); return; }
    running = true; say('Saving…', '#8a7f7d', true);
    try{
      var gw = v('pg-gateway');
      var pgReady = !(gw === 'razorpay' && (!v('rp-keyid').trim() || !v('rp-secret').trim())) && !(gw === 'upi' && !upi);
      var ok = true;
      if(pgReady) ok = await savePaymentGatewaySettings(true);
      if(ok) ok = await saveBusiness(true);
      if(ok) say(pgReady ? 'Saved \u2713' : 'Saved \u2713 (add gateway keys to enable it)', '#1e8e5a');
      else say('Not saved', '#C0392B', true);
    }catch(e){ say('Not saved', '#C0392B', true); }
    running = false;
    if(again){ again = false; schedule(); }
  }
  function schedule(){ clearTimeout(timer); timer = setTimeout(function(){ timer = null; doSave(); }, 1500); }
  function flush(){ if(timer){ clearTimeout(timer); timer = null; doSave(); } }

  scr.addEventListener('input', schedule);
  scr.addEventListener('change', schedule);

  // save right away when leaving the screen
  var _goto = window.goto;
  window.goto = function(name){
    if(name !== 'business') flush();
    return _goto.apply(this, arguments);
  };
  document.addEventListener('visibilitychange', function(){ if(document.hidden) flush(); });
})();
