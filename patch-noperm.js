// Run in ~/StampBook:  node patch-noperm.js
// Removes the storage permission request. Only Notifications + Alarm remain (plus Internet, which needs no prompt).
const fs=require('fs');
const M='android/app/src/main/AndroidManifest.xml';
let m=fs.readFileSync(M,'utf8');
if(!m.includes('xmlns:tools')) m=m.replace('<manifest xmlns:android="http://schemas.android.com/apk/res/android">','<manifest xmlns:android="http://schemas.android.com/apk/res/android" xmlns:tools="http://schemas.android.com/tools">');
const line='    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="28" />';
if(!m.includes(line)&&!m.includes('tools:node="remove"')){console.log('NOT FOUND manifest line');process.exit(1);}
const rep=['WRITE_EXTERNAL_STORAGE','READ_EXTERNAL_STORAGE','READ_MEDIA_IMAGES','READ_MEDIA_VIDEO','READ_MEDIA_AUDIO']
 .map(p=>'    <uses-permission android:name="android.permission.'+p+'" tools:node="remove" />').join('\n');
m=m.replace(line,rep);
fs.writeFileSync(M,m);
let s=fs.readFileSync('app.js','utf8');
const a="      try { await FS.requestPermissions(); } catch(e){}\n";
if(s.includes(a)) s=s.replace(a,'');
else if(!s.includes('uniqueDocName(FS, name)')){console.log('NOT FOUND app.js');process.exit(1);}
fs.writeFileSync('app.js',s);
let h=fs.readFileSync('app.html','utf8');
h=h.replace(/app\.js\?v=(\d+)/,(x,n)=>'app.js?v='+(+n+1));fs.writeFileSync('app.html',h);
console.log('done');
