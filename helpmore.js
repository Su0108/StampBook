// helpmore.js - fills icons for the extra Help & Support rows.
(function(){
  var _help = window.renderHelp;
  if(typeof _help !== 'function') return;
  window.renderHelp = function(){
    var r = _help.apply(this, arguments);
    try{
      [['help-how','calendar',' How it works'],['help-who','user',' Who uses StampBook'],['help-disc','invoice',' Disclaimer'],
       ['help-gst','receipt',' GST Calculator (free tool)'],['help-qr','wallet',' UPI QR Code Generator (free tool)'],
       ['help-g1','invoice',' What a valid GST invoice must contain'],['help-g2','invoice',' How to create a professional invoice'],['help-g3','invoice',' Invoice payment terms explained']
      ].forEach(function(x){ var e = document.getElementById(x[0]); if(e) e.innerHTML = ic(x[1],17) + x[2]; });
      document.querySelectorAll('.help-chev').forEach(function(e){ e.innerHTML = ic('chevron',16); });
    }catch(e){}
    return r;
  };
  ['how','who','disclaimer'].forEach(function(n){ var e = document.getElementById(n + '-back'); if(e) e.innerHTML = ic('back',18); });
})();
