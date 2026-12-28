// patch-upi-native.js — lets the Android app itself launch installed UPI apps (GPay, PhonePe,
// Paytm...) for payments, the way a normal mobile browser does. Two native fixes:
//   1) AndroidManifest.xml: declare visibility for "upi://" intents. Without this, apps
//      targeting Android 11+ (we target 36) can't see installed UPI apps at all — the
//      system hides them, so tapping Pay silently does nothing inside the app.
//   2) MainActivity.java: Android's WebView adds a "; wv)" marker to its own user agent.
//      Razorpay (and most payment SDKs) read that marker to decide whether to show the UPI
//      payment option at all, and hide it when they see it — because many WebViews can't
//      launch external apps. Removing the marker makes our WebView look like a normal mobile
//      browser to Razorpay, so it shows UPI the same way a website does.
// This changes native Android files, so it only takes effect in the NEXT APK build (GitHub
// Actions), not through an instant web/OTA update. Run in ~/StampBook: node patch-upi-native.js
const fs=require('fs');
const MANIFEST='android/app/src/main/AndroidManifest.xml';
const MAIN='android/app/src/main/java/com/su0108/stampbook/MainActivity.java';
let m=fs.readFileSync(MANIFEST,'utf8'), j=fs.readFileSync(MAIN,'utf8');
let changed=false;

if(!m.includes('android:scheme="upi"')){
  const anchor='<manifest xmlns:android="http://schemas.android.com/apk/res/android" xmlns:tools="http://schemas.android.com/tools">';
  if(!m.includes(anchor)){ console.log('MISSING: manifest anchor'); process.exit(1); }
  const queries = `\n\n    <!-- Lets the app see installed UPI apps (GPay, PhonePe, Paytm...) for payments. -->\n    <queries>\n        <intent>\n            <action android:name="android.intent.action.VIEW" />\n            <category android:name="android.intent.category.BROWSABLE" />\n            <data android:scheme="upi" />\n        </intent>\n    </queries>`;
  m = m.replace(anchor, anchor+queries);
  fs.writeFileSync(MANIFEST, m);
  console.log('manifest: added <queries> for upi scheme');
  changed = true;
} else {
  console.log('manifest: already has upi queries');
}

if(!j.includes('fixWebViewUserAgentForUpi')){
  const oldCreate = `    public void onCreate(Bundle savedInstanceState) {
        dropStaleOtaBundle();
        registerPlugin(AppUpdater.class);
        super.onCreate(savedInstanceState);
    }`;
  if(!j.includes(oldCreate)){ console.log('MISSING: onCreate anchor in MainActivity.java'); process.exit(1); }
  const newCreate = `    public void onCreate(Bundle savedInstanceState) {
        dropStaleOtaBundle();
        registerPlugin(AppUpdater.class);
        super.onCreate(savedInstanceState);
        fixWebViewUserAgentForUpi();
    }

    /**
     * Payment SDKs (Razorpay included) look for the "; wv)" marker Android adds to a
     * WebView's own user agent, and hide app-launching payment options (like UPI) when
     * they see it, since many WebViews can't open external apps. Our WebView can (see the
     * <queries> entry in AndroidManifest.xml), so we drop the marker to match what a real
     * mobile browser sends, which is enough for Razorpay to show UPI the same way a
     * website does.
     */
    private void fixWebViewUserAgentForUpi() {
        try {
            android.webkit.WebView webView = (android.webkit.WebView) getBridge().getWebView();
            android.webkit.WebSettings settings = webView.getSettings();
            String ua = settings.getUserAgentString();
            if (ua != null && ua.contains("wv")) {
                settings.setUserAgentString(ua.replace("; wv)", ")").replace(" wv)", ")"));
            }
        } catch (Exception ignored) {
        }
    }`;
  j = j.replace(oldCreate, newCreate);
  fs.writeFileSync(MAIN, j);
  console.log('MainActivity.java: added fixWebViewUserAgentForUpi');
  changed = true;
} else {
  console.log('MainActivity.java: already patched');
}
console.log(changed ? 'done — needs a new APK build to take effect' : 'already applied');
