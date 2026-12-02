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
