package app.meudiario.android;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentValues;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.Message;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.URLUtil;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** A janela do aplicativo: espera o diário ligar (Servico) e mostra as páginas dele. */
public class Principal extends Activity {
    private static final String ENDERECO = "http://127.0.0.1:" + Servico.PORTA;
    private static final int ESCOLHER_ARQUIVO = 1;
    private static final int DITAR = 2;
    private static final int MICROFONE = 8;
    /** A página pedida por um atalho, pelo widget ou pelo lembrete ("/painel/diario"), aberta quando o diário estiver pronto. */
    private String pedida;
    private static final int FUNDO = Color.rgb(0xf4, 0xef, 0xe4);

    private final Handler mao = new Handler(Looper.getMainLooper());
    private FrameLayout raiz;
    private LinearLayout espera;
    private TextView texto;
    private ProgressBar roda;
    private Button tentar;
    private WebView web;
    private ValueCallback<Uri[]> escolha;
    private android.webkit.PermissionRequest pedidoMicrofone; // a folha quer gravar um áudio
    private Intent compartilhado; // o que outro aplicativo mandou para o diário (Compartilhar)
    private FrameLayout cadeado; // a tela da trava (Ajustes > Trancar o aplicativo)
    private boolean destrancado = false, pedindoDigital = false;
    private long saiuEm = 0, cancelouEm = 0;

    @Override
    protected void onCreate(Bundle salvo) {
        super.onCreate(salvo);
        Lembrete.agendar(this); // se o lembrete estiver ligado, o próximo aviso fica agendado
        pedida = caminhoPedido(getIntent());
        receber(getIntent());
        if (Build.VERSION.SDK_INT >= 33) setRecentsScreenshotEnabled(!travaLigada());
        raiz = new FrameLayout(this);
        raiz.setBackgroundColor(FUNDO);
        if (Build.VERSION.SDK_INT >= 30) {
            // a tela vai até as bordas; as barras do sistema e o teclado viram margem
            getWindow().setDecorFitsSystemWindows(false);
            getWindow().setStatusBarColor(Color.TRANSPARENT);
            getWindow().setNavigationBarColor(Color.TRANSPARENT);
            raiz.setOnApplyWindowInsetsListener((v, ins) -> {
                Insets b = ins.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.ime());
                v.setPadding(b.left, b.top, b.right, b.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        montarEspera();
        setContentView(raiz);
        barrasClaras(true);
        ligarServico();
        mao.post(this::acompanhar);
    }

    private void ligarServico() {
        startForegroundService(new Intent(this, Servico.class));
    }

    /* ---------- a tela de espera ---------- */
    private void montarEspera() {
        espera = new LinearLayout(this);
        espera.setOrientation(LinearLayout.VERTICAL);
        espera.setGravity(Gravity.CENTER);
        int m = (int) (24 * getResources().getDisplayMetrics().density);
        espera.setPadding(m, m, m, m);
        roda = new ProgressBar(this);
        texto = new TextView(this);
        texto.setTextSize(18);
        texto.setTextColor(Color.rgb(0x2a, 0x2a, 0x2a));
        texto.setGravity(Gravity.CENTER);
        texto.setPadding(0, m, 0, m);
        tentar = new Button(this);
        tentar.setText("Tentar de novo");
        tentar.setVisibility(View.GONE);
        tentar.setOnClickListener(v -> {
            stopService(new Intent(this, Servico.class));
            mao.postDelayed(() -> {
                ligarServico();
                mao.post(this::acompanhar);
            }, 800);
            tentar.setVisibility(View.GONE);
        });
        espera.addView(roda);
        espera.addView(texto);
        espera.addView(tentar);
        raiz.addView(espera, new FrameLayout.LayoutParams(-1, -1));
    }

    /** Olha o diário a cada instante até ele estar pronto. */
    private void acompanhar() {
        String e = Servico.estado;
        switch (e) {
            case "pronto":
                abrirDiario();
                return;
            case "erro":
                roda.setVisibility(View.GONE);
                texto.setText("O diário não abriu.\n\n" + Servico.detalhe);
                tentar.setVisibility(View.VISIBLE);
                return;
            case "preparando":
                roda.setVisibility(View.VISIBLE);
                texto.setText("Preparando o diário…\nIsso só demora na primeira vez e depois de atualizar.");
                break;
            default:
                roda.setVisibility(View.VISIBLE);
                texto.setText("Abrindo o seu diário…");
        }
        mao.postDelayed(this::acompanhar, 250);
    }

    /* ---------- as páginas do diário ---------- */
    private void abrirDiario() {
        if (web == null) criarWeb();
        espera.setVisibility(View.GONE);
        web.setVisibility(View.VISIBLE);
        String agora = web.getUrl();
        if (pedida != null) {
            web.loadUrl(ENDERECO + pedida);
            pedida = null;
        } else if (agora == null || !agora.startsWith(ENDERECO)) web.loadUrl(ENDERECO + "/blog/");
        else web.reload();
    }

    /** meudiario://abrir/painel/diario → "/painel/diario" (só caminhos do próprio diário). */
    private static String caminhoPedido(Intent i) {
        Uri u = i == null ? null : i.getData();
        if (u == null || !"meudiario".equals(u.getScheme()) || !"abrir".equals(u.getHost())) return null;
        String p = u.getPath();
        if ("/blog/frase".equals(p)) return "/blog/?frase=1"; // o widget: direto no campo da frase do dia
        return p != null && p.matches("/(painel|blog)(/[a-z0-9/-]*)?") ? p : null;
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        String p = receber(i) ? pedida : caminhoPedido(i);
        if (p == null) return;
        if (web != null && web.getVisibility() == View.VISIBLE) web.loadUrl(ENDERECO + p);
        else pedida = p;
    }

    /* ---------- Compartilhar com o diário (de outro aplicativo) ---------- */
    private static final Pattern LINK = Pattern.compile("https?://\\S+");

    /** Um link (com pouco texto) vira um item novo do Web; texto e fotos abrem uma folha nova do diário. */
    private boolean receber(Intent i) {
        if (i == null || !(Intent.ACTION_SEND.equals(i.getAction()) || Intent.ACTION_SEND_MULTIPLE.equals(i.getAction())))
            return false;
        String t = i.getStringExtra(Intent.EXTRA_TEXT), tipo = i.getType();
        Matcher m = LINK.matcher(t == null ? "" : t);
        if ((tipo == null || !tipo.startsWith("image/")) && m.find() && t.length() - m.group().length() < 150) {
            String resto = t.replace(m.group(), "").trim(), assunto = i.getStringExtra(Intent.EXTRA_SUBJECT);
            String titulo = assunto != null && !assunto.isBlank() ? assunto : resto;
            pedida = "/painel/web?link=" + Uri.encode(m.group())
                    + (titulo.isEmpty() ? "" : "&titulo=" + Uri.encode(titulo.length() > 200 ? titulo.substring(0, 200) : titulo));
            compartilhado = null;
        } else {
            compartilhado = i;
            pedida = "/painel/diario?compartilhado=1";
        }
        return true;
    }

    /** Lê uma foto compartilhada (só de outros aplicativos, nada dos arquivos do próprio diário). */
    private byte[] lerFoto(Uri u) {
        if (u == null || !"content".equals(u.getScheme()) || Arquivos.AUTORIDADE.equals(u.getAuthority())) return null;
        try (InputStream i = getContentResolver().openInputStream(u)) {
            java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream();
            byte[] b = new byte[64 * 1024];
            for (int n; (n = i.read(b)) > 0; ) {
                o.write(b, 0, n);
                if (o.size() > 25_000_000) return null;
            }
            return o.toByteArray();
        } catch (Exception e) {
            return null;
        }
    }

    /* ---------- a trava: digital (ou o PIN do celular) para abrir ---------- */
    private android.content.SharedPreferences escolhas() {
        return getSharedPreferences("aparelho", MODE_PRIVATE);
    }

    private boolean travaLigada() {
        return escolhas().getBoolean("trava", false);
    }

    private String estadoDaTrava() {
        if (travaLigada()) return "ligada";
        return podeConfirmar() ? "desligada" : "sem-bloqueio";
    }

    /** O celular tem digital, PIN, padrão ou senha para confirmar quem é? */
    private boolean podeConfirmar() {
        return Build.VERSION.SDK_INT >= 30
                ? getSystemService(android.hardware.biometrics.BiometricManager.class).canAuthenticate(
                        android.hardware.biometrics.BiometricManager.Authenticators.BIOMETRIC_WEAK
                                | android.hardware.biometrics.BiometricManager.Authenticators.DEVICE_CREDENTIAL)
                        == android.hardware.biometrics.BiometricManager.BIOMETRIC_SUCCESS
                : getSystemService(android.app.KeyguardManager.class).isDeviceSecure();
    }

    private void pedirDigital(String porque, Runnable certo, Runnable errado) {
        android.hardware.biometrics.BiometricPrompt.Builder b =
                new android.hardware.biometrics.BiometricPrompt.Builder(this).setTitle("Meu Diário").setSubtitle(porque);
        if (Build.VERSION.SDK_INT >= 30)
            b.setAllowedAuthenticators(android.hardware.biometrics.BiometricManager.Authenticators.BIOMETRIC_WEAK
                    | android.hardware.biometrics.BiometricManager.Authenticators.DEVICE_CREDENTIAL);
        else b.setDeviceCredentialAllowed(true);
        b.build().authenticate(new android.os.CancellationSignal(), getMainExecutor(),
                new android.hardware.biometrics.BiometricPrompt.AuthenticationCallback() {
                    @Override
                    public void onAuthenticationSucceeded(android.hardware.biometrics.BiometricPrompt.AuthenticationResult r) {
                        certo.run();
                    }

                    @Override
                    public void onAuthenticationError(int codigo, CharSequence msg) {
                        errado.run();
                    }
                });
    }

    private void trancar() {
        if (!podeConfirmar()) {
            // tiraram o PIN e a digital do celular: sem como confirmar, a trava sai (senão o diário nunca mais abriria)
            escolhas().edit().putBoolean("trava", false).apply();
            if (Build.VERSION.SDK_INT >= 33) setRecentsScreenshotEnabled(true);
            Toast.makeText(this, "A trava foi desligada: o celular está sem PIN e sem digital.", Toast.LENGTH_LONG).show();
            return;
        }
        if (cadeado == null) {
            cadeado = new FrameLayout(this);
            cadeado.setBackgroundColor(FUNDO);
            cadeado.setClickable(true); // nada passa para o diário embaixo
            LinearLayout l = new LinearLayout(this);
            l.setOrientation(LinearLayout.VERTICAL);
            l.setGravity(Gravity.CENTER);
            TextView t = new TextView(this);
            t.setText("O diário está trancado");
            t.setTextSize(20);
            t.setTextColor(Color.rgb(0x2a, 0x2a, 0x2a));
            t.setGravity(Gravity.CENTER);
            int m = (int) (24 * getResources().getDisplayMetrics().density);
            t.setPadding(m, m, m, m);
            Button b = new Button(this);
            b.setText("Destrancar");
            b.setOnClickListener(v -> destrancar());
            l.addView(t);
            l.addView(b);
            cadeado.addView(l, new FrameLayout.LayoutParams(-1, -1));
            raiz.addView(cadeado, new FrameLayout.LayoutParams(-1, -1));
        }
        destrancado = false;
        cadeado.setVisibility(View.VISIBLE);
        cadeado.bringToFront();
        if (System.currentTimeMillis() - cancelouEm > 3000) destrancar(); // quem cancelou toca em Destrancar
    }

    private void destrancar() {
        if (pedindoDigital) return;
        pedindoDigital = true;
        pedirDigital("Destrancar o diário", () -> {
            pedindoDigital = false;
            destrancado = true;
            cadeado.setVisibility(View.GONE);
        }, () -> {
            pedindoDigital = false;
            cancelouEm = System.currentTimeMillis();
        });
    }

    private void avisarPagina(String funcao, String valor) {
        if (web != null)
            web.evaluateJavascript("window." + funcao + " && " + funcao + "(" + org.json.JSONObject.quote(valor) + ")", null);
    }

    private void voltarParaEspera() {
        if (web != null) web.setVisibility(View.GONE);
        espera.setVisibility(View.VISIBLE);
        mao.removeCallbacksAndMessages(null);
        mao.postDelayed(this::acompanhar, 500);
    }

    private static boolean doDiario(Uri u) {
        return "127.0.0.1".equals(u.getHost()) && u.getPort() == Servico.PORTA;
    }

    private void criarWeb() {
        web = new WebView(this);
        web.setBackgroundColor(FUNDO);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportMultipleWindows(true);
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        s.setUserAgentString(s.getUserAgentString() + " MeuDiarioApp/" + versao());
        CookieManager.getInstance().setAcceptCookie(true);
        web.addJavascriptInterface(new Ponte(), "MeuDiarioApp");

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                if (doDiario(r.getUrl())) return false;
                abrirFora(r.getUrl());
                return true;
            }

            @Override
            public void onPageFinished(WebView v, String url) {
                // imprimir (e salvar em PDF) pelo sistema do celular; e as barras na cor da página
                v.evaluateJavascript(
                        "window.print=function(){MeuDiarioApp.imprimir()};"
                                + "getComputedStyle(document.body).backgroundColor",
                        Principal.this::corDaPagina);
                CookieManager.getInstance().flush();
            }

            @Override
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                // o diário caiu: espera ele religar
                if (r.isForMainFrame() && doDiario(r.getUrl())) {
                    Servico.estado = "ligando";
                    voltarParaEspera();
                }
            }

            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                raiz.removeView(web);
                web.destroy();
                web = null;
                voltarParaEspera();
                return true;
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                return escolherArquivo(cb, p);
            }

            // Gravar um áudio na folha: só o microfone, só para o próprio diário, com a permissão do Android
            @Override
            public void onPermissionRequest(android.webkit.PermissionRequest p) {
                boolean audio = false;
                for (String r : p.getResources())
                    if (android.webkit.PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r)) audio = true;
                if (!audio || !doDiario(p.getOrigin())) {
                    p.deny();
                    return;
                }
                if (checkSelfPermission(android.Manifest.permission.RECORD_AUDIO)
                        == android.content.pm.PackageManager.PERMISSION_GRANTED) {
                    p.grant(new String[] {android.webkit.PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                    return;
                }
                if (pedidoMicrofone != null) pedidoMicrofone.deny();
                pedidoMicrofone = p;
                requestPermissions(new String[] {android.Manifest.permission.RECORD_AUDIO}, MICROFONE);
            }

            // janelas novas (links "_blank", a aba de permitir a nuvem): vão para o navegador do celular
            @Override
            public boolean onCreateWindow(WebView v, boolean dialogo, boolean gesto, Message resultado) {
                WebView janela = new WebView(Principal.this);
                janela.setWebViewClient(new WebViewClient() {
                    @Override
                    public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r) {
                        Uri u = r.getUrl();
                        if (doDiario(u)) web.loadUrl(u.toString());
                        else abrirFora(u);
                        w.destroy();
                        return true;
                    }
                });
                ((WebView.WebViewTransport) resultado.obj).setWebView(janela);
                resultado.sendToTarget();
                return true;
            }
        });

        web.setDownloadListener((url, agente, disposicao, tipo, tamanho) ->
                new Thread(() -> baixar(url, disposicao, tipo)).start());

        raiz.addView(web, 0, new FrameLayout.LayoutParams(-1, -1));
    }

    private void abrirFora(Uri u) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, u).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, "Nenhum navegador para abrir o link.", Toast.LENGTH_LONG).show();
        }
    }

    /** As barras do sistema acompanham o fundo da página (clara ou escura). */
    private void corDaPagina(String css) {
        Matcher m = Pattern.compile("(\\d+),\\s*(\\d+),\\s*(\\d+)").matcher(css == null ? "" : css);
        if (!m.find()) return;
        int r = Integer.parseInt(m.group(1)), g = Integer.parseInt(m.group(2)), b = Integer.parseInt(m.group(3));
        raiz.setBackgroundColor(Color.rgb(r, g, b));
        if (Build.VERSION.SDK_INT >= 30) barrasClaras(0.299 * r + 0.587 * g + 0.114 * b > 140);
    }

    private void barrasClaras(boolean claras) {
        if (Build.VERSION.SDK_INT < 30) return;
        WindowInsetsController c = getWindow().getInsetsController();
        if (c == null) return;
        int a = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
        c.setSystemBarsAppearance(claras ? a : 0, a);
    }

    /* ---------- escolher fotos e arquivos ---------- */
    private boolean escolherArquivo(ValueCallback<Uri[]> cb, WebChromeClient.FileChooserParams p) {
        if (escolha != null) escolha.onReceiveValue(null);
        escolha = cb;
        boolean imagens = p.getAcceptTypes().length > 0;
        for (String a : p.getAcceptTypes()) if (!a.startsWith("image/")) imagens = false;
        Intent i = new Intent(Intent.ACTION_GET_CONTENT)
                .addCategory(Intent.CATEGORY_OPENABLE)
                .setType(imagens ? "image/*" : "*/*");
        if (p.getMode() == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE)
            i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
        try {
            startActivityForResult(Intent.createChooser(i, "Escolher"), ESCOLHER_ARQUIVO);
            return true;
        } catch (ActivityNotFoundException e) {
            escolha = null;
            return false;
        }
    }

    @Override
    public void onRequestPermissionsResult(int pedido, String[] quais, int[] respostas) {
        if (pedido == MICROFONE && pedidoMicrofone != null) {
            if (respostas.length > 0 && respostas[0] == android.content.pm.PackageManager.PERMISSION_GRANTED)
                pedidoMicrofone.grant(new String[] {android.webkit.PermissionRequest.RESOURCE_AUDIO_CAPTURE});
            else pedidoMicrofone.deny();
            pedidoMicrofone = null;
            return;
        }
        super.onRequestPermissionsResult(pedido, quais, respostas);
    }

    @Override
    protected void onActivityResult(int pedido, int codigo, Intent dados) {
        if (pedido == DITAR) {
            ArrayList<String> r = codigo == RESULT_OK && dados != null
                    ? dados.getStringArrayListExtra(android.speech.RecognizerIntent.EXTRA_RESULTS) : null;
            String falado = r == null || r.isEmpty() ? "" : r.get(0);
            if (web != null)
                web.evaluateJavascript("window.aoDitar && aoDitar(" + org.json.JSONObject.quote(falado) + ")", null);
            return;
        }
        if (pedido != ESCOLHER_ARQUIVO || escolha == null) {
            super.onActivityResult(pedido, codigo, dados);
            return;
        }
        ArrayList<Uri> lista = new ArrayList<>();
        if (codigo == RESULT_OK && dados != null) {
            if (dados.getClipData() != null)
                for (int k = 0; k < dados.getClipData().getItemCount(); k++)
                    lista.add(dados.getClipData().getItemAt(k).getUri());
            else if (dados.getData() != null) lista.add(dados.getData());
        }
        escolha.onReceiveValue(lista.isEmpty() ? null : lista.toArray(new Uri[0]));
        escolha = null;
    }

    /* ---------- baixar (o arquivo exportado, por exemplo) para a pasta Downloads ---------- */
    private void baixar(String url, String disposicao, String tipo) {
        String nome = null;
        Matcher m = Pattern.compile("filename=\"?([^\";]+)\"?").matcher(disposicao == null ? "" : disposicao);
        if (m.find()) nome = m.group(1).replaceAll("[/\\\\]", "_");
        if (nome == null || nome.isEmpty()) nome = URLUtil.guessFileName(url, disposicao, tipo);
        final String arquivo = nome;
        try {
            HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
            String biscoito = CookieManager.getInstance().getCookie(url);
            if (biscoito != null) c.setRequestProperty("Cookie", biscoito);
            if (c.getResponseCode() != 200) throw new Exception("o diário respondeu " + c.getResponseCode());
            ContentValues v = new ContentValues();
            v.put(MediaStore.Downloads.DISPLAY_NAME, arquivo);
            v.put(MediaStore.Downloads.MIME_TYPE, tipo == null || tipo.isEmpty() ? "application/octet-stream" : tipo);
            v.put(MediaStore.Downloads.IS_PENDING, 1);
            Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
            if (u == null) throw new Exception("sem lugar em Downloads");
            try (InputStream i = c.getInputStream(); OutputStream o = getContentResolver().openOutputStream(u)) {
                byte[] b = new byte[64 * 1024];
                for (int n; (n = i.read(b)) > 0; ) o.write(b, 0, n);
            }
            v.clear();
            v.put(MediaStore.Downloads.IS_PENDING, 0);
            getContentResolver().update(u, v, null, null);
            runOnUiThread(() -> Toast.makeText(this, "Salvo em Downloads: " + arquivo, Toast.LENGTH_LONG).show());
        } catch (Exception e) {
            runOnUiThread(() -> Toast.makeText(this, "Não consegui baixar: " + e.getMessage(), Toast.LENGTH_LONG).show());
        }
    }

    /** O que as páginas podem pedir ao aplicativo. */
    private class Ponte {
        /** Ajustes > Lembrete chama ao abrir: agenda (ou cancela) o aviso; "testar" mostra um agora. */
        @JavascriptInterface
        public void lembrete(boolean testar) {
            if (Build.VERSION.SDK_INT >= 33
                    && checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)
                            != android.content.pm.PackageManager.PERMISSION_GRANTED)
                runOnUiThread(() -> requestPermissions(
                        new String[] {android.Manifest.permission.POST_NOTIFICATIONS}, 7));
            Lembrete.agendar(Principal.this);
            if (testar) Lembrete.avisar(Principal.this);
        }

        /** Ajustes > Atualizações: abre o instalador do Android com a versão nova já conferida. */
        @JavascriptInterface
        public void instalar(String nome) {
            if (Arquivos.arquivo(getFilesDir(), nome) == null) return;
            Uri u = new Uri.Builder().scheme("content").authority(Arquivos.AUTORIDADE).appendPath(nome).build();
            Intent i = new Intent(Intent.ACTION_VIEW)
                    .setDataAndType(u, "application/vnd.android.package-archive")
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            runOnUiThread(() -> {
                try {
                    startActivity(i);
                } catch (ActivityNotFoundException e) {
                    Toast.makeText(Principal.this, "Não consegui abrir o instalador.", Toast.LENGTH_LONG).show();
                }
            });
        }

        /** Usa o pacote leve já baixado e conferido pelo diário: fecha o diário, troca o programa e abre de novo. */
        @JavascriptInterface
        public void atualizarPrograma(String nome) {
            if (nome == null || !nome.matches("\\d{1,4}\\.\\d{1,4}\\.\\d{1,4}\\.programa\\.zip")) return;
            runOnUiThread(() -> {
                if (!new java.io.File(getFilesDir(), "diario/.estado/versoes/" + nome).isFile()) return;
                try (java.io.FileOutputStream o =
                        new java.io.FileOutputStream(new java.io.File(getFilesDir(), Servico.PEDIDO_LEVE))) {
                    o.write(nome.getBytes(java.nio.charset.StandardCharsets.UTF_8));
                } catch (java.io.IOException e) {
                    return;
                }
                pedida = "/painel/versoes?ok=atualizado";
                Servico.estado = "preparando"; // a tela de espera não abre o diário velho enquanto ele fecha
                stopService(new Intent(Principal.this, Servico.class));
                voltarParaEspera();
                mao.postDelayed(Principal.this::ligarServico, 1500);
            });
        }

        /** Ajustes > Trancar o aplicativo: "ligada", "desligada" ou "sem-bloqueio" (o celular não tem PIN nem digital). */
        @JavascriptInterface
        public String trava() {
            return estadoDaTrava();
        }

        /** Liga ou desliga a trava, sempre confirmando com a digital (ou o PIN); a página recebe aoMudarTrava(estado). */
        @JavascriptInterface
        public void mudarTrava(boolean liga) {
            runOnUiThread(() -> pedirDigital(liga ? "Confirme para trancar o diário" : "Confirme para tirar a trava", () -> {
                escolhas().edit().putBoolean("trava", liga).apply();
                destrancado = true;
                if (Build.VERSION.SDK_INT >= 33) setRecentsScreenshotEnabled(!liga);
                avisarPagina("aoMudarTrava", estadoDaTrava());
            }, () -> avisarPagina("aoMudarTrava", estadoDaTrava())));
        }

        /** A folha nova pergunta o que veio pelo Compartilhar: {"texto": ..., "fotos": ["data:image/...;base64,..."]}. */
        @JavascriptInterface
        public String compartilhado() {
            Intent i = compartilhado;
            compartilhado = null;
            org.json.JSONObject r = new org.json.JSONObject();
            if (i == null) return "{}";
            try {
                String t = i.getStringExtra(Intent.EXTRA_TEXT);
                if (t != null) r.put("texto", t.length() > 20000 ? t.substring(0, 20000) : t);
                ArrayList<Uri> us = new ArrayList<>();
                if (Intent.ACTION_SEND_MULTIPLE.equals(i.getAction())) {
                    ArrayList<Uri> l = i.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
                    if (l != null) us.addAll(l);
                } else us.add(i.getParcelableExtra(Intent.EXTRA_STREAM));
                org.json.JSONArray fotos = new org.json.JSONArray();
                for (Uri u : us) {
                    if (fotos.length() >= 6 || u == null) continue;
                    String tipo = getContentResolver().getType(u);
                    if (tipo == null || !tipo.startsWith("image/")) continue;
                    byte[] b = lerFoto(u);
                    if (b != null)
                        fotos.put("data:" + tipo + ";base64," + android.util.Base64.encodeToString(b, android.util.Base64.NO_WRAP));
                }
                r.put("fotos", fotos);
            } catch (Exception e) {
                android.util.Log.w("MeuDiario", "compartilhado", e);
            }
            return r.toString();
        }

        /** O botão Falar, ao escrever: o reconhecimento de voz do Android devolve o texto para a folha. */
        @JavascriptInterface
        public void ditar() {
            Intent i = new Intent(android.speech.RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                    .putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE_MODEL,
                            android.speech.RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                    .putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE, "pt-BR")
                    .putExtra(android.speech.RecognizerIntent.EXTRA_PROMPT, "Pode falar");
            runOnUiThread(() -> {
                try {
                    startActivityForResult(i, DITAR);
                } catch (ActivityNotFoundException e) {
                    Toast.makeText(Principal.this, "Este celular não tem reconhecimento de voz.", Toast.LENGTH_LONG).show();
                    if (web != null) web.evaluateJavascript("window.aoDitar && aoDitar('')", null);
                }
            });
        }

        /** Ouvir: lê o texto com a voz do Android (uma linha por vez, na fila) e avisa a página quando termina. */
        @JavascriptInterface
        public void ouvir(String texto) {
            runOnUiThread(() -> {
                if (voz == null) {
                    voz = new android.speech.tts.TextToSpeech(Principal.this, estado -> {
                        if (estado == android.speech.tts.TextToSpeech.SUCCESS) falar(texto);
                        else fimDaFala();
                    });
                } else falar(texto);
            });
        }

        @JavascriptInterface
        public void pararDeOuvir() {
            runOnUiThread(() -> {
                if (voz != null) voz.stop();
            });
        }

        @JavascriptInterface
        public void imprimir() {
            runOnUiThread(() -> {
                if (web == null) return;
                PrintManager pm = getSystemService(PrintManager.class);
                pm.print("Meu Diário", web.createPrintDocumentAdapter("Meu Diário"),
                        new PrintAttributes.Builder().build());
            });
        }
    }

    private android.speech.tts.TextToSpeech voz;

    private void falar(String texto) {
        voz.setLanguage(new java.util.Locale("pt", "BR"));
        voz.setOnUtteranceProgressListener(new android.speech.tts.UtteranceProgressListener() {
            @Override
            public void onStart(String id) {}

            @Override
            public void onDone(String id) {
                if ("fim".equals(id)) fimDaFala();
            }

            @Override
            public void onError(String id) {
                fimDaFala();
            }

            @Override
            public void onStop(String id, boolean interrompido) {
                fimDaFala();
            }
        });
        voz.stop();
        String[] linhas = texto.split("\n");
        int max = android.speech.tts.TextToSpeech.getMaxSpeechInputLength() - 1;
        for (int i = 0; i < linhas.length; i++) {
            String l = linhas[i].length() > max ? linhas[i].substring(0, max) : linhas[i];
            voz.speak(l, android.speech.tts.TextToSpeech.QUEUE_ADD, null, i == linhas.length - 1 ? "fim" : "l" + i);
        }
    }

    private void fimDaFala() {
        runOnUiThread(() -> {
            if (web != null) web.evaluateJavascript("window.aoOuvir && aoOuvir()", null);
        });
    }

    private String versao() {
        try {
            return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
        } catch (Exception e) {
            return "?";
        }
    }

    @Override
    protected void onStart() {
        super.onStart();
        Servico.foraDesde = 0;
        // a trava: ao abrir e ao voltar depois de 1 minuto fora (a tela da digital também tira o diário da frente)
        if (travaLigada() && !pedindoDigital && (!destrancado || System.currentTimeMillis() - saiuEm > 60_000)) trancar();
        // o diário desligou enquanto o aplicativo estava fora da tela: liga de novo
        if ("parado".equals(Servico.estado) && web != null) {
            ligarServico();
            voltarParaEspera();
        }
    }

    @Override
    protected void onStop() {
        Servico.foraDesde = System.currentTimeMillis();
        Widget.atualizar(this); // o widget mostra se hoje já tem texto
        if (!pedindoDigital) saiuEm = System.currentTimeMillis();
        super.onStop();
    }

    @Override
    public void onBackPressed() {
        if (cadeado != null && cadeado.getVisibility() == View.VISIBLE) moveTaskToBack(true);
        else if (web != null && web.getVisibility() == View.VISIBLE && web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        mao.removeCallbacksAndMessages(null);
        if (voz != null) voz.shutdown();
        if (web != null) {
            ((ViewGroup) web.getParent()).removeView(web);
            web.destroy();
        }
        super.onDestroy();
    }
}
