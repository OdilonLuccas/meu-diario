# Manual de uso

## Abrir

Na pasta do projeto, rode `npm start` e deixe a janela aberta. O endereço é `http://meudiario.localhost:8090`, e só
funciona neste computador.

O menu de cima leva a cada parte. A barra logo abaixo mostra as listas daquela parte, o botão de
adicionar e **Organizar lista**, onde dá para editar e apagar.

## Diário

1. Clique em **Escrever no diário**.
2. Escreva. O título é opcional, e a prévia aparece ao lado.
3. Clique em **Salvar**.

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
- **Podcasts:** o botão **Buscar episódios novos** atualiza a lista.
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

Textos, itens e comentários apagados vão para a pasta `lixeira`, dentro de `meu-diario`. Para
recuperar um texto do diário, mova o arquivo de volta para `posts` e tire do começo do nome a data e a
hora em que ele foi apagado. Para recuperar um livro, filme, música ou meta, veja
[Como modificar](2-como-modificar.md#mexer-nos-dados-à-mão). A capa de um item apagado continua em `capas`.

## Algo deu errado

| O que aconteceu | O que fazer |
| --- | --- |
| A página não abre | Veja se `npm start` continua rodando |
| A página parece antiga | Aperte `Ctrl` + `F5` |
| A busca não respondeu | Espere um minuto e tente de novo; confira a internet |
| Parou depois de uma mudança no código | Veja [Se algo quebrar](2-como-modificar.md#se-algo-quebrar) |
