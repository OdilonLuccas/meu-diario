#!/bin/bash
# Liga o blog, se ainda não estiver ligado, e abre no navegador. O endereço vem de config/endereco.js.
#   ./abrir.sh                  liga e abre
#   ./abrir.sh --religar        desliga, liga de novo e abre (use depois de mudar o código)
#   ./abrir.sh --sem-navegador  liga sem abrir a página
#   ./abrir.sh --app            abre como aplicativo, numa janela própria (Chrome, Chromium ou Edge)
cd "$(dirname "$(readlink -f "$0")")" || exit 1
[ -x "$HOME/.local/share/meu-diario/node/bin/node" ] && PATH="$HOME/.local/share/meu-diario/node/bin:$PATH" # Node do instalar.sh
endereco=$(node -e 'import("./config/endereco.js").then((e) => console.log(e.enderecoAtual()))')
# Com ./sempre-ligado.sh ligar, quem cuida do blog é o systemd.
servico() { [ "$(systemctl --user show -p WorkingDirectory --value meudiario.service 2>/dev/null)" = "$PWD" ] && systemctl --user is-enabled -q meudiario.service; }
no_ar() { curl -sf -o /dev/null http://localhost:8090/painel/diario; }

if [[ " $* " = *" --religar "* ]]; then
  servico && systemctl --user stop meudiario.service
  for p in $(pgrep -f "^([^ ]*/)?node painel/servidor.js"); do
    [ "$(readlink "/proc/$p/cwd")" = "$PWD" ] && kill "$p" # só o deste blog
  done
  sleep 1
fi

if ! no_ar; then
  if servico; then
    systemctl --user restart meudiario.service
  else
    setsid node painel/servidor.js >"/tmp/blog-painel-$UID.log" 2>&1 </dev/null &
  fi
  for _ in {1..20}; do no_ar && break; sleep .3; done
fi
no_ar || { echo "O blog não ligou. O motivo:"; cat "/tmp/blog-painel-$UID.log"; exit 1; }
[[ " $* " = *" --sem-navegador "* ]] && exit 0
if [[ " $* " = *" --app "* ]]; then
  # o aplicativo usa o endereço comprido: o navegador só trata como aplicativo um endereço seguro (.localhost é)
  # (x11: assim a janela leva o nome MeuDiario e a barra de tarefas mostra o ícone do diário)
  # (pasta própria: a janela do diário não se mistura com o Chrome do dia a dia)
  app=$(node -e 'import("./config/endereco.js").then((e) => console.log(e.ENDERECO))')
  for nav in google-chrome chromium microsoft-edge; do
    command -v "$nav" >/dev/null && exec "$nav" --user-data-dir="$HOME/.local/share/meu-diario/navegador" --app="$app/blog/" --class=MeuDiario --ozone-platform=x11 --no-first-run >/dev/null 2>&1
  done
fi
xdg-open "${endereco:-http://localhost:8090}/blog/"
