package app.meudiario.android;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.widget.RemoteViews;
import java.io.File;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

/**
 * O widget "Como foi hoje?": mostra se hoje já tem texto e há quantos dias seguidos você escreve, com dois botões:
 * "Uma frase" (abre o diário já no campo da frase do dia) e "Página" (abre a folha de escrever). Atualiza quando o
 * aplicativo vai para o fundo e a cada poucas horas (para virar o dia).
 */
public class Widget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context c, AppWidgetManager gerente, int[] ids) {
        for (int id : ids) gerente.updateAppWidget(id, montar(c));
    }

    /** Atualiza todos os widgets na tela (chamado pelo aplicativo ao sair e pelo lembrete). */
    static void atualizar(Context c) {
        try {
            AppWidgetManager g = AppWidgetManager.getInstance(c);
            int[] ids = g.getAppWidgetIds(new ComponentName(c, Widget.class));
            if (ids.length > 0) for (int id : ids) g.updateAppWidget(id, montar(c));
        } catch (Exception e) {
            // sem widget na tela: nada a fazer
        }
    }

    private static PendingIntent abrir(Context c, int codigo, String caminho) {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("meudiario://abrir" + caminho), c, Principal.class)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(c, codigo, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private static RemoteViews montar(Context c) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
        int[] dias = contar(c); // { escreveu hoje (0/1), dias seguidos }
        String frase;
        if (dias[0] == 1)
            frase = dias[1] > 1 ? "Hoje já tem texto ✓ · " + dias[1] + " dias seguidos" : "Hoje já tem texto ✓";
        else if (dias[1] > 1) frase = dias[1] + " dias seguidos. Escreva hoje para continuar!";
        else frase = "Uma frase já basta.";
        v.setTextViewText(R.id.frase, frase);
        v.setOnClickPendingIntent(R.id.widget, abrir(c, 2, "/blog/frase"));
        v.setOnClickPendingIntent(R.id.botao_frase, abrir(c, 3, "/blog/frase"));
        v.setOnClickPendingIntent(R.id.botao_pagina, abrir(c, 4, "/painel/diario"));
        return v;
    }

    /** Os textos são arquivos posts/AAAA-MM-DD-....md: se hoje tem algum e quantos dias seguidos até hoje (ou ontem). */
    static int[] contar(Context c) {
        Set<String> dias = new HashSet<>();
        String[] nomes = new File(c.getFilesDir(), "diario/posts").list();
        if (nomes != null)
            for (String n : nomes) if (n.endsWith(".md") && n.length() >= 10) dias.add(n.substring(0, 10));
        SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd", Locale.ROOT);
        Calendar d = Calendar.getInstance();
        int hoje = dias.contains(f.format(d.getTime())) ? 1 : 0;
        if (hoje == 0) d.add(Calendar.DAY_OF_MONTH, -1);
        int seguidos = 0;
        while (seguidos < 3660 && dias.contains(f.format(d.getTime()))) {
            seguidos++;
            d.add(Calendar.DAY_OF_MONTH, -1);
        }
        return new int[] {hoje, seguidos};
    }
}
