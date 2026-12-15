package com.shishumandir.driverweb;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Bundle;
import android.provider.MediaStore;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ProgressBar;

import androidx.core.content.FileProvider;

import java.io.File;
import java.io.IOException;

/**
 * The Shishu Mandir driver app: opens the driver web app full screen.
 * Every update to the web app (Firebase Hosting) reaches this app at once; no new APK is needed.
 */
public class MainActivity extends Activity {

    private static final String HOME = "https://shishu-mandir-app.web.app/";
    private static final int PICK_PHOTO = 1;

    private WebView web;
    private ProgressBar bar;
    private ValueCallback<Uri[]> pending; // the web page waiting for a photo
    private Uri cameraUri;                // where the camera app saves its picture

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);

        FrameLayout root = new FrameLayout(this);
        web = new WebView(this);
        bar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        bar.setMax(100);
        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        root.addView(bar, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 8));
        setContentView(root);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);   // sign-in stays remembered
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setUserAgentString(s.getUserAgentString() + " ShishuMandirDriverApp/1.0");
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                String host = u.getHost() == null ? "" : u.getHost();
                boolean ours = ("https".equals(u.getScheme()) || "http".equals(u.getScheme()))
                        && (host.equals("shishu-mandir-app.web.app") || host.equals("shishu-mandir-app.firebaseapp.com"));
                if (ours) return false;
                // phone calls, WhatsApp, other sites: open in the right app
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, u));
                } catch (ActivityNotFoundException ignored) {
                }
                return true;
            }

            @Override
            public void onPageStarted(WebView view, String url, Bitmap favicon) {
                bar.setVisibility(View.VISIBLE);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                bar.setVisibility(View.GONE);
                CookieManager.getInstance().flush();
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError err) {
                if (req.isForMainFrame()) showOffline(view, err.getErrorCode() + " " + err.getDescription());
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int p) {
                bar.setProgress(p);
            }

            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (pending != null) pending.onReceiveValue(null);
                pending = callback;
                openPhotoPicker(params);
                return true;
            }
        });

        if (saved != null) web.restoreState(saved);
        else web.loadUrl(HOME);
    }

    /** Camera first (the meter photo), with the gallery as the other choice */
    private void openPhotoPicker(WebChromeClient.FileChooserParams params) {
        Intent camera = null;
        try {
            File dir = new File(getCacheDir(), "camera");
            if (!dir.exists()) dir.mkdirs();
            File photo = File.createTempFile("meter_", ".jpg", dir);
            cameraUri = FileProvider.getUriForFile(this, "com.shishumandir.driverweb.files", photo);
            camera = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            camera.putExtra(MediaStore.EXTRA_OUTPUT, cameraUri);
            camera.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            if (camera.resolveActivity(getPackageManager()) == null) camera = null;
        } catch (IOException e) {
            camera = null;
        }

        Intent gallery = new Intent(Intent.ACTION_GET_CONTENT);
        gallery.addCategory(Intent.CATEGORY_OPENABLE);
        gallery.setType("image/*");

        Intent chooser = Intent.createChooser(gallery, "Photo of the km meter");
        if (camera != null) chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{camera});
        try {
            startActivityForResult(chooser, PICK_PHOTO);
        } catch (ActivityNotFoundException e) {
            pending.onReceiveValue(null);
            pending = null;
        }
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != PICK_PHOTO || pending == null) return;
        Uri[] picked = null;
        if (result == RESULT_OK) {
            if (data != null && data.getData() != null) {
                picked = new Uri[]{data.getData()};          // from the gallery
            } else if (cameraUri != null) {
                picked = new Uri[]{cameraUri};               // from the camera
            }
        }
        pending.onReceiveValue(picked);
        pending = null;
    }

    private void showOffline(WebView view, String detail) {
        String html = "<html><head><meta name='viewport' content='width=device-width,initial-scale=1'></head>"
                + "<body style='font-family:sans-serif;text-align:center;padding:60px 24px;color:#0D642F'>"
                + "<h2>No internet connection</h2>"
                + "<p style='color:#555'>Please check mobile data or Wi-Fi and try again.</p>"
                + "<a href='" + HOME + "' style='display:inline-block;margin-top:16px;padding:12px 28px;"
                + "background:#168D45;color:#fff;border-radius:10px;text-decoration:none;font-weight:bold'>Try again</a>"
                + "<p style='margin-top:32px;color:#aaa;font-size:12px'>" + android.text.Html.escapeHtml(detail) + "</p>"
                + "</body></html>";
        view.loadDataWithBaseURL(HOME, html, "text/html", "utf-8", HOME);
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onPause() {
        super.onPause();
        CookieManager.getInstance().flush();
    }
}
