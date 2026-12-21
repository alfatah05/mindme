package com.mindme.app.widget;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

import com.mindme.app.MainActivity;

/** Intent + PendingIntent ke MainActivity dengan route & action widget. */
public final class WidgetIntents {
    public static final String EXTRA_ROUTE = "mindme_route";
    public static final String EXTRA_ACTION = "mindme_action";

    public static final String ACTION_NEW_NOTE = "new_note";
    public static final String ACTION_NEW_HABIT = "new_habit";
    public static final String ACTION_NEW_REMINDER = "new_reminder";

    private WidgetIntents() {}

    public static PendingIntent open(Context context, String route, String action, int requestCode) {
        Intent intent = new Intent(context, MainActivity.class);
        intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        intent.putExtra(EXTRA_ROUTE, route);
        if (action != null) intent.putExtra(EXTRA_ACTION, action);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        return PendingIntent.getActivity(context, requestCode, intent, flags);
    }
}
