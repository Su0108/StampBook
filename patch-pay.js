// Run in ~/StampBook:  node patch-pay.js
// Payment notification now comes from the server (works with app closed).
// This stops the old in-app poller from also showing a duplicate local notification.
const fs=require('fs');
let s=fs.readFileSync('app.js','utf8');
const a="      if(!notifPrefs.paymentReceived) return;\n      if(!(await ensurePerm())) return;\n      await LN.schedule({ notifications: fresh.slice(0,3).map(function(p, idx){";
if(!s.includes(a)){console.log('NOT FOUND - already patched or code changed');process.exit(1);}
s=s.replace(a,"      return; // server push (payment-push) delivers this, even when the app is closed\n      if(!notifPrefs.paymentReceived) return;\n      if(!(await ensurePerm())) return;\n      await LN.schedule({ notifications: fresh.slice(0,3).map(function(p, idx){");
s=s.replace(/app\.js\?v=(\d+)/,'app.js?v=$1');
fs.writeFileSync('app.js',s);
let h=fs.readFileSync('app.html','utf8');
h=h.replace(/app\.js\?v=(\d+)/,(m,n)=>'app.js?v='+(+n+1));
fs.writeFileSync('app.html',h);
console.log('done');
