// Avisos na tela e dicas que dá para ligar ou desligar (Ajustes › Lembretes, avisos e dicas). Ficam em site.avisos
// (vão junto na sincronização); sem escolha, tudo ligado. As dicas no canto ficam em site.dicas (sempre/abrir/nunca).
export const AVISOS = [
  ["versao", "Versão nova", "Quando sai uma versão nova do Meu Diário."],
  ["novidades", "Novidades depois de atualizar", "A janela com o que mudou, uma vez, depois de cada atualização."],
  [
    "relatorio",
    "Relatório do mês",
    "Nos primeiros dias do mês, o aviso de que o relatório do mês que passou está pronto.",
  ],
  [
    "sincronia",
    "Problema na sincronização",
    "Quando a nuvem para de funcionar. Desligado, você só descobre abrindo Sincronização.",
  ],
  ["retrospectiva", "Retrospectiva do ano", "O cartão no início do diário, de 15 de dezembro a 31 de janeiro."],
];
export const DICAS = [
  ["primeiraVez", "Perguntas da primeira vez", "O cartão com uma ou duas perguntas na primeira visita a cada parte."],
  ["modelos", "Convite de modelos", "Três modelos acima da folha em branco, ao escrever."],
];
export const MODOS_DICAS = [
  ["sempre", "Sempre", "Uma dica de vez em quando, no canto da tela."],
  ["abrir", "Ao abrir", "Só uma, quando o diário abre."],
  ["nunca", "Nunca", "Sem dicas no canto."],
];
export const CHAVES = [...AVISOS, ...DICAS].map(([k]) => k);
export const ligado = (site, chave) => site?.avisos?.[chave] !== false;
