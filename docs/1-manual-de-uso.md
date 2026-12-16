# Manual de uso

## Abrir

Na pasta do projeto, rode `npm start` e deixe a janela aberta. O endereço é `http://meudiario.localhost:8090`, e só
funciona neste computador.

Em **Buscar**, no canto de cima, dá para achar qualquer texto, item, comentário ou episódio. Em **Ajustes** ficam
a aparência, a lixeira, a cópia de segurança e o acesso pelo celular.

O menu de cima leva a cada parte. A barra logo abaixo mostra as listas daquela parte, o botão de
adicionar e **Organizar lista**, onde dá para editar e apagar.

## Diário

**Como foi hoje?**, na página inicial, guarda uma frase e como você se sentiu. Para um texto maior:

1. Clique em **Escrever no diário**.
2. Escreva. O título é opcional, e a prévia aparece ao lado.
3. Clique em **Salvar**.

**Foto** coloca uma imagem onde está o cursor. Ela é diminuída, e a localização gravada pelo celular é retirada.

**Retrospectiva** resume cada mês e cada ano: textos, livros, filmes, como você se sentiu e o que mais ouviu.

**Rascunho** é um texto que só aparece neste computador. Ele ficaria de fora se um dia o blog fosse
para a internet.

## Biblioteca, Locadora e Discoteca

1. Clique em **Adicionar** e escreva o nome.
2. Clique em **Procurar capa e informações** (na Discoteca, **Procurar na internet**) e escolha o certo.
3. Confira a prévia e clique em **Salvar**.

Não achou a capa? Use **Usar uma imagem minha como capa**, ou salve sem capa.

Ao clicar em um item, ele aparece grande no topo da página. Ali dá para mudar a situação, marcar
favorito, dar nota e comentar. Tudo salva na hora.

- **Nota:** aparece em livros que você já leu e em filmes e séries que já viu. Clicar de novo na
  mesma nota tira a nota.
- **Comentários:** cada um fica guardado com a data, e os antigos continuam lá.
- **Estante:** em "Lendo agora", até 2 livros ficam de frente. A partir de 3, todos ficam de lado.
- **Séries:** em "Assistindo", use **Próximo episódio** e **Próxima temporada**.
- **Podcasts:** o botão **Buscar episódios novos** atualiza a lista. Na barra do tocador há −15 e +30 segundos e a
  velocidade, que vai até 2x. O círculo ao lado do episódio marca o que você já ouviu, e se marca sozinho no fim.
- **Ouvir enquanto faz outra coisa:** comece a tocar na Discoteca e vá para qualquer outra parte pelo menu. A
  barra continua embaixo, com pausa, posição e o X para fechar. O som para se você recarregar a página
  (`F5`) ou fechar a aba. Episódios longos voltam de onde pararam.
- **Onde ouvir:** a setinha ao lado do botão mostra os outros serviços. O preferido fica em Aparência.

## Metas

A meta de leitura se preenche sozinha: ela conta os livros em **Já li** que têm a data em
**Terminei em**, dentro do ano da meta. Para mudar a quantidade ou o ano, abra **Metas** e clique em
**Organizar lista**.

## Aparência

Muda cores, letra, tamanho, claro ou escuro, nome do blog, frase de abertura e o que aparece no topo
do diário. As mudanças aparecem na hora, mas só valem depois de **Salvar**.

## Apaguei sem querer

Abra **Ajustes** e **Lixeira**, e clique em **Restaurar**. A lixeira fica só neste computador.

## Usar no celular

1. Instale o aplicativo **Tailscale** no celular e entre com a mesma conta do computador.
2. No computador, abra **Ajustes** e **Usar no celular**. Crie uma senha e clique em **Ligar o acesso**.
3. No celular, com o Tailscale ligado, abra o endereço que aparece e digite a senha.

O computador precisa estar ligado, com o blog aberto. Nada fica aberto na internet. Algumas redes, como as de
empresas, bloqueiam o Tailscale.

## Algo deu errado

| O que aconteceu | O que fazer |
| --- | --- |
| A página não abre | Veja se `npm start` continua rodando |
| A página parece antiga | Aperte `Ctrl` + `F5` |
| A busca não respondeu | Espere um minuto e tente de novo; confira a internet |
| Parou depois de uma mudança no código | Veja [Se algo quebrar](2-como-modificar.md#se-algo-quebrar) |
