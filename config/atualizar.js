// De onde vêm as versões novas pela internet e a chave que confere que elas são do Meu Diário.
// Cada instalador publicado no GitHub leva ao lado um arquivo .assinatura, feito com a chave particular de quem lança
// as versões (fica só no computador dele). Sem ela, ninguém consegue pôr outro programa no lugar.
export const REPOSITORIO = "OdilonLuccas/meu-diario";
export const CHAVE_PUBLICA = `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEAzcpRnJaTLqqZXq4gI79sR5+5sHgLykB0IEpgijBjjS8=
-----END PUBLIC KEY-----`;
// O que é assinado: a versão, para qual aparelho e o conteúdo (sha256). Assim um arquivo velho não passa por novo.
export const mensagemAssinada = (versao, plataforma, sha256) => `meudiario|${versao}|${plataforma}|${sha256}`;
// Nomes dos arquivos na página da versão: MeuDiario-0.20A.apk e MeuDiario-0.20W-Instalador.exe
export const NOME_NO_GITHUB = {
  android: (rotulo) => `MeuDiario-${rotulo}A.apk`,
  win32: (rotulo) => `MeuDiario-${rotulo}W-Instalador.exe`,
};
