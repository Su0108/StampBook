// Run in ~/StampBook:  node patch-battery.js
// Asks Android (one tap) to let StampBook run in background, so push notifications arrive instantly.
const fs=require('fs');
function edit(f,find,rep,tag){
  let s=fs.readFileSync(f,'utf8');
  if(s.includes(tag)){console.log('SKIP (already done): '+f);return;}
  if(!s.includes(find)){console.log('NOT FOUND in '+f+': '+find.slice(0,50));process.exit(1);}
  fs.writeFileSync(f,s.replace(find,()=>rep));console.log('ok '+f);
}
edit('android/app/src/main/AndroidManifest.xml',
 '<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />',
 '<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />\n    <uses-permission android:name="android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS" />',
 'REQUEST_IGNORE_BATTERY_OPTIMIZATIONS');
const J='android/app/src/main/java/com/su0108/stampbook/AppUpdater.java';
edit(J,'    // ---------- Over-the-air web bundle update (no APK install) ----------',
`    @PluginMethod
    public void batteryStatus(PluginCall call) {
        JSObject ret = new JSObject();
        try {
            android.os.PowerManager pm = (android.os.PowerManager) getContext().getSystemService(Context.POWER_SERVICE);
            ret.put("unrestricted", pm != null && pm.isIgnoringBatteryOptimizations(getContext().getPackageName()));
        } catch (Exception e) { ret.put("unrestricted", true); }
        call.resolve(ret);
    }

    @PluginMethod
    public void requestBatteryExemption(PluginCall call) {
        try {
            Intent i = new Intent(android.provider.Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
            i.setData(Uri.parse("package:" + getContext().getPackageName()));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            try {
                Intent i = new Intent(android.provider.Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(i);
                call.resolve();
            } catch (Exception e2) { call.reject("Cannot open: " + e2.getMessage()); }
        }
    }

    // ---------- Over-the-air web bundle update (no APK install) ----------`,
 'batteryStatus');
edit('app.js','    await PN.register();\n',
`    await PN.register();
    try{
      const AU = window.Capacitor.Plugins.AppUpdater;
      if(AU && AU.batteryStatus){
        const st = await AU.batteryStatus();
        let asked = 0; try{ asked = +localStorage.getItem('sb_batt_asked') || 0; }catch(e){}
        if(!st.unrestricted && Date.now() - asked > 3*86400000){
          try{ localStorage.setItem('sb_batt_asked', String(Date.now())); }catch(e){}
          if(confirm('Get notifications instantly, even when the app is closed?\\n\\nOn the next screen tap "Allow".')){
            await AU.requestBatteryExemption();
          }
        }
      }
    }catch(e){}
`,'sb_batt_asked');
let h=fs.readFileSync('app.html','utf8');
h=h.replace(/app\.js\?v=(\d+)/,(m,n)=>'app.js?v='+(+n+1));fs.writeFileSync('app.html',h);
console.log('done');
