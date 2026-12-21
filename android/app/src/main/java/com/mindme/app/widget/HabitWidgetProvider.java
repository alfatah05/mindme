package com.mindme.app.widget;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.widget.RemoteViews;

import com.mindme.app.R;

/** Shortcut 2×1: buka Habits + sheet New habit. */
public class HabitWidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int id : appWidgetIds) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_new_habit);
            views.setOnClickPendingIntent(
                    R.id.widget_root,
                    WidgetIntents.open(context, "/", WidgetIntents.ACTION_NEW_HABIT, 22));
            appWidgetManager.updateAppWidget(id, views);
        }
    }
}
