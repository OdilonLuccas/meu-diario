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
        if (ACAO.equals(i.getAction()) && naoEscreveuHoje(c)) avisar(c);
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

    static void avisar(Context c) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        nm.createNotificationChannel(
                new NotificationChannel("lembrete", "Lembrete para escrever", NotificationManager.IMPORTANCE_DEFAULT));
        PendingIntent abrir = PendingIntent.getActivity(c, 1,
                new Intent(c, Principal.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP),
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
