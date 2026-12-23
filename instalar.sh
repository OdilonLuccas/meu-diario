#!/bin/bash
# Instala o Meu Diário no Linux com um comando só (e, rodado de novo, atualiza para a versão mais nova):
#   curl -fsSL https://raw.githubusercontent.com/OdilonLuccas/meu-diario/main/instalar.sh | bash
# O que faz: baixa o programa para ~/MeuDiario, instala o Node.js só para o seu usuário se faltar (sem sudo),
# põe o ícone no menu, faz o diário ligar com o computador e abre. As anotações nunca são apagadas.
# Outra pasta: MEUDIARIO_PASTA=/caminho antes do bash.
set -euo pipefail
export NPM_CONFIG_UPDATE_NOTIFIER=false

REPO=${MEUDIARIO_REPO:-https://github.com/OdilonLuccas/meu-diario.git}
PASTA=${MEUDIARIO_PASTA:-$HOME/MeuDiario}
NODE_MAIOR=22 # versão do Node.js baixada quando falta (o diário pede 20 ou mais nova)
LOCAL=$HOME/.local

passo() { printf '\n\033[1;35m» %s\033[0m\n' "$*"; }
erro() { printf '\n\033[1;31m%s\033[0m\n' "$*" >&2; exit 1; }

[ "$(uname -s)" = Linux ] || erro "Este comando é para Linux. No Windows e no Android, baixe o instalador na página Releases do GitHub."
command -v curl >/dev/null || erro "Falta o curl. Instale com: sudo apt install curl"

# 1. git: no Debian e no Ubuntu, instala sozinho (pede a sua senha uma vez)
if ! command -v git >/dev/null; then
  passo "Instalando o git"
  if command -v apt-get >/dev/null; then
    sudo apt-get update -qq && sudo apt-get install -y -qq git
  else
    erro "Falta o git. Instale pelo gerenciador de programas do seu Linux e rode o comando de novo."
  fi
fi

# 2. Node.js 20 ou mais novo: se faltar, baixa o oficial (nodejs.org) só para este usuário, em ~/.local
[ -x "$LOCAL/bin/node" ] && export PATH="$LOCAL/bin:$PATH"
versao_node() { node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0; }
if [ "$(versao_node)" -lt 20 ]; then
  case "$(uname -m)" in
    x86_64) arq=x64 ;;
    aarch64 | arm64) arq=arm64 ;;
    *) erro "Processador $(uname -m) sem Node.js pronto. Instale o Node.js 20 ou mais novo e rode o comando de novo." ;;
  esac
  passo "Baixando o Node.js $NODE_MAIOR (só para o seu usuário)"
  base=https://nodejs.org/dist/latest-v$NODE_MAIOR.x
  tmp=$(mktemp -d)
  trap 'rm -rf "$tmp"' EXIT
  curl -fsSL "$base/SHASUMS256.txt" -o "$tmp/somas"
  arquivo=$(grep -o "node-v[0-9.]*-linux-$arq\.tar\.xz" "$tmp/somas" | head -1)
  [ -n "$arquivo" ] || erro "Não achei o Node.js para baixar. Tente de novo mais tarde."
  curl -fSL --progress-bar "$base/$arquivo" -o "$tmp/$arquivo"
  (cd "$tmp" && grep " $arquivo\$" somas | sha256sum -c --quiet -) || erro "O Node.js baixado veio estragado. Rode o comando de novo."
  rm -rf "$LOCAL/share/meu-diario/node"
  mkdir -p "$LOCAL/share/meu-diario/node" "$LOCAL/bin"
  tar -xJf "$tmp/$arquivo" -C "$LOCAL/share/meu-diario/node" --strip-components=1
  for p in node npm npx; do ln -sf "$LOCAL/share/meu-diario/node/bin/$p" "$LOCAL/bin/$p"; done
  export PATH="$LOCAL/bin:$PATH"
fi

# 3. o programa: baixa da primeira vez; depois, só traz o que mudou (as anotações ficam como estão)
if [ -d "$PASTA/.git" ]; then
  passo "Atualizando o Meu Diário em $PASTA"
  git -C "$PASTA" pull -q --ff-only || erro "Não deu para atualizar: há mudanças no código em $PASTA. Guarde-as e rode de novo."
elif [ -e "$PASTA" ] && [ -n "$(ls -A "$PASTA" 2>/dev/null)" ]; then
  erro "A pasta $PASTA já existe e não é do Meu Diário. Use outra: MEUDIARIO_PASTA=/outra/pasta antes do bash."
else
  passo "Baixando o Meu Diário para $PASTA"
  git clone -q "$REPO" "$PASTA"
fi
cd "$PASTA"

passo "Preparando (pode levar um minuto)"
npm ci --no-audit --no-fund --loglevel=error

passo "Pondo o ícone no menu e ligando o diário"
./app/instalar-linux.sh
if command -v systemctl >/dev/null && systemctl --user show-environment >/dev/null 2>&1; then
  ./sempre-ligado.sh ligar
else
  ./abrir.sh --religar --sem-navegador
fi

v=$(node -p 'require("./package.json").version.replace(/\.0$/, "")')
printf '\n\033[1;32mPronto: Meu Diário %s instalado.\033[0m\n' "$v"
echo "Abra pelo ícone Meu Diário no menu ou em http://meudiario.localhost:8090/blog/"
echo "Para atualizar depois, rode o mesmo comando."
(./abrir.sh --app >/dev/null 2>&1 &) || true
