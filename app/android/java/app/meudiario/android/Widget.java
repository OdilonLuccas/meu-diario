package app.meudiario.android;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.widget.RemoteViews;

/** O widget "Como foi hoje?": um toque abre o diário já na folha de escrever. */
public class Widget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context c, AppWidgetManager gerente, int[] ids) {
        Intent abrir = new Intent(Intent.ACTION_VIEW, Uri.parse("meudiario://abrir/painel/diario"), c, Principal.class)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        PendingIntent toque = PendingIntent.getActivity(c, 2, abrir,
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        for (int id : ids) {
            RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
            v.setOnClickPendingIntent(R.id.widget, toque);
            gerente.updateAppWidget(id, v);
        }
    }
}
