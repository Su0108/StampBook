(function(){
  var cap = window.Capacitor;
  if(cap && cap.isNativePlatform && cap.isNativePlatform()) return;
  if(/iPhone|iPad|iPod/i.test(navigator.userAgent)) return;
  var APK = 'https://github.com/Su0108/StampBook-APK/releases/latest/download/StampBook.apk';
  window.getThisApp = function(){
    try{ showToast('Downloading. Open the file and tap Install.'); }catch(e){}
    window.location.href = APK;
  };
  var tries = 0;
  (function show(){
    var row = document.getElementById('menu-getapp');
    if(!row){ if(++tries < 20) setTimeout(show, 500); return; }
    if(typeof ic === 'function'){
      var l = document.getElementById('menu-getapp-l');
      var c = document.getElementById('chev-getapp');
      if(l) l.innerHTML = ic('download', 18) + ' <span>Get this app</span>';
      if(c) c.innerHTML = ic('chevron', 16);
    }
    row.style.display = '';
  })();
})();
(function(){
  function hide(){
    var r=document.getElementById('row-getapp');
    var native=window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform();
    if(r&&native)r.style.display='none';
  }
  document.addEventListener('DOMContentLoaded',hide);
  setInterval(hide,2000);
})();
