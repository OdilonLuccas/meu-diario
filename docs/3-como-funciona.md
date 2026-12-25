# Como funciona

## A ideia geral

O blog tem duas metades:

- **As páginas** são montadas pelo Eleventy, um programa que junta as anotações com os modelos e gera
  páginas prontas.
- **O painel** é um programa pequeno em Node. Ele mostra as páginas, recebe os formulários, grava as
  anotações e manda montar tudo de novo.

```
clicar em Salvar
   → painel/servidor.js   confere quem entrou
   → painel/diario.js     recebe
   → painel/dados.js      confere e grava em _data, posts ou capas
   → painel/montar.js     manda o Eleventy montar as páginas em _previa
   → o navegador mostra a página nova
```

## Mapa dos arquivos

```
_data/            anotações e listas (livros, filmes, músicas, metas, aparência)
posts/            um arquivo por texto do diário
capas/            imagens das capas
fotos/            fotos usadas nos textos
.estado/          perfis (senhas embaralhadas) e resultado da última cópia; só neste computador
pessoas/          o diário das outras pessoas; só neste computador
lixeira/          o que foi apagado (só neste computador)
app/              o aplicativo: ícones, ficha de instalação, aviso de "sem ligação" e o instalador do Linux
app/assinar.mjs   assina um instalador para a atualização pelo GitHub (chave só no computador de quem lança)
app/gravar-novidade.mjs  grava as imagens e animações das Novidades num diário de exemplo
app/lancar.sh     lança uma versão (só no blog de quem lança)
.github/workflows/testar.yml  na versão pública, roda o npm run testar a cada mudança (Node 20 e 22)
testes/           npm run testar (testar.mjs) e o diário de exemplo (exemplo.mjs, com exemplo/*.json); npm run telas
                  (telas.mjs, com chrome.mjs) abre 120 páginas em 7 tamanhos de tela e de letra e aponta o que passa
                  da borda ou fica cortado (leva uns 10 minutos)
novidades/        os destaques de cada versão (novidades.json) e as imagens e animações (midia/<versão>/)
app/windows/      o instalador do Windows: instalador.nsi; montar-pacote.sh cria dist/MeuDiario-Instalador.exe
app/android/      o aplicativo do celular: janela (Principal.java), serviço que liga o diário (Servico.java),
                  lembrete diário e das metas (Lembrete.java), entrega da versão nova ao instalador (Arquivos.java)
                  e o widget "Como foi hoje?" (Widget.java); res/xml/atalhos.xml são os atalhos do ícone;
                  montar-apk.sh cria dist/MeuDiario-<versão>A.apk, o pacote leve MeuDiario-<versão>A-programa-<base>.zip
                  e dist/MeuDiario-Android.json

config/
  endereco.js     endereço e porta
  menu.js         menu de cima (2 linhas: nome, busca e Ajustes; as partes em grupos) e as abas de cada parte, no blog
                  e no painel; também a lista dos Ajustes (GRUPOS_AJUSTES) e os atalhos da busca deles
  itens.js        as partes do menu e os nomes das seções (o navegador também lê, em Personalizar)
  aparencia.js    paletas, letras, tamanhos e o cálculo das cores
  humores.js      sentimentos que aparecem para marcar
  retrospectiva.js junta o que aconteceu em cada mês e ano
  personalizar.js escolhas do diário e de cada parte (nomes, ordem, capas) e o estilo delas
  tempo-redes.js  tempo nas redes sociais: tempo ganho e o que daria para fazer com ele
  metas.js        jeitos de acompanhar uma meta, progresso, ritmo, gráfico (linhaDoTempo) e ideias prontas
  estudos.js      Estudos: horas, questões, revisões (1, 7 e 30 dias) e a contagem até a prova
  midia.js        os áudios gravados nos textos: como aparecem (tocador ou uma linha no papel) e a conferência do arquivo
  ano.js          Meu ano: um quadradinho por dia, por palavras e por sentimento
  habitos.js      Hábitos do dia: feito hoje, dias seguidos e a semana
  repetidos.js    decide se dois itens são o mesmo (nome sem acentos, ano, autor; no Web, o link) e como juntar; a regra vale
                  em toda gravação (gravarItens em painel/dados.js) e no montar (o que chega pela sincronia)
  configurar.js   os cartões de primeira vez de cada parte (as perguntas; respostas em site.configurado)
  novidades.js    as Novidades de cada versão (novidades/novidades.json) e o HTML delas
  atualizar.js    de onde vêm as versões pelo GitHub e a chave pública que confere a assinatura
  diario.js       separa páginas, rascunhos e frases do dia
  redes.js        sites que abrem dentro do blog, na página Web
  ouvir.js        Apple Music, Spotify e YouTube Music

paginas/          uma página por arquivo
_includes/
  base.njk        moldura de todas as páginas e topo do diário
  pecas.njk       partes repetidas: destaque, cartazes, comentários, estrelas
  post.njk        página de um texto
  dia.njk         a data com o número grande

css/
  estilo.css      base, formulários, diário e o menu de baixo do celular
  menu.css        o menu de cima (some ao descer, volta ao subir) e a imagem do menu; carregado por último
  ambientes.css   estante, prateleiras e destaque de livros, filmes e metas
  murais.css      os murais: quadro de cortiça (Metas), recortes (Web) e mesa de estudo (Estudos)
  musica.css      discoteca e a base do destaque
  web.css         página Web

js/
  vistas.js       abas, troca do destaque e salvar sem recarregar
  dicas.js        as dicas discretas no canto, que levam ao manual
  caber.js        menus que abrem ficam dentro da tela; o espaço do menu de baixo segue a altura dele; o menu de
                  cima (alturas, sumir e voltar ao rolar, pontas esmaecidas) e os atalhos Ctrl+K e Ctrl+,
  arrastar.js     arrastar um item de um nicho da estante para outro (muda a situação)
  achar.js        o campo Procurar dentro de cada parte (Biblioteca, Locadora, Discoteca, Metas e Web)
  estudos.js      o relógio de blocos de estudo (continua se a página recarregar)
  leitura.js      o botão Modo leitura nos textos
  cofre.js        cifra e decifra os textos trancados no navegador (PBKDF2 + AES-GCM); trancado.js os abre
  humores.js      "Mais opções" nos sentimentos
  tocador.js      o som e a barra de baixo, que continuam ao mudar de página
  web.js          abre o vídeo ou post depois do clique
  discoteca.js    botões de ouvir e visor da Discoteca

painel/
  servidor.js     a portaria: entrada, perfis e um programa por pessoa
  diario.js       recebe os pedidos de um diário e decide quem responde
  pessoas.js      nomes, senhas e código de convite
  pastas.js       prepara a pasta de cada pessoa
  telas-entrada.js entrar, criar perfil e meu perfil
  tipos.js        campos e opções de cada categoria
  dados.js        lê, confere, salva e apaga
  na-pagina.js    o que se muda direto na página (nota, favorito, comentário, episódio)
  telas.js        formulários e listas
  tela-escrever.js a folha do diário (o que roda nela está em navegador/escrever.js)
  texto.js        mostra na folha o texto guardado
  humores.js      sentimentos mais usados primeiro, com os que você escreveu
  tela-aparencia.js
  tela-personalizar.js Personalizar: o diário e cada parte (as opções e o estilo estão em config/personalizar.js)
  web.js          título e imagem de um link
  github-versoes.js  versão nova pelo GitHub: procura, baixa, confere a assinatura e traz as Novidades dela
  novidades.js    a janela de Novidades depois de atualizar (uma vez por perfil)
  configurar.js   guarda as respostas dos cartões de primeira vez e os Primeiros passos (nome, partes, cores)
  desfazer.js     o "Salvo. Desfazer" depois de salvar um ajuste (guarda como estava antes, por 1 minuto)
  importar-jogos.js  Fliperama: acha os jogos da pasta Jogos e das listas do RetroArch
  importar-livros.js Biblioteca: lê o CSV do Goodreads ou de uma planilha
  pendente.js     guarda o texto que ainda não foi salvo
  lembrete.js     o aviso diário para escrever
  tela-manual.js  mostra a pasta docs dentro do blog
  telas-extras.js busca, lixeira, cópia, celular, versões e "Contar um problema ou dar uma ideia"
  procurar.js     a busca geral
  lixeira.js      lista e restaura o que foi apagado
  copia.js        envia as anotações ao GitHub, só se o repositório for privado
  celular.js      acesso pelo Tailscale (celular e outros computadores)
  app.js          entrega os arquivos da pasta app, que abrem sem entrar
  sincronia.js    deixa o diário igual em vários computadores, por uma pasta na nuvem, cifrado
  nuvens.js       o botão "Conectar OneDrive/Google Drive/Dropbox" (autorização pelo rclone)
  copia-local.js  a cópia de todo dia neste computador (.estado/copias, as últimas 7) e o "Voltar para esta"
  tela-exportar.js  a página de exportar para PDF (usa a impressão do navegador)
  tela-cartoes.js   Estudos › Cartões de revisão (cartoes de cada matéria; a regra das caixas em config/estudos.js)
  tela-trava.js     Ajustes › Trancar o aplicativo (só no celular; quem tranca é o Principal.java)
  tela-semana.js    Ajustes › Resumo da semana (as contas em config/semana.js; o aviso em .estado/resumo-semana.json)
  tela-rotina.js    Estudos › Minha rotina (site.rotina; a regra dos dias fica em config/estudos.js)
  tela-avisos.js    Lembretes, avisos e dicas: os interruptores (config/avisos.js; escolhas em site.avisos)
  tela-livro.js     o Livro do ano (também pela impressão do navegador)
  relatorio.js    o relatório mensal de uso (dias com registro, sequência, palavras, metas, comparação)
  atualizacoes.js como procurar versões novas (automático, perguntar, manual) e qual versão usar (Windows)
  pacote.js       exportar e importar o arquivo .meudiario trancado; guardar e buscar em MeuDiario/exportacoes
  tela-pacote.js  a tela "Levar o diário" e a do código de segurança
  email.js        envia o código do "esqueci a senha"
  buscar.js       procura capas e informações na internet
  montar.js       monta as páginas, uma gravação por vez
  comum.js        pequenas ferramentas usadas pelos outros
  conferir.js     npm run conferir
  navegador/      o que roda no navegador dentro do painel
```

As pastas `_previa` (blog deste computador), `_site` (versão para a internet) e `node_modules` são geradas.
Não adianta mexer nelas.

## Para quem vai cuidar do projeto (pessoa ou IA)

O projeto foi escrito quase todo com IA (Claude Code e Codex), com o dono decidindo o que fazer, testando e aprovando.
Este roteiro é para quem pegar o trabalho sem ter acompanhado o começo.

**Antes de mexer:** leia este arquivo, o `CHANGELOG.md` (o que mudou e quando) e `.revezar/PROGRESS.md` se existir
(o que estava sendo feito). As decisões de produto ficam no histórico do git: cada mudança tem uma mensagem em
português dizendo o porquê.

**As regras que não se quebram:**

- As anotações (`_data/*.json` de quem usa, `posts`, `capas`, `fotos`, `pessoas`) nunca vão para o git nem para testes.
  Testes e imagens usam só o diário de exemplo (`testes/exemplo.mjs`).
- Salvar um ajuste nunca volta para o começo do diário: fica na mesma tela, com o aviso e o "Desfazer".
- Tudo que aparece para a pessoa é em português simples, sem palavras técnicas, e cabe em qualquer tela e tamanho de
  letra (`npm run telas` confere).
- Versões: melhorias grandes vão juntas na próxima dezena (0.30, 0.40...); correções pequenas somam 0.01.

**Para conferir uma mudança**, nesta ordem: `npm run conferir` (erros comuns), `npm run testar` (uns 2 minutos),
`node testes/telas.mjs <páginas>` (as telas mexidas) e, antes de lançar, `npm run telas` (todas, uns 30 minutos) e
`./app/android/testar-apk.sh` (o celular simulado; um teste que falha tenta de novo e aparece com ⚠).

**Onde costuma dar trabalho:**

- O visual está em camadas: `estilo.css` é a base, e `ambientes.css`, `murais.css`, `musica.css`, `web.css` e
  `menu.css` vêm depois e podem sobrepor. Antes de criar uma regra, procure se já existe uma para o mesmo pedaço
  (`grep -n "nome-da-classe" css/*.css`).
- As telas do painel são HTML escrito dentro do JavaScript (`painel/tela-*.js`); as do blog são modelos Nunjucks
  (`paginas/`, `_includes/`). Uma mudança no menu vale para as duas, porque as duas usam `config/menu.js`.
- O aplicativo do celular leva o Node inteiro dentro (por isso tem uns 70 MB). Mudou algo em `app/android/java`,
  no manifesto ou em `res`? A versão sai como aplicativo inteiro; senão, como pacote leve.
- Para lançar: `./app/lancar.sh <versão>` prepara e testa tudo; `--publicar` envia. Os detalhes estão no próprio
  arquivo.

## Por que o som não para

Ao trocar de página, o navegador desliga o som da anterior. Por isso, quando há algo na barra, `js/tocador.js`
abre as outras partes numa janela (`iframe`) dentro da Discoteca, que continua aberta por trás. O endereço e o
botão de voltar acompanham. Sem nada tocando, as páginas abrem do jeito comum.

## Os dados

Cada item tem um `id` único, que não deve mudar. Os campos seguem `painel/tipos.js`. Alguns são
preenchidos sozinhos:

| Campo                     | O que é                                                                  |
| ------------------------- | ------------------------------------------------------------------------ |
| `capa`, `tom`             | arquivo em `capas` e a cor tirada dela                                   |
| `nivel`                   | favorito ou nível de gosto                                               |
| `sentimentos`             | os comentários, com data e humor                                         |
| `ouvidos`                 | nomes dos episódios já ouvidos                                           |
| `ref`, `faixas`, `previa` | número na Apple ou no Deezer, músicas ou episódios, e trecho para tocar  |
| `guardado`                | quando o item entrou (Web: o aviso dos esquecidos)                       |
| `tvmaze`, `novos`         | séries: número no TVmaze e o episódio novo que saiu                      |
| `historico`, `feitasEm`   | metas: o contador e as etapas com data, para o gráfico                   |
| `sessoes`, `revisoes`     | Estudos: cada estudo (minutos, questões, acertos, assunto) e as revisões |

Os hábitos ficam em `_data/habitos.json` (`dias`: os hábitos feitos em cada dia), como o tempo nas redes em
`_data/redes.json`; a sincronização junta os dois dia a dia. Um texto trancado tem `trancado: true` no topo e, no
lugar do texto, `{"v":1,"sal","iv","dados"}`: o conteúdo cifrado com a senha extra, que só o navegador conhece.

Os textos do diário se chamam `AAAA-MM-DD-HHMMSS-titulo.md`. A hora define a ordem no mesmo dia. O nome é
também o endereço do texto, por isso não muda quando o título muda.

## Segurança

- O painel só responde neste computador (`127.0.0.1`) e recusa pedidos feitos por outros sites.
- `servidor.js` é a portaria: confere a entrada e leva cada pessoa ao próprio `diario.js`, um programa separado que só
  abre a pasta dela. Cinco senhas erradas travam aquele nome por 15 minutos.
- As senhas ficam embaralhadas em `.estado/pessoas.json`.
- O celular entra por outra porta (8091), com o mesmo nome e senha. Só o Tailscale leva até ela.
- Os diários só aceitam pedidos com um código secreto que a portaria cria a cada vez que liga.
- Nenhuma página pode ser aberta dentro de outro site (`X-Frame-Options`).
- Esqueci a senha: código de 6 números, vale 15 minutos e uma vez só; 5 erros o invalidam, e cada nome pede no máximo 3
  códigos a cada 15 minutos. O código não é gravado.
- Sincronização: cada computador grava só em `aparelhos/<código>` na nuvem. Tudo é cifrado com AES-256-GCM e uma chave
  aleatória do diário; a chave vai para a nuvem só trancada pela senha (scrypt), em `chave.json`. Quando a senha muda, a
  chave trancada com a antiga é apagada. Arquivos mexidos, nomes estranhos (`../`, `__proto__`) e computadores sem a chave
  são ignorados. Cada pedaço leva a hora em que mudou, e vale o mais novo.
- A nuvem é conectada pelo rclone (`rclone authorize`), que recebe a permissão em `127.0.0.1:53682`. Ela fica em
  `.estado/rclone.conf`, separada de qualquer outra configuração do rclone. No Google Drive, o acesso é só à pasta
  criada pelo diário (`drive.file`).
- Atualização do Windows: quem tem `dist/MeuDiario-Instalador.exe` (e o `.json` com versão e SHA-256, feitos pelo
  `montar-pacote.sh`) publica o instalador cifrado com a chave do diário em `aparelhos/<id>/programa.bin`. O Windows só
  aceita uma versão mais nova que a instalada, que abra com a chave e cuja impressão digital confira com a anotada no
  estado cifrado. O Linux nem baixa esse arquivo.
- Levar o diário (arquivo .meudiario): o cabeçalho `MEUDIARIO-PACOTE-1`, sal, IV e marca do AES-256-GCM, e o diário
  em JSON compactado. A chave vem do scrypt (N=2^16) sobre nome (sem acentos e maiúsculas), senha e código de
  segurança (16 caracteres, 80 bits, criado por `randomInt`). Exportar confere o nome e a senha do perfil; importar só
  aceita arquivos de `_data`, `posts`, `capas` e `fotos`, nunca os do programa, e guarda antes uma cópia. O arquivo
  baixado fica 10 minutos só na memória do diário.
- Versões no Windows: cada instalador se copia para `.estado/versoes/<versão>.exe`, e a sincronização guarda lá as
  versões que chegam (já conferidas). Trocar de versão faz antes uma cópia das anotações e roda o instalador em
  silêncio, que apaga as pastas do programa (nunca as das anotações) e copia as da versão escolhida. As escolhas ficam em
  `.estado/atualizacoes.json`.
- Sair sozinho: com um tempo escolhido, a entrada vale só esse tempo e é renovada a cada minuto de uso; a página
  (js/dicas.js) também fecha sozinha quando ninguém mexe nela.
- O aplicativo é o próprio blog instalado pelo navegador (um "PWA"). `app/sw.js` só entra em ação quando o diário não
  responde, para mostrar o aviso; nenhuma página do diário fica guardada no aparelho. Os arquivos da pasta `app` abrem
  sem senha porque o navegador os busca antes da entrada, e nenhum deles tem dado do diário.
- No Linux, `./abrir.sh --app` abre o blog numa janela do Chrome só dele, com uma pasta própria em
  `~/.local/share/meu-diario/navegador`. O navegador só aceita instalar em endereço seguro, e por isso o aplicativo usa
  `meudiario.localhost`, e não `diario`.
- A gravação troca o arquivo de uma vez, para não deixar nada pela metade.
- Se a montagem falhar, a versão anterior continua aparecendo.
- `npm run build` gera a versão para a internet em `_site`, sem rascunhos e sem botões de edição. Os
  comentários e notas **aparecem** nela.

### Revisão de segurança (24/12/2026) e limites conhecidos

Revisão feita por dentro do projeto (não é uma auditoria independente; ninguém de fora conferiu ainda). Conferido: as
cifras usam AES-256-GCM com IV aleatório e marca de autenticidade; as chaves saem do scrypt; senhas, códigos e marcas
das entradas são comparados com `timingSafeEqual`; há limite de tentativas no entrar, no convite e no "esqueci a
senha"; a entrada é um cookie `HttpOnly` e `SameSite=Lax` assinado com HMAC; um pedido de outro site não leva a entrada
junto. Os limites que ficam, de propósito ou por enquanto:

- **As senhas dos perfis** usam o scrypt no custo padrão do Node (N=2^14), mais leve que o da sincronização (2^15) e o
  do arquivo levado (2^16). Subir o custo exigiria guardar o custo junto da senha e que todos os aparelhos já
  entendessem isso, porque a conta viaja pela sincronização: um aparelho com versão antiga deixaria de aceitar a senha.
  O arquivo `.estado/pessoas.json` só existe no aparelho (e na nuvem vai cifrado), então o ganho é pequeno. Fazer
  quando houver uma versão "de passagem" que já leia os dois jeitos.
- **Quem abre o computador ou o celular desbloqueado** abre o diário, a não ser que use "Sair sozinho" ou a trava com a
  digital (Android). As anotações em `_data` e `posts` ficam em texto comum no disco: o sigilo no aparelho depende da
  senha do próprio aparelho e da cifra do disco do sistema.
- **O aplicativo do Android** é instalado fora da Play Store, e o Android avisa por isso. As atualizações dele são
  conferidas pela assinatura (`.assinatura` de cada versão), mas a primeira instalação depende de baixar do endereço
  certo (a página de Releases do GitHub).
- **Dentro do aplicativo**, o diário conversa com a janela por `http://127.0.0.1`, sem cifra (`usesCleartextTraffic`):
  o tráfego não sai do aparelho.
- **O "esqueci a senha"** depende do e-mail cadastrado: quem tem acesso a esse e-mail pode trocar a senha do perfil.

Achou um problema de segurança? Veja `SECURITY.md`: o aviso vai em particular, não em público.

## Internet

A cópia de segurança envia as anotações para o GitHub. Fora isso, o blog só consulta a internet ao clicar em
procurar ou atualizar, ao baixar uma capa, ao guardar ou abrir um link da Web e ao tocar uma música ou podcast. As
séries que você está assistindo são conferidas no TVmaze a cada 6 horas (só o número ou o nome da série), para o aviso de
episódio novo. A busca envia só o nome (e o autor ou artista). As fontes são Apple, Open Library,
Deezer, Wikipédia e TVmaze. As capas pertencem aos seus donos: pense nisso antes de publicar o blog.

## O aplicativo do celular (Android)

O aplicativo roda o mesmo programa do diário dentro do celular. Ele leva o Node e o rclone feitos para Android (pacotes
do Termux, conferidos pela impressão digital da lista de pacotes). O Android só executa programas da pasta de
bibliotecas do aplicativo, então eles entram com nome de biblioteca (`libmdnode.so`, `libmdrclone.so`) e as
bibliotecas de que dependem ganham nomes próprios (`libmd*.so`, ajustados com o patchelf).

- **Montar:** `./app/android/montar-apk.sh` (sem sudo). As ferramentas ficam em `~/.local/share/android-dev` (JDK,
  SDK do Android e patchelf). A chave que assina o aplicativo fica em `~/.config/meu-diario/android`: **guarde uma
  cópia**, porque sem ela o celular não aceita a versão nova por cima e é preciso desinstalar (o que apaga o diário do
  celular).
- **Testar:** `./app/android/testar-apk.sh` monta um APK de teste (em `dist/teste`, sem tocar no de verdade), liga o
  celular simulado (AVD "teste") sem janela, instala do zero e confere o diário por dentro (`testes/celular.mjs`: criar
  perfil, páginas, escrever, Estudos, lembrete, a atualização leve e a volta quando o pacote tem defeito) e as
  notificações do lembrete. Leva uns 5 minutos; o `app/lancar.sh`
  roda ele antes de lançar (`SEM_CELULAR=1` pula).
- **No celular:** o programa vem em `assets/programa.zip` e é aberto em `files/diario` na primeira vez e a cada versão
  nova. Só as pastas do programa são trocadas, como no Windows.
- **Atualização leve:** a "base" do aplicativo é a impressão digital (16 letras) do código Java, do manifesto e dos
  recursos, gravada em `assets/base.txt` e passada ao diário em `MEUDIARIO_BASE`. Cada versão publica, além do APK, o
  pacote `MeuDiario-<versão>A-programa-<base>.zip` (o mesmo programa.zip), assinado com a plataforma
  `android-programa-<base>`. O `painel/github-versoes.js` baixa esse pacote quando a base é a mesma (senão, o APK) e
  guarda em `.estado/versoes/<versão>.programa.zip`; a página chama `MeuDiarioApp.atualizarPrograma`, que grava o
  pedido em `files/trocar-programa.txt` e religa o serviço. O `Servico.java` abre o pacote em `.estado/programa-novo`,
  move o programa atual para `.estado/programa-anterior` e põe o novo no lugar (anotações e `.estado` não mudam; de
  `_data` só os arquivos do programa). Se o novo não abrir, volta o anterior. Mudou algo em `app/android/java`,
  `AndroidManifest.xml` ou `res`? A base muda e os celulares recebem o aplicativo inteiro. O diário escuta só em `127.0.0.1:18090`, e a janela é
  uma WebView que abre os links de fora no navegador.
- No Android, `process.platform` é `android`: o programa esconde o Tailscale, o lembrete e a cópia no GitHub
  (`LINUX` e `ANDROID` em `painel/comum.js`) e troca "este computador" por "este celular" nas telas.
