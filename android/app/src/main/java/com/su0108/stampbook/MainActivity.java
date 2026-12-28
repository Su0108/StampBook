package com.su0108.stampbook;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

import java.io.File;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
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
    }

    /**
     * An over-the-air web bundle is only valid for the APK it was applied on.
     * After a new APK is installed (or if the files are gone) go back to the
     * web files that ship inside the APK.
     */
    private void dropStaleOtaBundle() {
        try {
            SharedPreferences capPrefs = getSharedPreferences("CapWebViewSettings", Context.MODE_PRIVATE);
            String path = capPrefs.getString("serverBasePath", null);
            if (path == null || path.isEmpty()) return;
            SharedPreferences otaPrefs = getSharedPreferences("sb_ota", Context.MODE_PRIVATE);
            boolean stale = otaPrefs.getInt("apk_build", -1) != AppUpdater.apkBuild(this)
                || !new File(path, "index.html").exists();
            if (stale) {
                capPrefs.edit().remove("serverBasePath").commit();
                otaPrefs.edit().clear().commit();
                AppUpdater.deleteRecursive(new File(getFilesDir(), "ota"));
            }
        } catch (Exception ignored) {
        }
    }
}
