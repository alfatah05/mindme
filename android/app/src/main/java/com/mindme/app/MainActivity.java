package com.mindme.app;

import android.content.Intent;
import android.os.Bundle;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;
import com.mindme.app.widget.WidgetIntents;

/**
 * Bridge Capacitor + deep link widget (route hash + optional action event).
 */
public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        handleWidgetIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleWidgetIntent(intent);
    }

    private void handleWidgetIntent(Intent intent) {
        if (intent == null) return;
        final String route = intent.getStringExtra(WidgetIntents.EXTRA_ROUTE);
        final String action = intent.getStringExtra(WidgetIntents.EXTRA_ACTION);
        if ((route == null || route.isEmpty()) && (action == null || action.isEmpty())) return;

        final WebView web = getBridge() != null ? getBridge().getWebView() : null;
        if (web == null) return;

        final String hash = (route == null || route.isEmpty())
                ? null
                : (route.startsWith("#") ? route : "#" + route);

        // Cold start: tunggu WebView + React siap sebelum sheet/editor.
        long delay = action != null && !action.isEmpty() ? 700 : 450;
        web.postDelayed(
                () -> {
                    StringBuilder js = new StringBuilder("try{");
                    if (hash != null) {
                        js.append("window.location.hash=").append(jsonString(hash)).append(";");
                    }
                    if (action != null && !action.isEmpty()) {
                        js.append("window.dispatchEvent(new CustomEvent('mindme-widget',{detail:{action:")
                                .append(jsonString(action))
                                .append("}}));");
                    }
                    js.append("}catch(e){}");
                    web.evaluateJavascript(js.toString(), null);
                },
                delay);
    }

    private static String jsonString(String s) {
        return "\"" + s.replace("\\", "\\\\").replace("\"", "\\\"") + "\"";
    }
}
