package app.meudiario.android;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.ServiceInfo;
import android.net.ConnectivityManager;
import android.net.LinkProperties;
import android.net.Network;
import android.os.Build;
import android.os.IBinder;
import android.util.Log;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.net.Inet6Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.Map;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/**
 * Liga o programa do diário (o mesmo do computador, em Node) dentro do celular e o mantém ligado enquanto o
 * aplicativo está aberto. O Android só deixa executar programas que vêm na pasta de bibliotecas do aplicativo,
 * por isso o Node e o rclone vêm com nomes de biblioteca (libmdnode.so, libmdrclone.so).
 *
 * As anotações ficam em files/diario, junto com o programa, como no Windows. Numa versão nova do aplicativo, só
 * as pastas do programa são trocadas: _data, posts, capas, fotos, .estado, pessoas e lixeira não são tocadas.
 */
public class Servico extends Service {
    static final int PORTA = 18090;
    static final String TAG = "MeuDiario";

    /** O que a tela mostra enquanto espera: preparando, ligando, pronto ou erro. */
    static volatile String estado = "parado";
    static volatile String detalhe = "";
    /** Desde quando o aplicativo está fora da tela (0 = na tela). Depois de PAUSA fora, o diário desliga. */
    static volatile long foraDesde = 0;
    private static final long PAUSA = 30 * 60_000L;

    private static final String[] PASTAS_DO_PROGRAMA = {
        "painel", "js", "css", "config", "_includes", "paginas", "app", "docs", "node_modules", "tls"
    };

    /** As pastas e arquivos que nunca são trocados por um pacote leve (as anotações e o estado). */
    private static final java.util.Set<String> DA_PESSOA = new java.util.HashSet<>(
            java.util.Arrays.asList("_data", "posts", "capas", "fotos", "pessoas", ".estado", "inicio"));
    /** O pacote leve que a página pediu para usar (atualizarPrograma): files/trocar-programa.txt tem o nome. */
    static final String PEDIDO_LEVE = "trocar-programa.txt";

    private volatile Process node;
    private ConnectivityManager.NetworkCallback rede;
    private volatile boolean parando = false;
    private Thread vigia;

    @Override
    public void onCreate() {
        super.onCreate();
        aviso();
        acompanharRede();
        estado = "ligando";
        detalhe = "";
        vigia = new Thread(this::vigiar, "diario");
        vigia.start();
        // poupa a bateria: muito tempo fora da tela, o diário desliga (e religa quando o aplicativo volta)
        new Thread(() -> {
            while (!parando) {
                try {
                    Thread.sleep(60_000);
                } catch (InterruptedException e) {
                    return;
                }
                long f = foraDesde;
                if (f > 0 && System.currentTimeMillis() - f > PAUSA) {
                    stopSelf();
                    return;
                }
            }
        }, "pausa").start();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        return START_NOT_STICKY;
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    /** Fechou o aplicativo pela lista de recentes: desliga o diário. */
    @Override
    public void onTaskRemoved(Intent rootIntent) {
        stopSelf();
    }

    @Override
    public void onDestroy() {
        parando = true;
        Process p = node;
        if (p != null) {
            p.destroy(); // SIGTERM: o diário fecha o que estava fazendo
            try {
                if (!p.waitFor(3, java.util.concurrent.TimeUnit.SECONDS)) p.destroyForcibly();
            } catch (InterruptedException ignored) {
                p.destroyForcibly();
            }
        }
        if (vigia != null) vigia.interrupt();
        if (rede != null) getSystemService(ConnectivityManager.class).unregisterNetworkCallback(rede);
        estado = "parado";
        super.onDestroy();
    }

    /* ---------- o aviso fixo (o Android exige, para o diário continuar ligado) ---------- */
    private void aviso() {
        NotificationManager nm = getSystemService(NotificationManager.class);
        nm.createNotificationChannel(
                new NotificationChannel("diario", "Diário aberto", NotificationManager.IMPORTANCE_MIN));
        PendingIntent abrir = PendingIntent.getActivity(
                this, 0, new Intent(this, Principal.class), PendingIntent.FLAG_IMMUTABLE);
        Notification n = new Notification.Builder(this, "diario")
                .setSmallIcon(R.drawable.aviso)
                .setContentTitle("Meu Diário está aberto")
                .setContentText("Guardando e sincronizando o seu diário.")
                .setContentIntent(abrir)
                .setOngoing(true)
                .build();
        if (Build.VERSION.SDK_INT >= 34)
            startForeground(1, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        else
            startForeground(1, n);
    }

    /* ---------- o DNS da rede, para o rclone (ele não pergunta ao Android) ---------- */
    private void acompanharRede() {
        ConnectivityManager cm = getSystemService(ConnectivityManager.class);
        escreverDns(cm.getLinkProperties(cm.getActiveNetwork()));
        rede = new ConnectivityManager.NetworkCallback() {
            @Override
            public void onLinkPropertiesChanged(Network n, LinkProperties lp) {
                escreverDns(lp);
            }

            /** Para o modo automático das atualizações: só baixa sozinho numa rede sem limite de dados (Wi-Fi). */
            @Override
            public void onCapabilitiesChanged(Network n, android.net.NetworkCapabilities c) {
                boolean livre = c.hasCapability(android.net.NetworkCapabilities.NET_CAPABILITY_NOT_METERED);
                try (OutputStream o = new FileOutputStream(new File(getFilesDir(), "rede.txt"))) {
                    o.write((livre ? "sem-limite" : "com-limite").getBytes(StandardCharsets.UTF_8));
                } catch (IOException e) {
                    Log.w(TAG, "rede", e);
                }
            }
        };
        cm.registerDefaultNetworkCallback(rede);
    }

    private void escreverDns(LinkProperties lp) {
        StringBuilder s = new StringBuilder();
        if (lp != null)
            for (InetAddress a : lp.getDnsServers())
                if (!(a instanceof Inet6Address && a.isLinkLocalAddress()))
                    s.append("nameserver ").append(a.getHostAddress()).append('\n');
        // reserva, se a rede não disser qual usar
        s.append("nameserver 1.1.1.1\nnameserver 8.8.8.8\noptions timeout:3 attempts:2\n");
        File f = new File(getFilesDir(), "dns.txt");
        try (OutputStream o = new FileOutputStream(f)) {
            o.write(s.toString().getBytes(StandardCharsets.UTF_8));
        } catch (IOException e) {
            Log.w(TAG, "dns", e);
        }
    }

    /* ---------- liga o Node e religa se ele cair ---------- */
    private void vigiar() {
        File casa = new File(getFilesDir(), "diario");
        try {
            preparar(casa);
        } catch (Exception e) {
            Log.e(TAG, "preparar", e);
            estado = "erro";
            detalhe = "Não consegui preparar o diário: " + e.getMessage();
            return;
        }
        // um pacote leve pedido: troca o programa (o anterior fica guardado até o novo abrir)
        boolean testando = false;
        try {
            testando = trocarPrograma(casa);
        } catch (Exception e) {
            Log.e(TAG, "pacote leve", e);
            voltarPrograma(casa);
        }
        int quedas = 0;
        while (!parando) {
            long inicio = System.currentTimeMillis();
            try {
                ligar(casa);
                esperarPorta();
                if (testando) { // o programa novo abriu: o anterior não precisa mais ficar guardado
                    testando = false;
                    apagar(new File(casa, ".estado/programa-anterior"));
                }
                estado = "pronto";
                int saida = node.waitFor();
                if (parando) return;
                Log.w(TAG, "o diário parou: " + saida);
            } catch (InterruptedException e) {
                return;
            } catch (Exception e) {
                Log.e(TAG, "ligar", e);
                detalhe = e.getMessage();
            }
            if (node != null) node.destroyForcibly();
            if (testando) { // o programa novo não abriu: volta para o anterior e tenta de novo
                testando = false;
                voltarPrograma(casa);
                quedas = 0;
                continue;
            }
            if (System.currentTimeMillis() - inicio > 60_000) quedas = 0;
            if (++quedas > 3) {
                estado = "erro";
                if (detalhe.isEmpty()) detalhe = "O diário parou várias vezes seguidas.";
                return;
            }
            estado = "ligando";
            try {
                Thread.sleep(1000L * quedas);
            } catch (InterruptedException e) {
                return;
            }
        }
    }

    private void ligar(File casa) throws IOException {
        String libs = getApplicationInfo().nativeLibraryDir;
        File estadoDir = new File(casa, ".estado");
        estadoDir.mkdirs();
        File tmp = new File(getCacheDir(), "tmp");
        tmp.mkdirs();
        File log = new File(estadoDir, "aplicativo.log");
        if (log.length() > 1_000_000) log.delete();

        ProcessBuilder pb = new ProcessBuilder(libs + "/libmdnode.so", "painel/servidor.js");
        pb.directory(casa);
        pb.redirectErrorStream(true);
        pb.redirectOutput(ProcessBuilder.Redirect.appendTo(log));
        Map<String, String> env = pb.environment();
        env.put("LD_LIBRARY_PATH", libs);
        env.put("HOME", getFilesDir().getAbsolutePath());
        env.put("TMPDIR", tmp.getAbsolutePath());
        env.put("BLOG_PORTA", String.valueOf(PORTA));
        env.put("MEUDIARIO_RCLONE", libs + "/libmdrclone.so");
        env.put("MEUDIARIO_BASE", base());
        env.put("SSL_CERT_FILE", new File(casa, "tls/cert.pem").getAbsolutePath());
        env.put("OPENSSL_CONF", new File(casa, "tls/openssl.cnf").getAbsolutePath());
        env.put("NODE_OPTIONS", "--max-old-space-size=384");
        env.put("TZ", java.util.TimeZone.getDefault().getID());
        String marca = Build.MANUFACTURER == null ? "" : Build.MANUFACTURER;
        if (!marca.isEmpty()) marca = Character.toUpperCase(marca.charAt(0)) + marca.substring(1) + " ";
        env.put("MEUDIARIO_APARELHO", "Celular (" + marca + Build.MODEL + ")");
        detalhe = "";
        node = pb.start();
    }

    /** Espera o diário responder (até 90 segundos: a primeira montagem das páginas demora mais). */
    private void esperarPorta() throws IOException, InterruptedException {
        long limite = System.currentTimeMillis() + 90_000;
        while (System.currentTimeMillis() < limite) {
            if (!node.isAlive()) throw new IOException("O diário fechou ao ligar.");
            try (Socket s = new Socket()) {
                s.connect(new InetSocketAddress("127.0.0.1", PORTA), 500);
                return;
            } catch (IOException ainda) {
                Thread.sleep(300);
            }
        }
        throw new IOException("O diário demorou demais para ligar.");
    }

    /* ---------- o programa vem dentro do aplicativo (assets/programa.zip) ---------- */
    private void preparar(File casa) throws Exception {
        PackageInfo pi = getPackageManager().getPackageInfo(getPackageName(), 0);
        String esta = pi.getLongVersionCode() + "-" + pi.lastUpdateTime;
        File marca = new File(casa, ".estado/aplicativo.txt");
        if (marca.exists() && esta.equals(new String(Files.readAllBytes(marca.toPath()), StandardCharsets.UTF_8)))
            return;
        estado = "preparando";
        casa.mkdirs();
        for (String p : PASTAS_DO_PROGRAMA) apagar(new File(casa, p));
        boolean primeiraVez = !new File(casa, "_data/site.json").exists();
        String raiz = casa.getCanonicalPath() + File.separator;
        byte[] buf = new byte[64 * 1024];
        try (ZipInputStream z = new ZipInputStream(getAssets().open("programa.zip"))) {
            for (ZipEntry e; (e = z.getNextEntry()) != null; ) {
                String nome = e.getName();
                if (nome.startsWith("inicio/")) { // o diário vazio, só na primeira vez
                    if (!primeiraVez) continue;
                    nome = "_data/" + nome.substring("inicio/".length());
                }
                File f = new File(casa, nome);
                if (!f.getCanonicalPath().startsWith(raiz)) throw new IOException("Arquivo fora do lugar: " + nome);
                if (e.isDirectory()) {
                    f.mkdirs();
                    continue;
                }
                f.getParentFile().mkdirs();
                try (OutputStream o = new FileOutputStream(f)) {
                    for (int n; (n = z.read(buf)) > 0; ) o.write(buf, 0, n);
                }
            }
        }
        for (String d : new String[] {"_data", "posts", "capas", "fotos", ".estado"}) new File(casa, d).mkdirs();
        try (OutputStream o = new FileOutputStream(marca)) {
            o.write(esta.getBytes(StandardCharsets.UTF_8));
        }
    }

    /** A impressão digital da base deste aplicativo (assets/base.txt): diz quais pacotes leves servem para ele. */
    private String base() {
        try (java.io.InputStream i = getAssets().open("base.txt")) {
            byte[] b = new byte[64];
            int n = i.read(b);
            String s = n > 0 ? new String(b, 0, n, StandardCharsets.UTF_8).trim() : "";
            return s.matches("[0-9a-f]{16}") ? s : "";
        } catch (IOException e) {
            return "";
        }
    }

    /* ---------- o pacote leve: só o programa, baixado e conferido pelo diário ---------- */
    /** Troca o programa pelo do pacote leve pedido. Devolve true se trocou (falta ver se o novo abre). */
    private boolean trocarPrograma(File casa) throws Exception {
        File pedido = new File(getFilesDir(), PEDIDO_LEVE);
        if (!pedido.exists()) return false;
        String nome = new String(Files.readAllBytes(pedido.toPath()), StandardCharsets.UTF_8).trim();
        pedido.delete();
        if (!nome.matches("\\d{1,4}\\.\\d{1,4}\\.\\d{1,4}\\.programa\\.zip")) return false;
        File zip = new File(casa, ".estado/versoes/" + nome);
        if (!zip.isFile()) return false;
        estado = "preparando";
        File novo = new File(casa, ".estado/programa-novo"), anterior = new File(casa, ".estado/programa-anterior");
        apagar(novo);
        apagar(anterior);
        novo.mkdirs();
        String raiz = novo.getCanonicalPath() + File.separator;
        byte[] buf = new byte[64 * 1024];
        try (ZipInputStream z = new ZipInputStream(new java.io.FileInputStream(zip))) {
            for (ZipEntry e; (e = z.getNextEntry()) != null; ) {
                String n = e.getName();
                if (n.startsWith("inicio/")) continue; // o diário vazio é só da primeira vez
                File f = new File(novo, n);
                if (!f.getCanonicalPath().startsWith(raiz)) throw new IOException("Arquivo fora do lugar: " + n);
                if (e.isDirectory()) {
                    f.mkdirs();
                    continue;
                }
                f.getParentFile().mkdirs();
                try (OutputStream o = new FileOutputStream(f)) {
                    for (int k; (k = z.read(buf)) > 0; ) o.write(buf, 0, k);
                }
            }
        }
        if (!new File(novo, "painel/servidor.js").isFile() || !new File(novo, "package.json").isFile())
            throw new IOException("O pacote não tem o programa do diário.");
        // troca de lugar: o atual vai para programa-anterior, o novo entra (as anotações não mudam)
        anterior.mkdirs();
        String[] nomes = novo.list();
        if (nomes != null)
            for (String n : nomes) {
                if (DA_PESSOA.contains(n)) {
                    if (n.equals("_data")) copiarDados(new File(novo, n), new File(casa, n), new File(anterior, n));
                    continue;
                }
                File atual = new File(casa, n);
                if (atual.exists() && !atual.renameTo(new File(anterior, n))) throw new IOException("Não consegui mover " + n);
                if (!new File(novo, n).renameTo(atual)) throw new IOException("Não consegui pôr " + n);
            }
        apagar(novo);
        zip.delete();
        return true;
    }

    /** Os arquivos do programa que ficam em _data (como niveis.json): troca um a um, guardando o atual. */
    private static void copiarDados(File de, File para, File guarda) throws IOException {
        File[] fs = de.listFiles();
        if (fs == null) return;
        guarda.mkdirs();
        for (File f : fs) {
            if (!f.isFile()) continue;
            File atual = new File(para, f.getName());
            if (atual.exists()) Files.copy(atual.toPath(), new File(guarda, f.getName()).toPath(),
                    java.nio.file.StandardCopyOption.REPLACE_EXISTING);
            Files.copy(f.toPath(), atual.toPath(), java.nio.file.StandardCopyOption.REPLACE_EXISTING);
        }
    }

    /** O programa novo não abriu (ou a troca parou no meio): põe de volta o que estava guardado. */
    private void voltarPrograma(File casa) {
        File anterior = new File(casa, ".estado/programa-anterior");
        String[] nomes = anterior.list();
        if (nomes == null) return;
        Log.w(TAG, "o programa novo não abriu: voltando para o anterior");
        for (String n : nomes) {
            File guardado = new File(anterior, n), atual = new File(casa, n);
            if (n.equals("_data")) {
                try {
                    copiarDados(guardado, atual, new File(getCacheDir(), "lixo"));
                } catch (IOException e) {
                    Log.e(TAG, "voltar _data", e);
                }
                continue;
            }
            apagar(atual);
            guardado.renameTo(atual);
        }
        apagar(anterior);
        apagar(new File(casa, ".estado/programa-novo"));
        detalhe = "";
    }

    private static void apagar(File f) {
        if (!f.exists()) return;
        // não segue atalhos: apaga só o atalho
        if (f.isDirectory() && !Files.isSymbolicLink(f.toPath())) {
            File[] filhos = f.listFiles();
            if (filhos != null) for (File c : filhos) apagar(c);
        }
        f.delete();
    }
}
