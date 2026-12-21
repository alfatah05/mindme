package com.mindme.app.widget;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.widget.RemoteViews;

import com.mindme.app.R;

/** Shortcut 2×1: buka Reminders + sheet New reminder. */
public class ReminderWidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int id : appWidgetIds) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_new_reminder);
            views.setOnClickPendingIntent(
                    R.id.widget_root,
                    WidgetIntents.open(context, "/reminders", WidgetIntents.ACTION_NEW_REMINDER, 23));
            appWidgetManager.updateAppWidget(id, views);
        }
    }
}
