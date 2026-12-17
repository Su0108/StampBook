// Run in ~/StampBook:  node patch-autosave.js   (needs autosave.js next to it)
const fs=require('fs');
let h=fs.readFileSync('app.html','utf8');
if(h.includes('src="autosave.js"')){console.log('already applied');process.exit(0);}
const m=h.match(/<script src="(?:helpmore|guest)\.js"><\/script>/g);
if(!m){console.log('NOT FOUND script anchor (apply patch-demo.js first)');process.exit(1);}
const last=m[m.length-1];
h=h.replace(last,last+'\n<script src="autosave.js"></script>');
h=h.replace(/app\.js\?v=(\d+)/,(x,n)=>'app.js?v='+(+n+1));
fs.writeFileSync('app.html',h);
console.log('done');
