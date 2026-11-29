package io.github.joaquindiazm.orbit;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.WindowInsets;
import android.webkit.CookieManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import androidx.webkit.WebViewAssetLoader;

import java.net.URI;
import java.net.URISyntaxException;

public final class MainActivity extends Activity {
    private static final String LOCAL_HOST = "appassets.androidplatform.net";
    private static final String LAUNCHER_PAGE = "https://" + LOCAL_HOST + "/assets/index.html";
    private static final String DEMO_PAGE = "https://" + LOCAL_HOST + "/assets/orbit/index.html";
    private static final String APK_URL = "https://github.com/JoaquinDiazM/ORBIT/releases/latest/download/orbit-android.apk";
    private static final int BACKGROUND = Color.rgb(14, 30, 46);
    private static final int INK = Color.rgb(218, 239, 248);
    private static final int ACCENT = Color.rgb(135, 232, 255);
    private LinearLayout root;
    private WebView web;
    private boolean launcherVisible;
    private URI course;
    private TextView courseStatus;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(BACKGROUND);
        root.setOnApplyWindowInsetsListener((view, insets) -> {
            if (android.os.Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets padding = insets.getInsets(
                    WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(padding.left, padding.top, padding.right, padding.bottom);
            } else {
                view.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                    insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            }
            return insets;
        });
        setContentView(root);
        showLauncher();
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    private TextView label(String text, int size, int color) {
        TextView view = new TextView(this);
        view.setText(text);
        view.setTextSize(size);
        view.setTextColor(color);
        return view;
    }

    private Button button(String text) {
        Button button = new Button(this);
        button.setText(text);
        button.setAllCaps(false);
        button.setMinHeight(dp(48));
        button.setBackgroundTintList(ColorStateList.valueOf(ACCENT));
        button.setTextColor(BACKGROUND);
        return button;
    }

    private void showLauncher() {
        disposeWeb();
        root.removeAllViews();
        launcherVisible = true;
        course = null;
        courseStatus = null;
        String saved = getPreferences(MODE_PRIVATE).getString("server", "");
        showWeb(launcherUrl(saved, false));
    }

    private String launcherUrl(String address, boolean invalid) {
        Uri.Builder page = Uri.parse(LAUNCHER_PAGE).buildUpon().appendQueryParameter("server", address);
        if (invalid) page.appendQueryParameter("invalid", "1");
        return page.toString();
    }

    private void followLauncherLink(WebView view, WebResourceRequest request) {
        if (!request.isForMainFrame() || request.isRedirect()) return;
        Uri link = request.getUrl();
        if (APK_URL.equals(link.toString()) && request.hasGesture()) {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, link));
            } catch (ActivityNotFoundException error) {
                Toast.makeText(this, "Abre GitHub Releases desde un navegador para descargar el APK.", Toast.LENGTH_LONG).show();
            }
            return;
        }
        if (!permitted(link)) return;
        if (DEMO_PAGE.equals(link.toString())) {
            root.post(() -> { if (web == view) open(null); });
            return;
        }
        if (!"/assets/connect".equals(link.getEncodedPath())) return;
        String address = link.getQueryParameter("address");
        URI target = courseAddress(address == null ? "" : address);
        root.post(() -> {
            if (web != view) return;
            if (target == null) {
                view.loadUrl(launcherUrl(address == null || address.length() > 2048 ? "" : address, true));
                return;
            }
            getPreferences(MODE_PRIVATE).edit().putString("server", target.toASCIIString()).apply();
            open(target);
        });
    }

    static URI courseAddress(String text) {
        String address = text.trim();
        if (address.length() > 2048 || address.chars().anyMatch(Character::isISOControl)) return null;
        try {
            URI uri = new URI(address);
            if (!"https".equalsIgnoreCase(uri.getScheme()) || uri.getHost() == null || uri.getUserInfo() != null
                || uri.getPort() == 0 || uri.getPort() > 65535 || LOCAL_HOST.equalsIgnoreCase(uri.getHost())) return null;
            String path = uri.getRawPath();
            if (!(path.isEmpty() || "/".equals(path) || "/index.html".equals(path))) return null;
            String query = uri.getRawQuery();
            if (query != null && !query.matches("course=[a-fA-F0-9]{8}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{12}")) return null;
            return new URI("https", null, uri.getHost(), uri.getPort(), path.isEmpty() ? "/" : path, query, null);
        } catch (URISyntaxException exception) {
            return null;
        }
    }

    private boolean permitted(Uri target) {
        if (!"https".equalsIgnoreCase(target.getScheme()) || target.getUserInfo() != null) return false;
        if (course == null) return LOCAL_HOST.equalsIgnoreCase(target.getHost()) && target.getPort() == -1;
        int port = target.getPort() == -1 ? 443 : target.getPort();
        return course.getHost().equalsIgnoreCase(target.getHost()) && port == (course.getPort() == -1 ? 443 : course.getPort());
    }

    private void open(URI target) {
        disposeWeb();
        launcherVisible = false;
        course = target;
        root.removeAllViews();
        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        Button back = button("Inicio");
        back.setOnClickListener(view -> showLauncher());
        bar.addView(back);
        courseStatus = label("", 14, INK);
        courseStatus.setAccessibilityLiveRegion(android.view.View.ACCESSIBILITY_LIVE_REGION_POLITE);
        bar.addView(courseStatus);
        root.addView(bar);
        showWeb(target == null ? DEMO_PAGE : target.toASCIIString());
    }

    private void showWeb(String address) {
        boolean local = course == null;
        boolean launcher = launcherVisible;
        WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this)).build();
        web = new WebView(this);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSupportMultipleWindows(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (web != view) return true;
                if (launcher) {
                    followLauncherLink(view, request);
                    return true;
                }
                Uri target = request.getUrl();
                String path = target.getEncodedPath();
                return !permitted(target) || (local && (path == null || !path.startsWith("/assets/orbit/")));
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return local ? loader.shouldInterceptRequest(request.getUrl()) : null;
            }
            @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame() && web == view && courseStatus != null) {
                    courseStatus.setText("No se pudo abrir la página. Revisa el enlace o vuelve a Inicio.");
                }
            }
        });
        root.addView(web, new LinearLayout.LayoutParams(-1, 0, 1));
        web.loadUrl(address);
    }

    private void disposeWeb() {
        if (web == null) return;
        root.removeView(web);
        web.destroy();
        web = null;
        CookieManager.getInstance().flush();
    }

    @Override public void onBackPressed() {
        if (!launcherVisible && web != null && web.canGoBack()) web.goBack();
        else if (!launcherVisible) showLauncher();
        else super.onBackPressed();
    }

    @Override protected void onDestroy() {
        disposeWeb();
        super.onDestroy();
    }
}
