package com.mindme.app;

import android.content.Intent;
import android.os.Bundle;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;
import com.mindme.app.widget.MindMeWidgetProvider;

/**
 * Bridge Capacitor + deep link dari widget (extra mindme_route → location.hash).
 */
public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        handleOpenRoute(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleOpenRoute(intent);
    }

    private void handleOpenRoute(Intent intent) {
        if (intent == null) return;
        final String route = intent.getStringExtra(MindMeWidgetProvider.EXTRA_ROUTE);
        if (route == null || route.isEmpty()) return;

        // Tunggu WebView siap (cold start butuh sedikit jeda).
        final WebView web = getBridge() != null ? getBridge().getWebView() : null;
        if (web == null) return;

        final String hash = route.startsWith("#") ? route : "#" + route;
        web.postDelayed(
                () -> web.evaluateJavascript(
                        "try{window.location.hash=" + jsonString(hash) + ";}catch(e){}",
                        null),
                450);
    }

    private static String jsonString(String s) {
        return "\"" + s.replace("\\", "\\\\").replace("\"", "\\\"") + "\"";
    }
}
