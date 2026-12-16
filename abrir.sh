#!/bin/bash
# Liga o blog, se ainda não estiver ligado, e abre no navegador. O endereço vem de config/endereco.js.
#   ./abrir.sh                  liga e abre
#   ./abrir.sh --religar        desliga, liga de novo e abre (use depois de mudar o código)
#   ./abrir.sh --sem-navegador  liga sem abrir a página
cd "$(dirname "$(readlink -f "$0")")" || exit 1
nome=$(sed -n 's/^export const NOME = "\(.*\)";.*/\1/p' config/endereco.js)
no_ar() { curl -sf -o /dev/null http://localhost:8090/painel/diario; }

if [ "$1" = "--religar" ]; then
  for p in $(pgrep -f "node painel/servidor.js"); do
    [ "$(readlink "/proc/$p/cwd")" = "$PWD" ] && kill "$p" # só o deste blog
  done
  sleep 1
fi

if ! no_ar; then
  setsid node painel/servidor.js >"/tmp/blog-painel-$UID.log" 2>&1 </dev/null &
  for _ in {1..20}; do no_ar && break; sleep .3; done
fi
no_ar || { echo "O blog não ligou. O motivo:"; cat "/tmp/blog-painel-$UID.log"; exit 1; }
[ "$1" = "--sem-navegador" ] || xdg-open "http://${nome:-localhost}:8090/blog/"
