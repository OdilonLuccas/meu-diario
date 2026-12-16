# Como funciona

## A ideia geral

O blog tem duas metades:

- **As páginas** são montadas pelo Eleventy, um programa que junta as anotações com os modelos e gera
  páginas prontas.
- **O painel** é um programa pequeno em Node. Ele mostra as páginas, recebe os formulários, grava as
  anotações e manda montar tudo de novo.

```
clicar em Salvar
   → painel/servidor.js   recebe
   → painel/dados.js      confere e grava em _data, posts ou capas
   → painel/montar.js     manda o Eleventy montar as páginas em _previa
   → o navegador mostra a página nova
```

## Mapa dos arquivos

```
_data/            anotações e listas (livros, filmes, músicas, metas, aparência)
posts/            um arquivo por texto do diário
capas/            imagens das capas
lixeira/          o que foi apagado (só neste computador)

config/
  endereco.js     endereço e porta
  menu.js         menu de cima e submenus, usados no blog e no painel
  aparencia.js    paletas, letras, tamanhos e o cálculo das cores
  ouvir.js        Apple Music, Spotify e YouTube Music

paginas/          uma página por arquivo
_includes/
  base.njk        moldura de todas as páginas e topo do diário
  pecas.njk       partes repetidas: destaque, cartazes, comentários, estrelas
  post.njk        página de um texto
  dia.njk         a data com o número grande

css/
  estilo.css      base, menu, formulários e diário
  ambientes.css   estante, prateleiras e destaque de livros, filmes e metas
  musica.css      discoteca e a base do destaque

js/
  vistas.js       abas, troca do destaque e salvar sem recarregar
  tocador.js      o som e a barra de baixo, que continuam ao mudar de página
  discoteca.js    botões de ouvir e visor da Discoteca

painel/
  servidor.js     recebe os pedidos e decide quem responde
  tipos.js        campos e opções de cada categoria
  dados.js        lê, confere, salva e apaga
  na-pagina.js    o que se muda direto na página (nota, favorito, comentário, episódio)
  telas.js        formulários e listas
  tela-aparencia.js
  buscar.js       procura capas e informações na internet
  montar.js       monta as páginas, uma gravação por vez
  comum.js        pequenas ferramentas usadas pelos outros
  conferir.js     npm run conferir
  navegador/      o que roda no navegador dentro do painel
```

As pastas `_previa` (blog deste computador), `_site` (versão para a internet) e `node_modules` são geradas.
Não adianta mexer nelas.

## Por que o som não para

Ao trocar de página, o navegador desliga o som da anterior. Por isso, quando há algo na barra, `js/tocador.js`
abre as outras partes numa janela (`iframe`) dentro da Discoteca, que continua aberta por trás. O endereço e o
botão de voltar acompanham. Sem nada tocando, as páginas abrem do jeito comum.

## Os dados

Cada item tem um `id` único, que não deve mudar. Os campos seguem `painel/tipos.js`. Alguns são
preenchidos sozinhos:

| Campo | O que é |
| --- | --- |
| `capa`, `tom` | arquivo em `capas` e a cor tirada dela |
| `nivel` | favorito ou nível de gosto |
| `sentimentos` | os comentários, com data e humor |
| `ref`, `faixas`, `previa` | número na Apple ou no Deezer, músicas ou episódios, e trecho para tocar |

Os textos do diário se chamam `AAAA-MM-DD-HHMMSS-titulo.md`. A hora define a ordem no mesmo dia. O nome é
também o endereço do texto, por isso não muda quando o título muda.

## Segurança

- O painel só responde neste computador (`127.0.0.1`) e recusa pedidos feitos por outros sites.
- A gravação troca o arquivo de uma vez, para não deixar nada pela metade.
- Se a montagem falhar, a versão anterior continua aparecendo.
- `npm run build` gera a versão para a internet em `_site`, sem rascunhos e sem botões de edição. Os
  comentários e notas **aparecem** nela.

## Internet

O blog só consulta a internet ao clicar em procurar ou atualizar, ao baixar uma capa e ao tocar uma
música ou podcast. A busca envia só o nome (e o autor ou artista). As fontes são Apple, Open Library,
Deezer, Wikipédia e TVmaze. As capas pertencem aos seus donos: pense nisso antes de publicar o blog.
