package com.mindme.app.widget;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

import com.mindme.app.R;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * Widget Today 3×1: tanggal, progress habits, 4 ikon nav ke tab app.
 */
public class MindMeWidgetProvider extends AppWidgetProvider {

    public static final String PREFS = "mindme_widget";
    public static final String KEY_DONE = "habits_done";
    public static final String KEY_TOTAL = "habits_total";

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int id : appWidgetIds) {
            updateAppWidget(context, appWidgetManager, id);
        }
    }

    static void updateAppWidget(Context context, AppWidgetManager appWidgetManager, int appWidgetId) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_mindme);

        String date = new SimpleDateFormat("EEE, d MMM", Locale.getDefault()).format(new Date());
        views.setTextViewText(R.id.widget_date, date);

        SharedPreferences sp = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        int done = sp.getInt(KEY_DONE, 0);
        int total = sp.getInt(KEY_TOTAL, 0);
        views.setTextViewText(R.id.widget_progress, done + "/" + total + " done");

        views.setOnClickPendingIntent(R.id.widget_root, WidgetIntents.open(context, "/", null, 10));
        views.setOnClickPendingIntent(R.id.widget_nav_habits, WidgetIntents.open(context, "/", null, 11));
        views.setOnClickPendingIntent(R.id.widget_nav_notes, WidgetIntents.open(context, "/notes", null, 12));
        views.setOnClickPendingIntent(R.id.widget_nav_mood, WidgetIntents.open(context, "/mood", null, 13));
        views.setOnClickPendingIntent(R.id.widget_nav_reminder, WidgetIntents.open(context, "/reminders", null, 14));

        appWidgetManager.updateAppWidget(appWidgetId, views);
    }

    public static void publishProgress(Context context, int done, int total) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .edit()
                .putInt(KEY_DONE, Math.max(0, done))
                .putInt(KEY_TOTAL, Math.max(0, total))
                .apply();
        AppWidgetManager mgr = AppWidgetManager.getInstance(context);
        int[] ids = mgr.getAppWidgetIds(
                new android.content.ComponentName(context, MindMeWidgetProvider.class));
        if (ids != null && ids.length > 0) {
            Intent upd = new Intent(context, MindMeWidgetProvider.class);
            upd.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
            upd.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
            context.sendBroadcast(upd);
        }
    }
}
