#!/bin/bash
# Faz o blog ligar sozinho com o computador e voltar se parar.
#   ./sempre-ligado.sh ligar
#   ./sempre-ligado.sh desligar
pasta=$(dirname "$(readlink -f "$0")")
[ -x "$HOME/.local/share/meu-diario/node/bin/node" ] && PATH="$HOME/.local/share/meu-diario/node/bin:$PATH" # Node do instalar.sh
unidades=${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user
case "$1" in
  ligar)
    mkdir -p "$unidades"
    cat >"$unidades/meudiario.service" <<FIM
[Unit]
Description=Meu Diário
StartLimitIntervalSec=0

[Service]
WorkingDirectory=$pasta
ExecStart="$(command -v node)" painel/servidor.js
Restart=always
RestartSec=3
StandardOutput=truncate:/tmp/blog-painel-$UID.log
StandardError=inherit

[Install]
WantedBy=default.target
FIM
    systemctl --user daemon-reload
    systemctl --user enable -q meudiario.service && "$pasta/abrir.sh" --religar --sem-navegador && echo "Pronto: o blog liga sozinho com o computador."
    ;;
  desligar) systemctl --user disable -q --now meudiario.service && echo "O blog não liga mais sozinho. Use ./abrir.sh." ;;
  *) echo "Use: ./sempre-ligado.sh ligar (ou desligar)" ;;
esac
