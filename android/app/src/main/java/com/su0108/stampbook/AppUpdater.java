package com.su0108.stampbook;

import android.app.DownloadManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.database.Cursor;
import android.net.Uri;
import android.os.Environment;

import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import androidx.core.content.pm.PackageInfoCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/**
 * Downloads the new APK with Android's DownloadManager, so the phone shows a normal
 * download notification with a progress bar, then opens the installer when it finishes.
 */
@CapacitorPlugin(name = "AppUpdater")
public class AppUpdater extends Plugin {
    private long downloadId = -1;
    private BroadcastReceiver receiver;

    @Override
    public void load() {
        receiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                long id = intent.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1);
                if (id == -1 || id != downloadId) return;
                DownloadManager dm = (DownloadManager) context.getSystemService(Context.DOWNLOAD_SERVICE);
                Cursor c = dm.query(new DownloadManager.Query().setFilterById(id));
                try {
                    if (c != null && c.moveToFirst()) {
                        int status = c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
                        if (status == DownloadManager.STATUS_SUCCESSFUL) {
                            Uri uri = dm.getUriForDownloadedFile(id);
                            if (uri != null) {
                                Intent install = new Intent(Intent.ACTION_VIEW);
                                install.setDataAndType(uri, "application/vnd.android.package-archive");
                                install.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                                context.startActivity(install);
                            }
                        }
                    }
                } catch (Exception ignored) {
                } finally {
                    if (c != null) c.close();
                }
            }
        };
        ContextCompat.registerReceiver(
            getContext(),
            receiver,
            new IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE),
            ContextCompat.RECEIVER_EXPORTED
        );
    }

    @PluginMethod
    public void download(PluginCall call) {
        String url = call.getString("url");
        String name = call.getString("name", "StampBook-update.apk");
        if (url == null || url.isEmpty()) {
            call.reject("url required");
            return;
        }
        try {
            Context ctx = getContext();
            File old = new File(ctx.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), name);
            if (old.exists()) old.delete();

            DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url));
            req.setTitle("StampBook update");
            req.setDescription("Downloading new version");
            req.setMimeType("application/vnd.android.package-archive");
            req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            req.setDestinationInExternalFilesDir(ctx, Environment.DIRECTORY_DOWNLOADS, name);

            DownloadManager dm = (DownloadManager) ctx.getSystemService(Context.DOWNLOAD_SERVICE);
            downloadId = dm.enqueue(req);

            JSObject ret = new JSObject();
            ret.put("id", downloadId);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Download failed: " + e.getMessage());
        }
    }


    @PluginMethod
    public void openFile(PluginCall call) {
        String uriStr = call.getString("uri");
        String mime = call.getString("mime", "application/pdf");
        if (uriStr == null || uriStr.isEmpty()) { call.reject("uri required"); return; }
        try {
            Context ctx = getContext();
            String path = uriStr.startsWith("file://") ? Uri.parse(uriStr).getPath() : uriStr;
            File f = new File(path);
            if (!f.exists()) { call.reject("file not found"); return; }
            Uri content = FileProvider.getUriForFile(ctx, ctx.getPackageName() + ".fileprovider", f);
            Intent view = new Intent(Intent.ACTION_VIEW);
            view.setDataAndType(content, mime);
            view.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            ctx.startActivity(view);
            call.resolve();
        } catch (Exception e) {
            call.reject("Cannot open: " + e.getMessage());
        }
    }

    @PluginMethod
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

    // ---------- Over-the-air web bundle update (no APK install) ----------

    static void deleteRecursive(File f) {
        if (f == null || !f.exists()) return;
        File[] kids = f.listFiles();
        if (kids != null) {
            for (File k : kids) deleteRecursive(k);
        }
        f.delete();
    }

    static int apkBuild(Context ctx) {
        try {
            PackageInfo pi = ctx.getPackageManager().getPackageInfo(ctx.getPackageName(), 0);
            return (int) PackageInfoCompat.getLongVersionCode(pi);
        } catch (Exception e) {
            return -1;
        }
    }

    private static void unzip(File zip, File dest) throws IOException {
        dest.mkdirs();
        String destPath = dest.getCanonicalPath() + File.separator;
        ZipInputStream zis = new ZipInputStream(new BufferedInputStream(new FileInputStream(zip)));
        try {
            ZipEntry e;
            byte[] buf = new byte[8192];
            while ((e = zis.getNextEntry()) != null) {
                File out = new File(dest, e.getName());
                if (!out.getCanonicalPath().startsWith(destPath)) {
                    throw new IOException("Bad zip entry");
                }
                if (e.isDirectory()) {
                    out.mkdirs();
                    continue;
                }
                File parent = out.getParentFile();
                if (parent != null) parent.mkdirs();
                FileOutputStream fos = new FileOutputStream(out);
                try {
                    int n;
                    while ((n = zis.read(buf)) > 0) fos.write(buf, 0, n);
                } finally {
                    fos.close();
                }
            }
        } finally {
            zis.close();
        }
    }

    @PluginMethod
    public void downloadBundle(final PluginCall call) {
        final String url = call.getString("url");
        final String version = call.getString("version");
        if (url == null || url.isEmpty() || version == null || version.isEmpty()) {
            call.reject("url and version required");
            return;
        }
        new Thread(new Runnable() {
            @Override
            public void run() {
                HttpURLConnection conn = null;
                try {
                    File root = new File(getContext().getFilesDir(), "ota");
                    root.mkdirs();
                    File zip = new File(root, version + ".zip");
                    File dest = new File(root, version);
                    deleteRecursive(dest);
                    zip.delete();

                    conn = (HttpURLConnection) new URL(url).openConnection();
                    conn.setConnectTimeout(15000);
                    conn.setReadTimeout(30000);
                    conn.setInstanceFollowRedirects(true);
                    int code = conn.getResponseCode();
                    if (code != 200) throw new IOException("HTTP " + code);
                    long total = conn.getContentLengthLong();

                    InputStream in = new BufferedInputStream(conn.getInputStream());
                    FileOutputStream out = new FileOutputStream(zip);
                    try {
                        byte[] buf = new byte[16384];
                        long done = 0;
                        int lastPct = -2;
                        int n;
                        while ((n = in.read(buf)) > 0) {
                            out.write(buf, 0, n);
                            done += n;
                            int pct = total > 0 ? (int) (done * 100 / total) : -1;
                            if (pct != lastPct) {
                                lastPct = pct;
                                JSObject p = new JSObject();
                                p.put("percent", pct);
                                p.put("loaded", done);
                                p.put("total", total);
                                notifyListeners("progress", p);
                            }
                        }
                    } finally {
                        out.close();
                        in.close();
                    }

                    unzip(zip, dest);
                    zip.delete();
                    if (!new File(dest, "index.html").exists()) {
                        deleteRecursive(dest);
                        throw new IOException("Bundle has no index.html");
                    }
                    JSObject ret = new JSObject();
                    ret.put("version", version);
                    call.resolve(ret);
                } catch (Exception e) {
                    call.reject("Download failed: " + e.getMessage());
                } finally {
                    if (conn != null) conn.disconnect();
                }
            }
        }).start();
    }

    @PluginMethod
    public void applyBundle(PluginCall call) {
        String version = call.getString("version");
        if (version == null || version.isEmpty()) {
            call.reject("version required");
            return;
        }
        final File dir = new File(new File(getContext().getFilesDir(), "ota"), version);
        if (!new File(dir, "index.html").exists()) {
            call.reject("Bundle not downloaded");
            return;
        }
        SharedPreferences capPrefs = getContext().getSharedPreferences("CapWebViewSettings", Context.MODE_PRIVATE);
        capPrefs.edit().putString("serverBasePath", dir.getAbsolutePath()).commit();
        SharedPreferences otaPrefs = getContext().getSharedPreferences("sb_ota", Context.MODE_PRIVATE);
        otaPrefs.edit().putInt("apk_build", apkBuild(getContext())).putString("version", version).commit();
        call.resolve();
        getActivity().runOnUiThread(new Runnable() {
            @Override
            public void run() {
                getBridge().setServerBasePath(dir.getAbsolutePath());
                getBridge().reload();
            }
        });
    }

    @Override
    protected void handleOnDestroy() {
        try {
            if (receiver != null) getContext().unregisterReceiver(receiver);
        } catch (Exception ignored) {
        }
    }
}
