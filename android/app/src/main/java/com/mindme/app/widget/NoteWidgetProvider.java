package com.mindme.app.widget;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.widget.RemoteViews;

import com.mindme.app.R;

/** Shortcut 2×1: buka editor note kosong. */
public class NoteWidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int id : appWidgetIds) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_new_note);
            views.setOnClickPendingIntent(
                    R.id.widget_root,
                    WidgetIntents.open(context, "/notes", WidgetIntents.ACTION_NEW_NOTE, 21));
            appWidgetManager.updateAppWidget(id, views);
        }
    }
}
