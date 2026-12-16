# Meu diário

Um diário pessoal que roda no seu computador, com estante de livros, filmes e séries, músicas, podcasts e
metas. Sem conta, sem anúncio e sem mensalidade.

![Página inicial](docs/inicio.png)

## O que faz

- **Diário:** uma frase rápida por dia com o humor, ou textos com fotos numa folha que já mostra como vai ficar.
- **Páginas do diário:** os textos maiores, um por vez, como num caderno. O que não está pronto fica em Rascunhos.
- **Salvamento automático:** se o navegador fechar sem salvar, o texto volta quando você abrir de novo.
- **Lembrete (Linux):** um aviso por dia, só se você ainda não escreveu nada.
- **Neste dia:** o que você escreveu há um mês, há 6 meses ou em outros anos.
- **Retrospectiva:** o resumo de cada mês e de cada ano.
- **Biblioteca:** o que quero ler, estou lendo e já li, com notas e uma estante com as lombadas.
- **Locadora:** filmes e séries, com temporada e episódio.
- **Discoteca:** músicas, álbuns, artistas e podcasts, com trechos para ouvir. Nos podcasts, episódios
  completos, velocidade e marca do que já ouviu. O som continua enquanto você usa as outras partes.
- **Web:** links para ver depois. YouTube, Instagram, Reddit, TikTok, X, Vimeo e Spotify abrem ali mesmo. Dá para filtrar
  pela fonte.
- **Metas:** a meta de leitura se preenche sozinha.
- **Busca, lixeira e cópia de segurança:** achar, restaurar e guardar tudo.
- **Celular (opcional):** acesso com senha, por um caminho privado do [Tailscale](https://tailscale.com).
- **Aparência:** paletas, letras, tamanhos, claro e escuro.

| Estante | Um livro | Aparência |
| --- | --- | --- |
| ![Estante](docs/estante.png) | ![Um livro](docs/livro.png) | ![Aparência](docs/aparencia.png) |

## Instalar

Precisa do [Node.js](https://nodejs.org) 20 ou mais novo.

```bash
git clone https://github.com/OdilonLuccas/meu-diario.git
cd meu-diario
npm install
npm start
```

Depois abra `http://meudiario.localhost:8090` no Firefox ou no Chrome. Os itens que já vêm são exemplos e
podem ser apagados.

Testado no Linux (Debian 13), no Chrome e no Firefox. Nele, `./abrir.sh` liga e abre o navegador. No Windows e no Mac deve funcionar
com `npm start`, mas ainda não foi testado.

## Privacidade

As anotações ficam só no seu computador, e o programa só responde nele, a não ser que você ligue o acesso pelo celular
ou a cópia no GitHub. Fora isso, a internet é usada apenas para procurar capas e informações, baixar
capas, mostrar os links da Web e tocar trechos e podcasts. As fontes são Apple, Open Library, Deezer, Wikipédia e TVmaze. Se guardar a sua cópia no GitHub, use um repositório **privado**.

## Manuais

Também abrem dentro do blog, em **Ajustes** e **Manual**.

- [Manual de uso](docs/1-manual-de-uso.md)
- [Como modificar](docs/2-como-modificar.md)
- [Como funciona](docs/3-como-funciona.md)
- [Cópia de segurança](docs/4-copia-de-seguranca.md)

## Licença

[MIT](LICENSE): pode usar, mudar e compartilhar.
