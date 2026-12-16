#!/bin/bash
# Liga ou desliga a cópia de segurança diária (12h, ou assim que o computador ligar).
#   ./copia-automatica.sh ligar
#   ./copia-automatica.sh desligar
pasta=$(dirname "$(readlink -f "$0")")
unidades=${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user
case "$1" in
  ligar)
    mkdir -p "$unidades"
    cat >"$unidades/meudiario-copia.service" <<FIM
[Unit]
Description=Cópia de segurança do Meu Diário

[Service]
Type=oneshot
WorkingDirectory=$pasta
ExecStart="$(command -v node)" painel/copia.js
FIM
    cat >"$unidades/meudiario-copia.timer" <<FIM
[Unit]
Description=Cópia diária do Meu Diário

[Timer]
OnCalendar=*-*-* 12:00
Persistent=true
RandomizedDelaySec=5min

[Install]
WantedBy=timers.target
FIM
    systemctl --user daemon-reload
    systemctl --user enable --now meudiario-copia.timer && echo "Cópia diária ligada."
    ;;
  desligar) systemctl --user disable --now meudiario-copia.timer && echo "Cópia diária desligada." ;;
  *) echo "Use: ./copia-automatica.sh ligar (ou desligar)" ;;
esac
