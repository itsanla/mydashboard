package com.harpanda.mydashboard;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.CookieManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

/** Pembungkus dash.harpanda.com: satu WebView yang juga menangani tautannya. */
public class MainActivity extends Activity {
    private static final String HOST = "dash.harpanda.com";
    private static final String HOME = "https://" + HOST + "/";

    private WebView web;
    // tautan yang diminta; dibuka lagi kalau sempat dibelokkan ke halaman masuk
    private String pending;
    private boolean needLogin;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        FrameLayout root = new FrameLayout(this);
        root.addView(web);
        root.setOnApplyWindowInsetsListener((view, insets) -> {
            Insets bars = insets.getInsets(
                    WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            return WindowInsets.CONSUMED;
        });
        setContentView(root);

        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        // tanpa ini window.confirm diam-diam bernilai false
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (!request.isForMainFrame() || isOurs(request.getUrl())) return false;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, request.getUrl()));
                } catch (ActivityNotFoundException ignored) {
                    // tidak ada aplikasi yang bisa membukanya
                }
                return true;
            }

            @Override
            public void doUpdateVisitedHistory(WebView view, String url, boolean isReload) {
                if ("/login".equals(Uri.parse(url).getPath())) {
                    needLogin = true;
                    return;
                }
                String target = needLogin ? pending : null;
                needLogin = false;
                pending = null;
                if (target != null) view.loadUrl(target);
            }
        });

        if (state == null || web.restoreState(state) == null) open(getIntent().getData());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        if (intent.getData() != null) open(intent.getData());
    }

    private void open(Uri link) {
        pending = isOurs(link) ? link.toString() : null;
        needLogin = false;
        web.loadUrl(pending != null ? pending : HOME);
    }

    private static boolean isOurs(Uri url) {
        return url != null && "https".equals(url.getScheme()) && HOST.equals(url.getHost());
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onSaveInstanceState(Bundle state) {
        super.onSaveInstanceState(state);
        web.saveState(state);
    }

    @Override
    protected void onPause() {
        CookieManager.getInstance().flush();
        super.onPause();
    }
}
