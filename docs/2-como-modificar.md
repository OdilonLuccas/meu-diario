# Como modificar

Antes de mexer no código, veja se a mudança já não existe na tela **Aparência**.

## A receita, sempre a mesma

1. Guarde uma cópia do que está funcionando:
   ```bash
   cd meu-diario
   git add -A
   git commit -m "Antes de mudar"
   ```
   Se aparecer "nothing to commit", tudo já estava guardado. Pode seguir.
2. Abra o arquivo no VS Code, mude **uma coisa só** e salve.
3. Confira:
   ```bash
   npm run conferir
   ```
   Deve aparecer "Tudo certo.". Se não, ele diz em qual arquivo está o problema.
4. Ligue o blog de novo para ver o resultado:
   ```bash
   ./abrir.sh --religar
   ```

Cuidados ao editar: mantenha as aspas e as vírgulas como estão, e não mude o que vem antes dos dois-pontos.

## Onde fica cada coisa

| Quero mudar                                    | Arquivo                               |
| ---------------------------------------------- | ------------------------------------- |
| O endereço `meudiario`                         | `config/endereco.js`                  |
| Os nomes do menu e dos submenus                | `config/menu.js`                      |
| As paletas de cores e os tamanhos de letra     | `config/aparencia.js`                 |
| Os serviços de "onde ouvir"                    | `config/ouvir.js`                     |
| Os campos dos formulários                      | `painel/tipos.js`                     |
| Os sentimentos                                 | `config/humores.js`                   |
| Os níveis da Discoteca                         | `_data/niveis.json`                   |
| Os textos de uma página                        | `paginas/`, o arquivo com o nome dela |
| O topo do diário                               | `_includes/base.njk`                  |
| O destaque grande de livros e filmes           | `_includes/pecas.njk`                 |
| O visual da estante e das prateleiras          | `css/ambientes.css`                   |
| O visual da Discoteca                          | `css/musica.css`                      |
| Como os textos antigos são separados no diário | `config/diario.js`                    |
| Os sites que abrem na página Web               | `config/redes.js`                     |
| O visual da página Web                         | `css/web.css`                         |
| Este manual                                    | `docs/`                               |
| O visual do resto                              | `css/estilo.css`                      |

## Exemplos

### Trocar o endereço

Em `config/endereco.js`, troque só o começo do nome. Use letras minúsculas, sem espaço nem acento, e
mantenha `.localhost`:

```js
export const NOME = "meudiario.localhost";
```

### Mudar quantos livros ficam de frente na estante

Em `paginas/biblioteca.njk`, procure `deFrente`. Com 3, a estante mostra até 2 livros de frente; ao
chegar no terceiro, todos viram de lado:

```njk
{%- set deFrente = 3 -%}
```

### Acrescentar um sentimento

Não precisa mexer no código: escreva em **Mais opções**, e ele fica na lista enquanto estiver em uso. Para deixar fixo,
acrescente a palavra em `config/humores.js`, com vírgula antes e sem espaço:

```js
..."Calma,Alegria,Saudade,Coragem".split(","),
```

Em `_data/niveis.json` as palavras ficam entre aspas. Mantenha `"favorito"`: a aba Favoritos depende dele.

### Criar uma paleta de cores

Em `config/aparencia.js`, dentro de `TEMAS`, copie uma paleta inteira, cole logo abaixo e troque o nome
e as cores. Ela aparece sozinha na tela Aparência:

```js
  algodaodoce: {
    nome: "Algodão doce",
    claro: true,
    cor: "#ffd3b8",
    cor2: "#f3cfe4",
    ar: "#ffd2ba",
    forte: "#a3402a",
    livros: ["#fbb691", "#f3b7d3", "#a9d5c3", "#f6da8e"],
  },
```

`cor` e `cor2` formam o topo, `ar` é o tom do fundo e `forte` é a cor dos botões e links: escolha uma cor
escura para dar para ler. Os códigos como `#ffd3b8` podem ser copiados de qualquer "seletor de cores".

### Mudar um nome do menu

Em `config/menu.js`, mude só o texto que aparece na tela, que é o segundo de cada par:

```js
["quero", "Quero ler"];
```

O primeiro (`"quero"`) é o endereço da lista. Se ele mudar, o botão deixa de funcionar.

### Acrescentar um campo ao formulário

Em `painel/tipos.js`, acrescente uma linha na lista `campos` da categoria. O começo do arquivo explica as
opções. Por exemplo, em `livros`:

```js
{ id: "editora", rotulo: "Editora" },
```

O campo já aparece no formulário e já é salvo. Para ele também aparecer na página, é preciso mostrá-lo em
`_includes/pecas.njk`, dentro de `obra`, onde o item se chama `m`:

```njk
{% if m.editora %}<p>{{ m.editora }}</p>{% endif %}
```

### Mudar o tamanho de algo na estante

Em `css/ambientes.css`, procure `.movel`. As primeiras linhas são as medidas: `--alt` é a altura dos livros
e `--tabua` é a grossura da tábua.

## Mexer nos dados à mão

As anotações ficam em `_data`: `livros.json`, `filmes.json`, `musicas.json`, `objetivos.json` (metas),
`metas.json` (só a marca de que a antiga meta de leitura já virou uma meta comum), `web.json` (links), `ouvidas.json` (tempo ouvido) e `site.json` (aparência). É mais seguro mudar pelo blog.

Para recuperar algo apagado, use **Ajustes** e **Lixeira**.

## Se algo quebrar

Para ver o que mudou desde a última cópia guardada:

```bash
git status
git diff
```

Para desfazer a mudança em **um** arquivo de código, voltando à última cópia guardada:

```bash
git restore config/menu.js
```

> **Atenção:** não use esse comando em `_data`, `posts`, `capas` ou `fotos`. Ele apagaria o que você escreveu
> desde a última cópia guardada.

Se o blog não ligar, `./abrir.sh --religar` mostra o motivo.

Para o blog ligar sozinho com o computador, rode `./sempre-ligado.sh ligar`. Para parar, `./sempre-ligado.sh desligar`.

## Lançar uma versão nova

**O jeito rápido:** `./app/lancar.sh 0.20` faz os passos abaixo de uma vez (confere, roda os testes, muda o número,
monta o Windows e o celular assinados e guarda a versão no git) e para antes de publicar. Depois,
`./app/lancar.sh 0.20 --publicar` envia ao GitHub, leva o código para a versão pública (sem nenhuma anotação) e põe o
aplicativo na pasta do celular. `--ensaio` só confere se está tudo pronto. A conferência inclui o teste do aplicativo no
celular simulado (uns 5 minutos; `SEM_CELULAR=1` pula). Antes, escreva a seção
`## 0.20 (em preparo)` no `CHANGELOG.md` e as Novidades (passo 6).

Regra das versões: a principal tem o número puro (**0.12**), a deste computador e do GitHub; o instalador do Windows é a
versão de teste e leva um **W** no fim (**0.12W**); o aplicativo do celular leva um **A** (**0.24A**). Por dentro vale
sempre o número, que o Windows usa para saber se há atualização.

1. Mude `"version"` em `package.json` (por exemplo, `0.12.0`). O `.0` do fim não aparece: a versão mostrada é `0.12`.
2. Rode `npm run conferir` e anote as novidades em `CHANGELOG.md`.
3. Rode `./app/windows/montar-pacote.sh`. Ele cria `dist/MeuDiario-Instalador.exe`, com `0.12W` no instalador e em
   **Aplicativos** do Windows. Com a sincronização ligada, o Windows recebe a versão nova sozinho.
4. Rode `ABIS=arm64-v8a ./app/android/montar-apk.sh`. Ele cria `dist/MeuDiario-0.12A.apk`, o aplicativo do celular,
   assinado com a chave de `~/.config/meu-diario/android` (sempre a mesma: só assim o celular aceita por cima). As
   ferramentas do Android ficam em `~/.local/share/android-dev`.
5. Guarde no GitHub: `git commit`, `git tag v0.12`, `git push --tags` e crie a página da versão com os arquivos e as
   assinaturas: `gh release create v0.12 dist/MeuDiario-0.12W-Instalador.exe* dist/MeuDiario-0.12A.apk*`. Os dois
   scripts de montar já criam a cópia com o número e o arquivo `.assinatura` de cada um (com a chave de
   `~/.config/meu-diario/assinatura/chave.pem`, que fica só neste computador e entra no backup). Sem a assinatura, o
   aplicativo não baixa a versão pelo GitHub. Os aplicativos procuram em `OdilonLuccas/meu-diario` (config/atualizar.js):
   leve a versão para lá também.
6. **Novidades:** antes de lançar, escreva os destaques em `novidades/novidades.json` e ponha as imagens em
   `novidades/midia/<versão>/` (WebP para imagens e WebM curtos, sem som, para as animações; poucos MB no total). Só
   dados de exemplo nas imagens. Para gravar, use `node app/gravar-novidade.mjs`: ele liga um diário de exemplo só para
   isso, abre a página no Chrome sem janela e grava. Exemplo, uma animação de 900×560 abrindo Estudos e clicando no
   relógio: `node app/gravar-novidade.mjs novidades/midia/0.21/estudos.webm 900 560 /blog/estudos/ espera:500
clica:.relogio button`. Os passos possíveis estão no começo do arquivo.
