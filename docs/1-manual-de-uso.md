# Manual de uso

Um diário com estante de livros, filmes, músicas, metas e links. Tudo fica guardado no seu computador.

## Abrir o blog

**Na primeira vez**, na pasta do projeto, rode `npm install` e depois `./abrir.sh --app` (ou `npm start` e abra o
endereço abaixo). Para o blog ligar sozinho com o computador, no Linux, rode `./sempre-ligado.sh ligar`. No Windows, use
o instalador .exe (veja [Sincronização entre computadores](#sincronização-entre-computadores)).

Depois, há três jeitos de abrir:

- **Como aplicativo:** pelo ícone **Meu Diário**, na área de trabalho ou no menu de aplicativos. Ele abre numa janela
  própria, sem barra de endereço, e pede o seu nome e senha na primeira vez. Para pôr o ícone de novo, rode
  `./app/instalar-linux.sh` na pasta do blog. Precisa do Google Chrome, ou do Chromium; sem eles, abre no navegador comum.
- **No Firefox:** pelo endereço abaixo.
- **No celular:** o [aplicativo Android](#aplicativo-no-celular-android) guarda o diário no aparelho. Para abrir este
  computador de longe, veja [Celular e outros computadores](#celular-e-outros-computadores).

O endereço no navegador é
`http://diario`, e só funciona neste computador. Na primeira vez, é preciso rodar `sudo ./endereco-facil.sh ligar` na pasta
do blog: ele também põe o ícone na barra de favoritos do Firefox. Sem isso, use `http://meudiario.localhost:8090`.

![Página inicial](inicio.png)

- **Na linha de cima**, o nome do diário, o campo **Buscar em tudo** (escreva e aperte Enter; **Ctrl + K** vai direto
  para ele) e, à direita, o botão **Ajustes**, que reúne o resto.
- **Na linha das partes**, cada parte do diário, em três grupos: o Diário; as coleções (Biblioteca, Locadora,
  Discoteca, Fliperama, Receitas); e Estudos, Metas e Web. A parte aberta fica destacada. Se não couberem todas, a
  fileira rola para o lado.
- **Ao rolar para baixo**, o menu sai do caminho para sobrar espaço; **ao rolar para cima**, ele volta na hora.
- **A imagem antes do nome:** no lugar da letra, dá para pôr uma foto ou um desenho seu em **Ajustes › Cores e letras ›
  Topo › Imagem do menu** (**Escolher imagem**; eu recorto o meio, quadrado). **Voltar para a letra** tira a imagem.
- **Logo abaixo**, ficam as listas daquela parte, o botão de adicionar e **Organizar lista**, onde dá para editar e apagar.
- **No celular**, as partes ficam no menu de baixo, e no alto ficam a lupa (Buscar) e a engrenagem (Ajustes).

## Como foi hoje?

É o jeito mais rápido de registrar o dia. Fica na página inicial.

1. Escreva uma frase.
2. Marque como você se sentiu. Pode marcar quantos quiser.
3. Clique em **Guardar**.

**Mais opções** mostra a lista completa e um campo para escrever o seu próprio sentimento. O que você escreve entra na
lista, e os mais usados aparecem primeiro.

## Escrever um texto

Clique em **Escrever no diário**. O texto já aparece na folha como vai ficar.

![Folha de escrever](manual-escrever.png)

| Botão               | O que faz                                                |
| ------------------- | -------------------------------------------------------- |
| **B** e _I_         | Negrito e itálico                                        |
| **H**               | Transforma a linha em subtítulo                          |
| Pontinhos e números | Lista comum e lista numerada                             |
| Aspas               | Citação. Para sair dela, aperte `Enter` numa linha vazia |
| Setas               | Desfazer e refazer                                       |
| Microfone           | **Falar em vez de digitar** (veja abaixo)                |
| Foto                | Coloca uma imagem onde está o cursor                     |
| Bolinha             | **Gravar um áudio** (veja abaixo)                        |

- **Fotos:** também dá para arrastar ou colar a imagem na folha. Ela é diminuída, e a localização gravada pelo celular é
  retirada.
- **Data:** mude ao lado, se quiser escrever sobre outro dia.
- **Guardar como:** **Página do diário** é o texto pronto. **Rascunho** é para terminar depois, e fica na lista
  **Rascunhos** até você editar e trocar para página.
- **Só para mim:** o texto fica de fora se um dia o blog for para a internet. Já vem ligado.
- **Salvar:** clique no botão ou aperte `Ctrl` + `S`. O botão é o que põe o texto no diário.
- **Se fechar sem salvar:** o blog guarda o que você escreve a cada poucos segundos. Ao voltar, o texto está lá, e você
  continua ou descarta.

- **Começar com um modelo:** ao lado da folha, escolha um modelo ("3 coisas boas", "Resumo da semana", "Dia de
  trabalho", "Como estou") e o começo do texto aparece na folha. Os modelos mudam em **Ajustes** › **Cada parte do diário** › **Ao escrever**.
  Com a folha em branco, três deles aparecem logo acima dela, num clique (no fim de semana, o resumo da semana vem
  primeiro). **Não mostrar mais** tira o convite neste aparelho.
- **Falar em vez de digitar:** clique no microfone e fale. No celular, abre a janela de voz do Android; no computador,
  funciona no Chrome e no Edge (o Firefox não tem). O que você falar entra onde está o cursor.
- **Gravar um áudio:** toque na bolinha, fale e toque de novo para parar (até 15 minutos). O áudio entra no texto com
  um tocador, guardado junto com as fotos. Na primeira vez, o navegador ou o celular pede para usar o microfone. No PDF e
  no Livro do ano, aparece só a linha **Áudio gravado**.
- **Trancar com senha extra:** marque **Só abre com uma senha extra** e escreva a senha duas vezes. O texto é cifrado
  antes de sair da tela e só abre com essa senha, até no seu diário. **Ela não fica guardada em lugar nenhum: se
  esquecer, o texto não abre mais.** O título, a data e os sentimentos continuam à vista, e dá para mudá-los sem abrir o
  texto. A **dica da senha** (opcional) aparece na hora de abrir: escreva algo que só você entenda. Para destrancar, abra com a senha, desmarque e salve.

Para mudar um texto, clique em **Editar** embaixo dele.

## Hábitos do dia

Em **Ajustes** › **Cada parte do diário** › **Hábitos do dia**, escreva seus hábitos, um por linha (por exemplo: "Beber 2 litros de água",
"Estudar 1 bloco"). Eles viram caixinhas no início do diário. Marque quando fizer: aparecem os **dias seguidos** e a
semana em tracinhos.

## Fotos

Em **Diário** › **Fotos**: todas as fotos que você pôs nos textos, mês a mês, das mais novas para as mais antigas.
Clicar numa foto abre o texto dela. Fotos de rascunhos e de textos trancados ficam de fora.

## Meu ano

Em **Diário** › **Meu ano**: um quadradinho por dia do ano. Em **Quanto escrevi**, quanto mais forte a cor, mais
palavras naquele dia. Em **Como me senti**, verde é dia bom, amarelo é no meio e vermelho é dia difícil, pelos
sentimentos marcados. Toque num dia colorido para abrir o texto.

## Ler o diário

- **Dia a dia:** as frases rápidas e o começo de cada página.
- **Páginas do diário:** os textos completos, um por vez, como num caderno. Escolha a página na lista ao lado ou vire com
  **Página anterior** e **Próxima página**.
- **Rascunhos:** o que ainda não está pronto.
- **Neste dia:** aparece no Dia a dia quando você escreveu algo há um mês, há 6 meses ou nesta data em outros anos.

![Páginas do diário](manual-paginas.png)

## Retrospectiva

Em **Diário**, **Retrospectiva** resume cada mês e cada ano: textos, livros, filmes, como você se sentiu e o que mais
ouviu. Ela se preenche sozinha. Cada ano também traz os **destaques**: em quantos dias você escreveu, a maior sequência de
dias seguidos, quantas palavras, o mês em que mais escreveu, as metas cumpridas e os preferidos do ano (favoritos e 5
estrelas). De 15 de dezembro a 31 de janeiro, um cartão no início do diário avisa que a retrospectiva do ano está pronta.

**Como me senti, mês a mês:** um gráfico com uma barra por mês. Cada dia em que você marcou sentimentos conta uma vez:
**bom** (azul, para a direita), **difícil** (vermelho, para a esquerda) ou **no meio** (cinza, no centro). Parar o
mouse numa barra mostra os números; **Ver em tabela** mostra tudo em números.

![Retrospectiva](manual-retrospectiva.png)

## Relatório do mês

Em **Ajustes**, **Relatório do mês** (ou pelo link no topo da Retrospectiva) mostra como foi o seu hábito no mês: em
quantos dias você escreveu, a maior sequência de dias seguidos, quantos textos e palavras, livros e filmes terminados,
tempo ouvindo, como você se sentiu e o dia da semana em que mais escreve. Cada número vem comparado com o mês anterior
(▲ subiu, ▼ desceu). Se houver uma meta de livros para o ano, ele diz se ela está em dia.

Com **Longe das redes sociais** ligado (veja abaixo), o relatório também mostra a média de tempo nas redes, o tempo que
você ganhou de volta, o que daria para fazer com ele (páginas de leitura, filmes) e em quantos dos dias com menos redes
você escreveu.

Nos primeiros 7 dias de cada mês, um aviso no canto lembra que o relatório do mês que passou está pronto; depois de
aberto, ele não aparece mais. Troque o mês na caixa do topo para ver os anteriores, e **Salvar como PDF** guarda o
relatório num arquivo.

## Longe das redes sociais

Em **Ajustes > Cada parte do diário**, aba **Diário**, ligue **Acompanhar o tempo nas redes sociais** e diga quanto tempo você
passava por dia nas redes antes (um chute serve; o celular mostra em **Bem-estar digital**). Aparece no início do
diário o campo **Tempo nas redes sociais hoje**: escreva os minutos e toque em **Anotar** (pode anotar de novo no mesmo
dia, que vale o último). Ali mesmo aparece quanto você ganhou nos últimos 7 dias; o Relatório do mês e a Retrospectiva
juntam tudo.

## Guardar livros, filmes e músicas

Funciona igual na Biblioteca, na Locadora e na Discoteca. Em cada parte há também o campo **Procurar**, no alto da lista:
escreva um pedaço do nome, do autor ou do artista e só fica o que combina (acentos e maiúsculas não importam).

1. Clique em **Adicionar** e escreva o nome.
2. Clique em **Procurar capa e informações** (na Discoteca, **Procurar na internet**) e escolha o certo.
3. Confira a prévia e clique em **Salvar**.

Não achou a capa? Use **Usar uma imagem minha como capa**, ou salve sem capa.

Clique em um item para vê-lo grande no topo da página (na estante, ele sai da prateleira e voa até lá). Ali você muda a
situação, marca como favorito, dá nota e comenta. Tudo é salvo na hora.

**Arrastar na estante:** na aba da estante, arraste um item de um nicho para outro para mudar a situação (por exemplo,
de "Quero ler" para "Lendo"). No celular, segure o item um instante antes de arrastar. A mudança é salva na hora.

![Um livro em destaque](livro.png)

- **Nota:** aparece no que você já leu ou já viu. Clicar de novo na mesma nota tira a nota.
- **Comentários:** cada um fica guardado com a data, e os antigos continuam lá.

### Biblioteca

A **Estante** é um móvel com um nicho para cada lista (Lendo agora, Quero ler, Já li e, se houver, Favoritos), com
as lombadas dos livros, uma plaquinha com o nome e um enfeite (planta, globo, pilha de livros...). Em "Lendo agora", até
2 livros ficam de frente; a partir de 3, todos ficam de lado. Livro sem capa ganha uma capa desenhada, com o nome e o
autor. O estilo da estante muda em **Cada parte do diário** › **Biblioteca** (veja [Cada parte do diário](#cada-parte-do-diário)).

![Estante](estante.png)

### Locadora

Nas séries que está assistindo, use **Próximo episódio** e **Próxima temporada** para marcar onde parou.

Em **Prateleiras**, os filmes e as séries ficam em caixinhas de DVD, com a nota num adesivo e o nome numa etiqueta
presa na tábua. Sem capa, a caixinha mostra o nome. O estilo muda em **Cada parte do diário** › **Locadora**.

### Discoteca

Guarda músicas, álbuns, artistas e podcasts. A setinha ao lado do botão de ouvir mostra os outros serviços. O preferido é
escolhido em **Cores e letras**.

Em **Estante**, os álbuns e as músicas ficam de frente nas prateleiras, com o disco aparecendo atrás da capa (passe o
mouse para ele sair um pouco). O primeiro de "Ouvindo agora" fica no toca-discos, girando; um toque nele (ou em
qualquer disco) mostra os detalhes no alto. Em **Cada parte do diário** › **Discoteca**, escolha o estilo da estante e entre
**discos de vinil** ou **CDs** (com um aparelho de CD).

### Fliperama

Os jogos que você quer jogar, está jogando e já zerou, com capa, nota e comentários. **Adicionar** › **Trazer do
computador** procura os jogos na pasta **Jogos** (uma pasta por videogame, como `SNES` ou `PS2`) e nas listas do
RetroArch, e busca as capas na Wikipédia. Você escolhe quais trazer.

Em **Estante**, os jogos ficam em caixas com a faixa do videogame em cima, e o primeiro de "Jogando" fica com o
cartucho encaixado num console. O estilo padrão é o **Quarto gamer**; muda em **Cada parte do diário** › **Fliperama**.

### Receitas

Foto, tempo de preparo, quanto rende, ingredientes (um por linha) e modo de preparo (um passo por linha). Quando fizer,
mude para **Já fiz**, dê a nota e conte como ficou.

Em **Prateleira**, as receitas ficam de pé como fichas, com a foto (ou uma toalha xadrez), o nome e o tempo, numa
parede de azulejo com potes de tempero e chaleira. O estilo muda em **Cada parte do diário** › **Receitas**.

### Mais em cada parte

- **Biblioteca:** **Página em que parei** (com a barra de quanto falta; na última página, o livro vai para "Já li") e
  **Frases que marquei**. **Adicionar** › **Trazer do Goodreads ou planilha** traz uma lista inteira de livros. No
  Goodreads: _My Books_ › _Import and export_ › _Export Library_. O Skoob não deixa baixar a lista; se você tiver os
  livros numa planilha, salve como CSV com a coluna **Título** (e, se quiser, **Autor**, **Status**, **Nota**).
- **Locadora:** **Onde assistir** (e o botão que procura no JustWatch), **Quero ver com**: a seção **Ver junto** junta
  o que você quer ver com cada pessoa. Nas séries que você está assistindo, aparece **Saiu episódio novo** quando sai
  um episódio depois do que você parou (o diário confere a cada 6 horas).
- **Discoteca:** **um trecho da letra** que marcou e **playlists** (escreva os nomes separados por vírgula; a seção
  **Playlists** junta tudo).
- **Web:** **etiquetas** (separadas por vírgula, com a seção **Etiquetas**) e o aviso dos links **esquecidos há mais de
  um mês** em "Ver depois".

## Estudos

Para concurso e faculdade. Adicione as **matérias** (com os assuntos, um por linha, e uma meta de horas por semana, se
quiser) e as **provas** (com a data).

- **Estudar agora:** escolha a matéria e o assunto, escolha um bloco de **15, 25 ou 45 minutos** e clique em
  **Começar**. Blocos curtos ajudam a manter o foco. No fim, toca um aviso e os minutos já vão para **Anotar o que
  fiz**: ponha as questões e os acertos e clique em **Guardar**. Pode também só anotar, sem o relógio.
- **Revisões:** ao estudar um assunto, as revisões dele entram sozinhas para **amanhã, daqui a 7 e a 30 dias**. As do
  dia aparecem em **Revisar hoje**; clique em **Revisei** ao fazer.
- **Na agenda:** cada prova tem **Pôr na agenda do Google**, que abre o Google Agenda com o evento pronto. Em
  **Próximas revisões**, **Levar para a agenda** baixa um arquivo com as revisões e as provas: no Google Agenda,
  **Configurações** › **Importar e exportar** › **Importar**; no celular, abra o arquivo e escolha a agenda. Importar de
  novo atualiza, sem repetir. O diário não fica aberto na internet, então a agenda não se atualiza sozinha.
- **Cartões de revisão:** em cada matéria, **Criar cartões** guarda perguntas e respostas (uma de cada vez, ou
  várias coladas de uma vez, uma por linha, com a pergunta e a resposta separadas por `|`). Em **Revisar hoje**,
  **Revisar os cartões** mostra a pergunta; toque em **Mostrar resposta** e diga como foi: **Errei** (volta amanhã),
  **Acertei** (volta mais tarde: 1, 2, 4, 8... dias) ou **Fácil** (volta bem mais tarde). O lembrete de Estudos conta
  os cartões do dia.
- **Minha rotina** (ao lado de **Revisar hoje**): diga em que dias você estuda. Marque os **dias da semana**, use uma
  **escala que se repete** (por exemplo, 1 dia de estudo e 1 sem, para quem trabalha em turnos) e anote **pausas**
  com data (férias, viagens). Uma revisão que cairia num dia sem estudo espera o próximo dia de estudo, e o lembrete
  não cobra nada nos dias livres. O quadro mostra os próximos 21 dias. A contagem da prova continua todo dia.
- **Contagem até a prova:** a próxima prova aparece em destaque, com os dias que faltam, e também no topo do diário.
- Cada matéria mostra as horas da semana e do total, a porcentagem de acertos e a meta da semana.
- **Mesa de estudo:** a aba mostra tudo de uma vez, como numa mesa: um caderno para cada matéria (com a fita da meta da
  semana), a folhinha com os dias até a prova, a pilha de revisões de hoje e a caneca com as horas da semana. Tocar em
  cada coisa leva à lista dela.

## Ouvir podcasts

Abra o podcast na Discoteca e clique em um episódio. A barra do tocador aparece embaixo.

![Tocador com a lista de episódios](manual-podcast.png)

- **−15 e +30:** voltam 15 segundos e avançam 30.
- **1x:** muda a velocidade, até 2x.
- **Círculo ao lado do episódio:** marca o que você já ouviu. Ele se marca sozinho no fim.
- **Buscar episódios novos:** atualiza a lista.

**O som continua** enquanto você usa as outras partes do blog. Ele para se você recarregar a página ou fechar a aba.
Episódios longos voltam de onde pararam.

## Metas

As metas são todas suas: nenhuma é obrigatória. Clique em **Adicionar meta**, dê um nome, escolha um ícone (um emoji,
se quiser) e o jeito de acompanhar:

- **Só anotações:** você muda a situação e anota cada avanço, com a data.
- **Contador:** para km, horas, reais, páginas, o que for. Diga quanto quer alcançar e, na página da meta, use **+1**,
  **−1** ou **Outro valor** para somar (um número negativo tira).
- **Lista de etapas:** escreva uma etapa por linha (Módulo 1, Módulo 2...) e vá marcando na página da meta.
- **Conta sozinho:** conta o que já está no diário: livros em **Já li** (pela data em **Terminei em**), filmes e séries
  em **Já vi**, textos escritos ou dias em que escreveu. Conta a partir do **Começo**; se ficar vazio, desde 1º de
  janeiro do ano do prazo.

Com **Começo** e **Prazo**, a meta mostra o ritmo: se está em dia ou quanto falta para ficar. Ao chegar no alvo (ou marcar
todas as etapas), ela vai sozinha para **Concluídas**. Marque **Mostrar no topo do diário** para ela aparecer no alto da
página inicial (até duas). Se não tiver ideia por onde começar, a página Metas tem **Ideias de metas prontas**: um
clique abre o formulário já preenchido, e dá para mudar tudo antes de salvar.

Cada meta com números mostra um **gráfico** de como andou, mês a mês (ou semana a semana, nas curtas). Em **Me lembrar
desta meta**, escolha **todo dia** ou **toda segunda-feira**: o aviso chega no horário dos **Lembretes** (Ajustes ›
Lembretes, avisos e dicas, com **Metas** ligado), no computador e no celular, com quanto falta.

A antiga meta de leitura virou uma meta comum: dá para mudar, pausar ou apagar como qualquer outra.

**Quadro:** a aba mostra as metas como bilhetes presos num quadro de cortiça. Amarelo é em andamento, azul é ainda não
comecei, rosa é pausada e verde (com o carimbo "Feito!") é concluída. Toque num bilhete para abrir a meta.

## Web

Guarda vídeos, posts e páginas para ver depois.

1. Copie o link e cole em **Guardar um link**.
2. Clique em **Guardar**. O blog procura o título e a imagem.
3. Clique em **Ver aqui** para abrir.

![Página Web](manual-web.png)

YouTube, Instagram, Reddit, TikTok, X, Vimeo e Spotify abrem dentro do blog. Os outros sites abrem em outra aba. O site só
é carregado depois do clique, e posts de contas privadas ou apagados não aparecem.

Em **De onde veio**, escolha uma fonte, como YouTube ou Reddit, para ver só os links dela. Funciona junto com as listas:
**Favoritos** e **YouTube**, por exemplo, mostra só os vídeos favoritos de lá. **Todas** volta ao normal.

**Mural:** a aba mostra os links como recortes colados com fita na parede. Toque num recorte para abrir.

## Buscar

Escreva no campo **Buscar em tudo**, no alto (ou aperte **Ctrl + K**), uma ou mais palavras, com ou sem acento, e
aperte Enter. No celular, toque na lupa. A busca olha textos, livros, filmes, músicas,
metas, links, comentários e episódios.

## Ajustes

**Ajustes**, no alto à direita, mostra tudo o que dá para mudar. No alto ficam os quatro mais usados (**Cores e letras**,
**Cada parte do diário**, **Lembretes** e **Cópia de segurança**); embaixo, cinco grupos: **Visual do diário**,
**Lembretes e celular**, **Segurança e cópias**, **Relatórios e exportar** e **Ajuda**. Não achou? Escreva no campo de
busca (por exemplo “estante”, “tema escuro” ou “senha”): além das páginas, aparece **Direto ao ponto**, que leva ao
lugar exato do ajuste. **Enter** abre o primeiro resultado. No computador, **Ctrl + ,** abre os Ajustes já na busca,
de qualquer página. A busca do diário (**Buscar**) também mostra os ajustes que combinam.

**Desfazer:** depois de salvar em **Cores e letras**, **Cada parte do diário**, **Lembretes** ou **Minha rotina**,
aparece "Salvo. **Desfazer**" no canto por um minuto. Um clique volta tudo como estava antes.

## Cores e letras

Em **Ajustes > Cores e letras** (antes chamado Aparência) fica o visual do diário inteiro: as cores, as letras e o
desenho da página, separados em **abas**. No alto, a troca leva para **Cada parte do diário**. Ao lado há uma
**prévia** que muda na hora, e embaixo, sempre à vista, a barra com **Salvar** e **Desfazer** (ela avisa quando há
mudanças ainda não salvas).

- **Cores:** claro, escuro, igual ao computador ou **claro de dia, escuro à noite** (com as horas que você escolher), e
  31 paletas em três grupos. As **claras** ligam o modo claro, as **profundas** (Noite, Aurora, Musgo, Neon e Carvão)
  ligam o escuro, e as **vivas** servem para os dois. Em **Montar a minha paleta**, escolha três cores: a principal, a
  segunda (o degradê do topo) e a dos botões. Em **Datas especiais**, o topo ganha um enfeite no Natal, no ano novo, no
  carnaval, na Páscoa, no São João e no seu aniversário.
- **Letras:** sete estilos de letra, cada um mostrado com a própria letra, o tamanho e o espaço entre as linhas.
- **Página:** largura, cantos arredondados ou retos, fundo (liso, pontinhos, linhas de caderno ou quadriculado) e menos
  animações.
- **Topo:** o nome do diário e a frase de abertura, o fundo do topo (degradê, uma cor só, listras ou **uma foto sua**,
  que fica um pouco escurecida para o nome continuar legível), o que aparece nele
  (livro, série, músicas e metas) e o modelo dos cartões: **Cartões iguais** (todos do mesmo tamanho, com os nomes
  alinhados) ou **Capas soltas** (cada capa no seu formato, como um mural).
- **Partes e dicas:** as partes do diário que você usa, quando aparecem as dicas e onde ouvir música.

**Modo leitura:** ao abrir um texto, o botão **Modo leitura** deixa só o texto na tela, com letra maior e fundo de
papel. O diário lembra a escolha neste aparelho.

**Ouvir:** ao lado, **Ouvir** lê o texto em voz alta (**Parar** interrompe). No celular usa a voz do Android; no
computador, a voz em português do navegador. Se o aparelho não tiver nenhuma voz em português, o botão não aparece.

Desligar Biblioteca, Locadora, Discoteca, Fliperama, Receitas, Estudos, Metas ou Web tira a parte do menu (e o cartão dela do topo). Nada do que foi
guardado nela é apagado: ligue de novo e tudo volta.

## Cada parte do diário

Em **Ajustes > Cada parte do diário** (antes chamado Personalizar), na aba **Diário**, ficam as escolhas só dos textos do diário. A prévia no alto da página muda na
hora.

- **Folha e letra:** o papel das páginas (liso, pautado como caderno, quadriculado, pontilhado ou envelhecido), uma
  letra só para os textos e o tamanho do texto.
- **Ao escrever:** a pergunta e o texto de apoio do “Como foi hoje?”, se um texto novo começa como página ou rascunho e
  como “Só para mim”, uma meta de palavras por texto (a contagem embaixo da folha mostra “120 de 300 palavras”) e as
  **ideias para escrever**: uma por dia na folha em branco, com o botão **Outra ideia**. A lista de ideias é sua: mude,
  tire ou acrescente, uma por linha.
- **Modo foco:** o botão de quatro cantos na barra da folha deixa só o texto na tela (a tecla Esc sai). Dá para abrir
  sempre no modo foco.
- **Sentimentos:** a sua própria lista, um por linha, com emoji se quiser (“😌 Calma”), na ordem que escolher ou com os
  mais usados primeiro. Vale também para os comentários. Vazia, usa a lista pronta.
- **O começo do diário:** escolha o que aparece antes dos textos (Como foi hoje?, Hábitos de hoje, Tempo nas redes
  sociais, Retrospectiva do ano e Neste dia) e em que ordem: marque ou desmarque cada um e use as setas ↑ e ↓.
- **Como o diário aparece:** textos inteiros ou em resumo no Dia a dia, mais novos ou mais antigos primeiro e a data com
  o número grande ou numa linha só.

**Voltar tudo ao padrão** desfaz todas essas escolhas (pede um segundo clique).

### As outras partes

No alto de **Cada parte do diário** há uma aba para cada parte ligada: **Biblioteca, Locadora, Discoteca, Metas e Web**. Em
cada uma dá para:

- **Mudar os nomes:** o nome no menu (por exemplo, “Biblioteca” vira “Estante”) e o de cada seção (“Lendo agora” vira
  “Na cabeceira”). Em branco, fica o nome de sempre.
- **Escolher a ordem:** os adicionados por último, os primeiros, pelo nome, pelo autor ou artista, pela nota, pela data
  em que terminou, pelo ano, pelo quanto gosta (Discoteca) ou pelo prazo e pelo quanto já andou (Metas).
- **Tamanho das capas:** médias, pequenas (cabem mais) ou grandes.
- **Estilo da estante** (Biblioteca, Locadora, Discoteca, Fliperama e Receitas). No alto aparece a **sua estante de
  verdade**, com os seus itens, e ela muda na hora em que você toca num estilo. Primeiro vêm os **feitos para aquela
  parte**:
  - Biblioteca: **Sebo de esquina** (o padrão) e **Nórdica**;
  - Locadora: **Cinema de rua** (o padrão) e **Locadora anos 90**;
  - Discoteca: **Loja de discos** (o padrão) e **Sala anos 70**;
  - Fliperama: **Quarto gamer** (o padrão) e **Pixel**;
  - Receitas: **Cozinha da vó** (o padrão) e **Cafeteria**.

  Depois, os **outros estilos**, que servem para qualquer parte: madeira clara, madeira escura, biblioteca antiga,
  branca e moderna, colorida, tijolo e ferro, cozinha, vitrine iluminada e neon. Na Discoteca, também **vinil ou CD**.

- **O que mostrar:** o nome embaixo das capas, as notas e os favoritos; na Web, a faixa “De onde veio”; nas Metas, o
  ritmo e as ideias de metas prontas.

**Voltar ao padrão** desfaz as escolhas só daquela parte.

## Primeiros passos

Logo depois de criar um perfil, o diário pede só três coisas: o **nome** do diário, **o que mais você quer guardar**
(Biblioteca, Locadora, Estudos, Metas...; o Diário fica sempre) e as **cores** (a tela muda na hora). Marque só o que
vai usar agora: o menu fica mais simples. **Só o diário** desmarca tudo e **Tudo** marca tudo. **Pular** deixa como
veio.

O resto ele pergunta aos poucos: na **primeira vez** que você abre cada parte, aparece um cartão com uma ou duas
perguntas daquela parte. Por exemplo, a meta de leitura na Biblioteca, onde você ouve música na Discoteca, a prova e as
matérias em Estudos e os hábitos no início do diário. Responda e clique em **Pronto**, ou:

- **Agora não:** o cartão some e a parte fica como veio;
- **Não vou usar:** a parte sai do menu (dá para ligar de novo em **Ajustes** › **Cores e letras** › **Menu e dicas**).

O cartão também some sozinho quando a parte já tem alguma coisa guardada. Todas as escolhas continuam em **Ajustes**.

![Cores e letras](aparencia.png)

## Apaguei sem querer

Em **Ajustes**, abra a **Lixeira** e clique em **Restaurar**. Ela guarda textos, itens e comentários, só neste
computador.

## Cópia de segurança

Todo dia o diário guarda uma cópia das anotações, capas e fotos no próprio computador, e ficam as dos últimos 7 dias. Em
**Ajustes**, **Cópia de segurança**, clique em **Voltar para esta** numa delas para o diário ficar como estava naquele
dia. O que havia antes não se perde: vira mais uma cópia na lista, "antes de restaurar". Isso vale para todos os perfis,
no Linux e no Windows.

No perfil principal, no Linux, há também a cópia no GitHub, feita sozinha uma vez por dia. Para saber mais, veja
[Cópia de segurança](4-copia-de-seguranca.md).

## Levar o diário

Em **Ajustes**, **Levar o diário** junta as três maneiras de ter o diário em outro lugar:

1. **Pela nuvem, sempre igual:** a [sincronização](#sincronização-entre-computadores), que deixa todos os computadores
   iguais sozinha.
2. **Online, de outro aparelho:** o celular ou outro computador abre o diário de longe (veja
   [Celular e outros computadores](#celular-e-outros-computadores)). Só no Linux, no perfil principal.
3. **Por arquivo trancado:** um arquivo `.meudiario` com o diário inteiro (textos, livros, filmes, músicas, metas,
   links, capas e fotos).

**Exportar:** escreva o seu nome de entrada e a sua senha e clique em **Exportar o diário**. Aparece um **código de
segurança**, como `CL4G-PL9X-XHG3-D9NC`. **Anote o código na hora**, longe do arquivo: ele não aparece de novo e, sem
ele, o arquivo não abre. Depois escolha para onde vai o arquivo, nos 10 minutos seguintes:

- **Baixar para este computador**;
- **Guardar na nuvem**, na pasta `MeuDiario/exportacoes` (com a sincronização ligada);
- **Mandar para o seu e-mail** de recuperação (se este computador envia e-mails; até 18 MB). O código nunca vai no
  e-mail.

**Importar:** na mesma tela, escolha o arquivo (do computador ou da nuvem) e escreva o nome de entrada, a senha **de
quando exportou** e o código de segurança. O diário deste perfil é trocado pelo do arquivo; o que havia antes fica em
**Cópia de segurança**, como "antes de importar", para voltar se precisar.

**Segurança:** o arquivo é trancado com AES-256, por uma chave feita do nome, da senha e do código juntos. Faltando
qualquer um dos três, ou se alguém mexer no arquivo, ele não abre. Depois de 10 tentativas erradas, o diário espera 15
minutos.

## Livro do ano

Em **Ajustes**, **Livro do ano** (ou o link em cada ano da **Retrospectiva**) junta o ano inteiro num livrinho: capa
com o ano, **o ano em números** (dias escritos, palavras, livros, filmes, metas e o que mais sentiu), cada mês com as
frases do Dia a dia e as Páginas do diário (com as fotos) e, no fim, os livros lidos, os filmes vistos e as metas
cumpridas. Escolha o ano, clique em **Montar o livro** e depois em **Salvar como PDF**. Textos trancados e rascunhos
ficam de fora.

## Exportar para PDF

Em **Ajustes**, **Exportar para PDF**, escolha os meses e clique em **Mostrar os textos**. Depois, clique em **Salvar
como PDF** e, na janela que abrir, escolha **Salvar como PDF** em "Destino". Sai um livrinho com os textos do período,
do mais antigo para o mais novo, sem o menu nem as cores da tela. Rascunhos só entram se você marcar **Incluir
rascunhos**.

## Lembretes, avisos e dicas

Em **Ajustes**, **Lembretes, avisos e dicas** junta tudo o que o diário avisa ou sugere, com um interruptor para cada
coisa. Ligue só o que ajuda você.

**Lembretes** (no Linux e no aplicativo Android; valem para aquele aparelho): um aviso por dia, no horário que você
escolher, na tela do computador ou nas notificações do celular. Clicar (ou tocar) nele abre o diário. Em **Lembrar
de**, escolha:

- **Escrever:** o "Como foi hoje?", só se o dia ainda não tiver nada escrito;
- **Estudos:** as revisões do dia (com as atrasadas) e a contagem da prova: aos 60, 30 e 15 dias e, na última semana,
  todo dia. Tocar no aviso abre os Estudos. No celular funciona mesmo sem abrir o diário por vários dias;
- **Metas:** as metas com **Me lembrar** (escolhido em cada meta);
- **Resumo da semana:** no domingo, quantos dias você escreveu, como se sentiu, quanto estudou e o que terminou.
  Tocar abre **Ajustes** › **Resumo da semana**, que mostra a semana atual e as anteriores.

**Desligar tudo** para os lembretes; **Testar agora** mostra como é. No celular, na primeira vez o Android pergunta se
o Meu Diário pode mostrar notificações: toque em **Permitir**. O aviso continua valendo depois de desligar e ligar o
celular; para poupar bateria, o Android pode atrasá-lo alguns minutos.

**Avisos na tela** (valem em todos os aparelhos): versão nova, Novidades depois de atualizar, relatório do mês,
problema na sincronização e o cartão da retrospectiva do ano.

**Dicas** (também em todos os aparelhos): as dicas no canto da tela (**Sempre**, **Ao abrir** ou **Nunca**), as
perguntas da primeira vez em cada parte e o convite de modelos ao escrever. Os botões **Não mostrar mais** desses
cartões desligam aqui, e é aqui que eles voltam.

## Perfis

Cada pessoa tem um diário só dela, com nome e senha. O primeiro perfil criado é o principal e fica com o diário que já
existia.

**Para outra pessoa entrar:**

1. Em **Ajustes**, **Meu perfil**, veja o código de convite.
2. A pessoa abre o blog neste computador, clica em **Criar um perfil** e usa o código. Se você estiver dentro, saia antes
   em **Meu perfil**, **Sair deste perfil**.

O blog lembra quem entrou por 90 dias. Em um computador usado por mais gente, use **Sair sozinho**, em **Meu perfil**:
escolha um tempo (de 15 minutos a 4 horas) e, se o diário ficar esse tempo sem ninguém mexer, ele fecha e pede a senha de
novo. Música tocando conta como uso. Essa escolha vale só para o computador onde foi feita.

**Esqueceu a senha?** Na tela de entrar, clique em **Esqueci a senha**. Um código de 6 números chega no seu e-mail de
recuperação; com ele, você cria uma senha nova. Os aparelhos que estavam dentro precisam entrar de novo. Para isso
funcionar, uma vez em cada computador:

1. Em **Ajustes**, **Meu perfil**, escreva o seu **e-mail de recuperação**.
2. No mesmo lugar, em **Envio dos e-mails**, ligue o envio com um Gmail e uma **senha de app**, criada em
   myaccount.google.com/apppasswords. A conta precisa ter a verificação em duas etapas ligada. Essa senha fica só neste
   computador.

Sem e-mail, há dois caminhos: trocar a senha em outro computador sincronizado, ou rodar
`npm run nova-senha -- "Nome"` na pasta do blog, no Linux.

**O que a senha protege:** quem abre o blog. As anotações continuam sendo arquivos comuns, então quem usa a sua conta
deste computador consegue abrir a pasta delas.

O lembrete, o acesso pelo celular, a sincronização e a cópia no GitHub são do perfil principal. Os diários das outras
pessoas ficam na pasta `pessoas` e **não vão** para o GitHub nem para a nuvem.

## Sincronização entre computadores

Deixa o seu diário igual neste computador e em outros, como um PC com Windows, por uma pasta na nuvem. Cada computador
guarda uma cópia inteira e funciona sem internet; quando ela volta, eles se acertam sozinhos, a cada 5 minutos e logo
depois de salvar. Se a mesma coisa mudou nos dois, fica a mudança mais nova. O que um apaga vai para a **Lixeira** do
outro, de onde dá para trazer de volta.

**Ligar neste computador:** em **Ajustes**, **Sincronização**, digite a sua senha e clique em **Conectar OneDrive**,
**Conectar Google Drive** ou **Conectar Dropbox**. Abre uma aba do próprio serviço: entre na sua conta, clique em
**Permitir** e volte ao diário, que termina sozinho. No Google Drive, o diário só enxerga a pasta que ele mesmo criou.
Quem já tem o OneDrive ou o Google Drive instalado no computador também pode usar **Usar uma pasta deste computador**.

**Instalar no Windows:**

1. Neste computador, rode `./app/windows/montar-pacote.sh` na pasta do blog. Ele cria
   `dist/MeuDiario-Instalador.exe` (precisa do NSIS: `sudo apt install nsis`).
2. Leve o arquivo para o Windows (pelo OneDrive, pendrive ou e-mail) e dê dois cliques. Se o Windows avisar que protegeu o
   computador, clique em **Mais informações** e **Executar assim mesmo**: o aviso aparece porque o instalador não tem
   assinatura paga. Não precisa de administrador nem do Tailscale.
3. Na primeira tela do diário, clique em **Trazer o meu diário**, escreva o seu nome e senha e conecte a mesma nuvem.
   Antes, ligue a sincronização no computador principal: se a nuvem ainda estiver vazia, o Windows avisa "Conectado ✔,
   mas ainda não há nenhum diário lá". Ligue lá, espere aparecer "Última sincronia" e clique em **Tentar de novo**.
   **Sem sincronização:** na mesma tela, **Trazer de um arquivo exportado** abre um arquivo .meudiario (feito em
   **Levar o diário**, no outro computador) com o nome, a senha e o código de segurança. Esse jeito não fica
   sincronizado: é uma cópia daquele momento.

O ícone **Meu Diário** fica na área de trabalho e no menu Iniciar, e o diário liga junto com o Windows.

**Atualizar o Windows:** com a sincronização ligada, basta gerar o instalador novo aqui no Linux
(`./app/windows/montar-pacote.sh`). Ele vai sozinho para a nuvem, trancado com a sua senha, e chega ao Windows. Veja
[Atualizações e versões](#atualizações-e-versões). Sem sincronização, rode o instalador novo por cima: as anotações
ficam.

**Segurança:** tudo vai para a nuvem trancado com a sua senha (AES-256). A permissão da nuvem fica guardada só neste
computador; para cortá-la, desligue a sincronização e tire o acesso do "rclone" na página da sua conta Microsoft, Google
ou Dropbox. Quem abrir a pasta da nuvem sem ela não lê nada,
e o que for mexido lá sem a senha é recusado. A senha é a mesma em todos os computadores: trocou num, os outros pedem a
nova. Não apague nem mexa na pasta `MeuDiario` da nuvem.

## Aplicativo no celular (Android)

O aplicativo **Meu Diário** guarda o diário inteiro dentro do celular. Ele funciona sem internet e com o computador
desligado e se acerta com os computadores pela mesma nuvem da [sincronização](#sincronização-entre-computadores). É o
mesmo diário, com as mesmas telas. Só para Android: o iPhone exige um Mac e uma conta paga da Apple.

**Instalar:**

1. O jeito mais fácil: no computador, abra **Ajustes › Celular** e aponte a câmera do celular para o **QR code** de
   "Instalar o aplicativo no celular": ele baixa o aplicativo mais novo. Ou leve o arquivo **MeuDiario-…A.apk** para o
   celular (pelo OneDrive, cabo USB ou e-mail) e toque nele.
2. O Android pede para **permitir a instalação de apps desta fonte** (do OneDrive, do navegador ou dos Arquivos). Permita
   e toque em **Instalar**. Se o Play Protect avisar que não conhece o aplicativo, toque em **Mais detalhes** e
   **Instalar mesmo assim**: o aviso aparece porque o aplicativo não está na Play Store.
3. Abra o **Meu Diário**. Na primeira vez ele demora um pouco, preparando o programa.
4. Na primeira tela, toque em **Trazer pela nuvem**, escreva o seu nome e senha e toque em **Conectar OneDrive** (ou a
   nuvem que você usa). O navegador do celular abre a página da conta: entre, toque em **Permitir** e volte ao Meu
   Diário, que termina sozinho. Antes, a sincronização precisa estar ligada no computador principal.
   **Sem sincronização:** **Trazer de um arquivo exportado** abre um arquivo .meudiario, como no Windows.

**No dia a dia:** abra pelo ícone. A sincronização acontece ao abrir, a cada 5 minutos e logo depois de salvar. Enquanto o
aplicativo está aberto, aparece o aviso **Meu Diário está aberto** (o Android exige esse aviso para o diário continuar
ligado). Depois de 30 minutos fora da tela, ele desliga sozinho para poupar a bateria e liga de novo quando você volta.
Para fechar na hora, tire o aplicativo da lista de recentes.

- **Fotos:** o botão de foto abre a galeria do celular.
- **Baixar:** o arquivo exportado vai para a pasta **Downloads**.
- **PDF:** **Salvar em PDF** abre a impressão do Android; escolha **Salvar como PDF**.
- **Links de fora** (livros, filmes, a página da nuvem) abrem no navegador do celular.
- **Widget "Como foi hoje?":** segure um espaço vazio da tela inicial, toque em **Widgets**, procure **Meu Diário** e
  arraste o widget para a tela. Ele mostra se hoje já tem texto e há quantos dias seguidos você escreve. **Uma frase**
  abre o diário já no campo do “Como foi hoje?”; **Página** abre a folha de escrever. Dá para aumentar ou diminuir.
- **Atalhos:** segure o ícone do Meu Diário para ver **Escrever** e **Estudar**. Dá para arrastar um atalho para a tela
  inicial.
- **Falar:** o microfone na folha de escrever usa o reconhecimento de voz do Android.
- **Compartilhar com o diário:** em outro aplicativo (navegador, galeria, notas), toque em **Compartilhar** e escolha
  **Meu Diário**. Um link abre um item novo do **Web**, já preenchido; um texto ou fotos abrem uma folha nova com eles.
- **Trancar o aplicativo:** em **Ajustes** › **Trancar o aplicativo**, ligue a trava para o diário pedir a sua digital
  (ou o PIN do celular) ao abrir e quando você volta depois de mais de um minuto fora. Para ligar, o celular precisa ter
  digital, PIN ou senha. Na lista de aplicativos abertos, a tela do diário fica escondida.

**Atualizar:** a versão nova chega sozinha pela nuvem (o computador principal publica, trancada com a sua senha) ou pelo
GitHub (veja [Atualizações e versões](#atualizações-e-versões)). Em **Ajustes > Atualizações e versões** aparece
**Atualizar agora**: toque e depois em **Atualizar**. Na primeira vez, o Android pede para permitir que o Meu Diário
instale aplicativos: toque em **Configurações**, ligue a permissão e volte. Também dá para instalar o arquivo novo por
cima, como na instalação. O diário guardado no celular continua igual. A versão do celular tem um **A** no fim (0.31A).

**Segurança:** o diário fica na área particular do aplicativo, que os outros aplicativos não abrem, e o celular só o
mostra depois do seu nome e senha. Tudo o que vai para a nuvem continua trancado com a sua senha. Desinstalar o
aplicativo apaga o diário do celular; o que já foi para a nuvem continua lá.

## Celular e outros computadores

Para ter o diário **guardado no celular**, use o [aplicativo](#aplicativo-no-celular-android). Este outro jeito não
guarda nada no aparelho: o celular, ou um computador com Windows, abre o diário deste computador de longe, por um
caminho privado do Tailscale.

1. Instale o **Tailscale** neste computador e no outro aparelho, com a mesma conta.
2. Neste computador, abra **Ajustes** e **Celular e outros PCs**. Clique em **Ligar o acesso**.
3. No celular, com o Tailscale ligado, aponte a câmera para o **QR code** que aparece (ou digite o endereço embaixo
   dele) e entre com o seu nome e senha.
4. Para virar aplicativo, com ícone próprio:
   - **Android:** no Chrome, toque nos três pontos e em **Instalar app**.
   - **iPhone:** no Safari, toque em **Compartilhar** e em **Adicionar à Tela de Início**.
   - **Windows:** no Edge ou no Chrome, clique no ícone de instalar, no fim da barra de endereço. O Meu Diário vai para o
     menu Iniciar.

Este computador precisa estar ligado. Se ele estiver desligado, ou o Tailscale desconectado, o aplicativo mostra o aviso
**O diário não respondeu**. Nada fica aberto na internet, e o aparelho não guarda cópia do que você escreveu. Algumas
redes, como as de empresas, bloqueiam o Tailscale.

## Dicas

Uma dica pequena aparece no canto de baixo e some sozinha. Clique nela para ver o trecho do manual que explica aquilo.
Em **Ajustes**, **Cores e letras**, **Dicas no canto da tela** (ou no **Ajustar** da própria dica), você escolhe:

- **O tempo todo:** uma dica de vez em quando, enquanto você usa;
- **Só ao abrir:** uma dica quando você abre o diário, e pronto;
- **Não mostrar:** nenhuma dica. Os avisos importantes (atualização, sincronização, relatório) continuam.

O **×** fecha as dicas só até você fechar o diário.

## Novidades

Depois de cada atualização, ao abrir o diário, aparece a janela **Novidades** com o que mudou, com imagens e animações.
Clique em **Começar a usar** e ela não aparece mais até a próxima versão. Para ver de novo, ou ver as versões
anteriores: **Ajustes** › **Novidades**.

Quando há versão nova, o aviso no canto tem o botão **Ver o que mudou**: ele mostra as Novidades da versão antes de você
atualizar.

## Atualizações e versões

No Windows e no celular, as versões novas chegam de dois jeitos: pela [sincronização](#sincronização-entre-computadores),
quando o computador principal manda, e direto da página de versões do Meu Diário no GitHub, mesmo com o computador
principal desligado. Antes de guardar uma versão vinda do GitHub, o diário confere a **assinatura** dela: um arquivo
alterado ou de outra pessoa é recusado.

- **No Windows**, a versão nova é baixada sozinha e fica pronta para **Atualizar agora**.
- **No celular**, o aviso diz que saiu uma versão nova. Toque em **Atualizar** e em **Baixar e atualizar**. Quando
  terminar, toque em **Atualizar agora**. Quase sempre a atualização é **leve** (uns 12 MB, só o programa do diário):
  o diário fecha por alguns segundos, troca o programa e abre de novo, sem instalar nada. Se a versão nova não abrir,
  o aplicativo volta sozinho para a anterior. Quando a versão muda também a base do aplicativo (notificações, voz,
  permissões), vem o aplicativo inteiro (uns 70 MB: sem Wi-Fi, ele usa o seu pacote de dados) e o Android pede para
  confirmar a instalação. Em **Como atualizar**, escolha **Automático** para o celular baixar sozinho no Wi-Fi: a
  atualização leve entra da próxima vez que o diário abrir.

No Windows, em **Ajustes**, **Atualizações e versões**, você escolhe **como procurar versões novas**:

- **Automático:** instala sozinho a versão mais nova quando o diário fica 15 minutos parado (música tocando conta como
  uso, então ele não interrompe);
- **Perguntar antes** (o padrão): aparece no canto o aviso **Atualizar agora**;
- **Só quando eu mandar:** nada aparece; clique em **Procurar atualizações agora** quando quiser.

Em **Qual versão usar** ficam a versão em uso e as 3 mais novas guardadas no computador. **Usar esta versão** troca para
qualquer uma delas, mais nova ou mais antiga: a janela fecha e abre de novo. Voltar para uma mais antiga **fixa** o
diário nela, para a mais nova não voltar sozinha. **Usar só esta** fixa a versão atual, e **Voltar a receber versões
novas** libera.

Nenhuma troca de versão apaga as anotações: o instalador só troca o programa, e antes de cada troca o diário guarda uma
cópia em **Cópia de segurança** ("antes de atualizar"). No Linux, a tela mostra só a versão em uso, porque as versões
nascem neste computador.

## Qual versão eu tenho?

A versão aparece no topo do **Manual**. A principal tem o número puro, como **Meu Diário 0.11**. No Windows, que é a
versão de teste, ela leva um **W** no fim: **Meu Diário 0.11W**. Para baixar o instalador do Windows, abra a página
**Releases** do projeto no GitHub e baixe o arquivo
`MeuDiario-<versão>W-Instalador.exe` da versão mais nova.

## Ajustes

O botão **Ajustes**, no canto do menu, mostra tudo em grupos: **Conta e aparência**, **Meus dados**, **Proteção**,
**Avisos e acesso** e **Sistema e ajuda**. **Todos os ajustes**, no fim da lista, abre uma página com cada item e uma frase
explicando o que ele faz. O que só existe no perfil principal, ou só no Linux, aparece apenas onde funciona.

## Avisos no canto

Quando algo precisa da sua atenção, um aviso fica no canto de baixo, sem sumir sozinho: **a sincronização não está
funcionando** (clique para ver o motivo), **a versão nova está pronta** (no Windows) ou **o relatório do mês que passou
está pronto** (na primeira semana do mês). O **×** fecha o aviso até a
próxima vez que você abrir o diário.

## Algo deu errado

**Cada item é único.** Em todas as partes (Biblioteca, Locadora, Discoteca, Fliperama, Receitas, Web, Metas e Estudos) e nos hábitos do dia, nada fica guardado duas vezes: se você adicionar
de novo algo que já está na lista (o mesmo nome e, quando os dois têm, o mesmo ano e autor), o diário junta com o que
existe e avisa "Já estava na sua lista". Mudar de prateleira só move o item. Se um repetido chegar de outro aparelho pela
sincronização, ou tiver ficado de uma versão antiga, ele vira um só sozinho, com a situação mais adiantada (por exemplo
"Já vi") e todas as anotações (numa meta, fica o maior "quanto já fiz"; numa matéria, todas as horas estudadas). A cópia que sai vai para a lixeira. Os textos do Diário ficam de fora: dois textos com o mesmo título são textos diferentes. Uma prova e uma matéria com o mesmo nome também são coisas diferentes.

Encontrou um defeito ou teve uma ideia? **Ajustes › Contar um problema ou dar uma ideia** abre um formulário curto, em
português, no GitHub (é preciso uma conta lá, grátis), já com a sua versão. Não cole textos do diário: o que vai para lá
é público.

| O que aconteceu                       | O que fazer                                                                                            |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Esqueci a senha                       | Na tela de entrar, clique em **Esqueci a senha**. Sem e-mail: `npm run nova-senha -- "Nome"`           |
| A sincronização falhou                | Veja o motivo em **Ajustes**, **Sincronização**. Confira a internet e clique em **Sincronizar agora**  |
| A aba da nuvem não abriu              | Libere as janelas novas (pop-ups) para o diário e clique de novo                                       |
| O código não chegou                   | Veja a caixa de spam. Confira o e-mail em **Meu perfil** e se o envio está ligado                      |
| O Windows não abre o diário           | Abra o ícone de novo. Se continuar, o motivo está no arquivo `%TEMP%\meudiario.log`                    |
| A página não abre                     | Abra pelo atalho **Meu Diário**, que também liga o blog se ele estiver parado                          |
| Nem o atalho resolve                  | Reinicie o computador. Se continuar, rode `./abrir.sh --religar` na pasta do blog: ele mostra o motivo |
| A página parece antiga                | Aperte `Ctrl` + `F5`                                                                                   |
| A busca de capas não respondeu        | Espere um minuto, confira a internet e tente de novo                                                   |
| Um link da Web não abre no blog       | Use **Abrir no site**. A rede ou o próprio site pode estar bloqueando                                  |
| A cópia de segurança falhou           | Confira a internet e clique em **Fazer uma cópia agora**                                               |
| O celular ou o Windows não entra      | Veja se o Tailscale está ligado nos dois e se este computador está ligado                              |
| O ícone sumiu do menu                 | Rode `./app/instalar-linux.sh` na pasta do blog                                                        |
| Parou depois de uma mudança no código | Veja [Se algo quebrar](2-como-modificar.md#se-algo-quebrar)                                            |
