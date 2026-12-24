package app.meudiario.android;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

import org.json.JSONObject;

import java.io.File;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

/**
 * O lembrete para escrever: um aviso por dia, no horário escolhido em Ajustes > Lembrete, só se o dia ainda não
 * tiver nada escrito. A escolha fica em diario/.estado/lembrete.json ({ hora, ligado }), gravada pelo diário.
 * Também roda quando o celular liga e quando o aplicativo é atualizado, para agendar de novo.
 */
public class Lembrete extends BroadcastReceiver {
    static final String ACAO = "app.meudiario.android.LEMBRETE";

    @Override
    public void onReceive(Context c, Intent i) {
        if (ACAO.equals(i.getAction())) {
            JSONObject e = escolha(c);
            Widget.atualizar(c); // o dia virou: o widget também
            if ((e == null || e.optBoolean("escrever", true)) && naoEscreveuHoje(c)) avisar(c);
            if (e == null || e.optBoolean("metas", true)) avisarMetas(c);
            if (e == null || e.optBoolean("estudos", true)) avisarEstudos(c);
            if (e == null || e.optBoolean("semana", true)) avisarSemana(c);
        }
        agendar(c);
    }

    private static JSONObject escolha(Context c) {
        try {
            File f = new File(c.getFilesDir(), "diario/.estado/lembrete.json");
            return new JSONObject(new String(Files.readAllBytes(f.toPath()), StandardCharsets.UTF_8));
        } catch (Exception e) {
            return null;
        }
    }

    private static PendingIntent alarme(Context c) {
        return PendingIntent.getBroadcast(c, 0, new Intent(c, Lembrete.class).setAction(ACAO),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    /** Agenda o próximo aviso (ou cancela, se o lembrete estiver desligado). */
    static void agendar(Context c) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        JSONObject e = escolha(c);
        String hora = e == null ? "" : e.optString("hora", "20:00");
        if (e == null || !e.optBoolean("ligado") || !hora.matches("([01]\\d|2[0-3]):[0-5]\\d")) {
            am.cancel(alarme(c));
            return;
        }
        Calendar quando = Calendar.getInstance();
        quando.set(Calendar.HOUR_OF_DAY, Integer.parseInt(hora.substring(0, 2)));
        quando.set(Calendar.MINUTE, Integer.parseInt(hora.substring(3)));
        quando.set(Calendar.SECOND, 0);
        quando.set(Calendar.MILLISECOND, 0);
        if (quando.getTimeInMillis() <= System.currentTimeMillis() + 1000) quando.add(Calendar.DAY_OF_MONTH, 1);
        // na hora certa; se o Android não deixar (permissão negada), ele pode atrasar um pouco para poupar bateria
        if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms())
            am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, quando.getTimeInMillis(), alarme(c));
        else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, quando.getTimeInMillis(), alarme(c));
    }

    /** Os textos do diário são arquivos posts/AAAA-MM-DD-....md */
    private static boolean naoEscreveuHoje(Context c) {
        String hoje = new SimpleDateFormat("yyyy-MM-dd", Locale.ROOT).format(new Date());
        String[] nomes = new File(c.getFilesDir(), "diario/posts").list();
        if (nomes != null) for (String n : nomes) if (n.startsWith(hoje) && n.endsWith(".md")) return false;
        return true;
    }

    /** As metas com "Me lembrar" (diario/.estado/lembrar-metas.json, gravado pelo diário): todo dia ou às segundas. */
    private static void avisarMetas(Context c) {
        try {
            File f = new File(c.getFilesDir(), "diario/.estado/lembrar-metas.json");
            org.json.JSONArray lista = new org.json.JSONArray(new String(Files.readAllBytes(f.toPath()), StandardCharsets.UTF_8));
            boolean segunda = Calendar.getInstance().get(Calendar.DAY_OF_WEEK) == Calendar.MONDAY;
            NotificationManager nm = c.getSystemService(NotificationManager.class);
            nm.createNotificationChannel(
                    new NotificationChannel("metas", "Lembretes das metas", NotificationManager.IMPORTANCE_DEFAULT));
            PendingIntent abrir = PendingIntent.getActivity(c, 3,
                    new Intent(Intent.ACTION_VIEW, android.net.Uri.parse("meudiario://abrir/blog/metas/"), c, Principal.class)
                            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP),
                    PendingIntent.FLAG_IMMUTABLE);
            for (int k = 0; k < lista.length() && k < 10; k++) {
                JSONObject m = lista.getJSONObject(k);
                if (!"dia".equals(m.optString("quando")) && !segunda) continue;
                nm.notify(10 + k, new Notification.Builder(c, "metas")
                        .setSmallIcon(R.drawable.aviso)
                        .setContentTitle("Meta: " + m.optString("titulo"))
                        .setContentText(m.optString("texto"))
                        .setContentIntent(abrir)
                        .setAutoCancel(true)
                        .build());
            }
        } catch (Exception e) {
            // sem metas para lembrar
        }
    }

    /** Os avisos de Estudos do dia (diario/.estado/lembrar-estudos.json, já calculados pelo diário para 60 dias). */
    private static void avisarEstudos(Context c) {
        try {
            File f = new File(c.getFilesDir(), "diario/.estado/lembrar-estudos.json");
            org.json.JSONArray lista = new org.json.JSONArray(new String(Files.readAllBytes(f.toPath()), StandardCharsets.UTF_8));
            String hoje = new SimpleDateFormat("yyyy-MM-dd", Locale.ROOT).format(new Date());
            NotificationManager nm = c.getSystemService(NotificationManager.class);
            nm.createNotificationChannel(
                    new NotificationChannel("estudos", "Revisões e provas", NotificationManager.IMPORTANCE_DEFAULT));
            PendingIntent abrir = PendingIntent.getActivity(c, 4,
                    new Intent(Intent.ACTION_VIEW, android.net.Uri.parse("meudiario://abrir/blog/estudos/"), c, Principal.class)
                            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP),
                    PendingIntent.FLAG_IMMUTABLE);
            int n = 0;
            for (int k = 0; k < lista.length() && n < 2; k++) {
                JSONObject a = lista.getJSONObject(k);
                if (!hoje.equals(a.optString("data"))) continue;
                nm.notify(30 + n++, new Notification.Builder(c, "estudos")
                        .setSmallIcon(R.drawable.aviso)
                        .setContentTitle(a.optString("titulo"))
                        .setContentText(a.optString("texto"))
                        .setStyle(new Notification.BigTextStyle().bigText(a.optString("texto")))
                        .setContentIntent(abrir)
                        .setAutoCancel(true)
                        .build());
            }
        } catch (Exception e) {
            // sem estudos para lembrar
        }
    }

    /** No domingo: o resumo da semana, já pronto em diario/.estado/resumo-semana.json ({ data, titulo, texto }). */
    private static void avisarSemana(Context c) {
        try {
            File f = new File(c.getFilesDir(), "diario/.estado/resumo-semana.json");
            JSONObject a = new JSONObject(new String(Files.readAllBytes(f.toPath()), StandardCharsets.UTF_8));
            String hoje = new SimpleDateFormat("yyyy-MM-dd", Locale.ROOT).format(new Date());
            if (!hoje.equals(a.optString("data"))) return;
            NotificationManager nm = c.getSystemService(NotificationManager.class);
            nm.createNotificationChannel(
                    new NotificationChannel("semana", "Resumo da semana", NotificationManager.IMPORTANCE_DEFAULT));
            PendingIntent abrir = PendingIntent.getActivity(c, 5,
                    new Intent(Intent.ACTION_VIEW, android.net.Uri.parse("meudiario://abrir/painel/semana"), c, Principal.class)
                            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP),
                    PendingIntent.FLAG_IMMUTABLE);
            nm.notify(40, new Notification.Builder(c, "semana")
                    .setSmallIcon(R.drawable.aviso)
                    .setContentTitle(a.optString("titulo"))
                    .setContentText(a.optString("texto"))
                    .setStyle(new Notification.BigTextStyle().bigText(a.optString("texto")))
                    .setContentIntent(abrir)
                    .setAutoCancel(true)
                    .build());
        } catch (Exception e) {
            // sem resumo para mostrar
        }
    }

    static void avisar(Context c) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        nm.createNotificationChannel(
                new NotificationChannel("lembrete", "Lembrete para escrever", NotificationManager.IMPORTANCE_DEFAULT));
        PendingIntent abrir = PendingIntent.getActivity(c, 1,
                new Intent(Intent.ACTION_VIEW, android.net.Uri.parse("meudiario://abrir/painel/diario"), c, Principal.class)
                        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP),
                PendingIntent.FLAG_IMMUTABLE);
        Notification n = new Notification.Builder(c, "lembrete")
                .setSmallIcon(R.drawable.aviso)
                .setContentTitle("Como foi hoje?")
                .setContentText("Uma frase já basta.")
                .setContentIntent(abrir)
                .setAutoCancel(true)
                .build();
        nm.notify(2, n);
    }
}
