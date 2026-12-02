(function(){
  var cap = window.Capacitor;
  if(!(cap && cap.isNativePlatform && cap.isNativePlatform())) return;
  var LN = cap.Plugins.LocalNotifications;
  if(!LN) return;
  var was = false;

  function isOpen(el){
    return el.classList.contains('active') ||
      (el.style.display && el.style.display !== 'none');
  }

  async function notify(){
    try{
      var p = await LN.checkPermissions();
      if(p.display !== 'granted') p = await LN.requestPermissions();
      if(p.display !== 'granted') return;
      await LN.schedule({ notifications: [{
        id: 900000 + (Date.now() % 100000),
        channelId: 'stampbook_sound',
        title: 'Confirm your UPI payment',
        body: 'Did you complete your payment? Tap to confirm.'
      }]});
    }catch(e){}
  }

  function watch(el){
    was = isOpen(el);
    new MutationObserver(function(){
      var now = isOpen(el);
      if(now && !was) notify();
      was = now;
    }).observe(el, { attributes:true, attributeFilter:['class','style'] });
  }

  var tries = 0;
  (function find(){
    var el = document.getElementById('upi-confirm-overlay');
    if(el){ watch(el); return; }
    if(++tries < 20) setTimeout(find, 500);
  })();
})();
