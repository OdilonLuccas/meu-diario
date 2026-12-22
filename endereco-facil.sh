#!/bin/bash
# Deixa o blog abrir em http://diario e põe o ícone dele na barra de favoritos do Firefox.
#   sudo ./endereco-facil.sh ligar
#   sudo ./endereco-facil.sh desligar
# O que muda no sistema:
#   /etc/hosts                          o nome "diario" aponta para este computador
#   /etc/systemd/system/meudiario-porta a porta 80, só deste computador, leva ao blog (8090)
#   /etc/firefox/policies/policies.json o favorito e o nome "diario" na barra de endereço
[ "$(id -u)" = 0 ] || { echo "Rode com sudo: sudo $0 ligar"; exit 1; }
[ "$1" = ligar ] || [ "$1" = desligar ] || { echo "Use: sudo $0 ligar (ou desligar)"; exit 1; }
set -e
pasta=$(dirname "$(readlink -f "$0")")
unidade=/etc/systemd/system/meudiario-porta
regras=/etc/firefox/policies/policies.json
linha="127.0.0.1	diario # Meu Diário"

# Muda as regras do Firefox sem apagar as que já existem. Para antes de tudo se o arquivo estiver com erro.
mkdir -p "$(dirname "$regras")"
python3 -I - "$1" "$regras" "$pasta/config/icone.js" <<'PY'
import json, os, re, shutil, sys
acao, arquivo, icone = sys.argv[1:]
dados = json.load(open(arquivo)) if os.path.exists(arquivo) else {}
p = dados.setdefault("policies", {})
fav = [b for b in p.get("Bookmarks", []) if b.get("Title") != "Meu Diário"]
pref = p.get("Preferences", {})
pref.pop("browser.fixup.domainwhitelist.diario", None)
if acao == "ligar":
    svg = re.search(r'"(data:image/svg[^"]+)"', open(icone).read()).group(1)
    fav.append({"Title": "Meu Diário", "URL": "http://diario/", "Favicon": svg, "Placement": "toolbar"})
    pref["browser.fixup.domainwhitelist.diario"] = {"Value": True, "Status": "default"}
    p.setdefault("DisplayBookmarksToolbar", "always")
for nome, valor in (("Bookmarks", fav), ("Preferences", pref)):
    if valor: p[nome] = valor
    else: p.pop(nome, None)
if os.path.exists(arquivo) and not os.path.exists(arquivo + ".antes-do-diario"):
    shutil.copy2(arquivo, arquivo + ".antes-do-diario")
with open(arquivo + ".novo", "w") as f:
    json.dump(dados, f, ensure_ascii=False, indent=2)
os.chmod(arquivo + ".novo", 0o644)
os.replace(arquivo + ".novo", arquivo)
PY

if [ "$1" = ligar ]; then
  if ss -ltnH 'sport = :80' | grep -q . && ! systemctl is-active -q meudiario-porta.socket; then
    echo "Outro programa já usa a porta 80. Não mudei o endereço."
    exit 1
  fi
  cat >$unidade.socket <<FIM
[Unit]
Description=Endereço http://diario

[Socket]
ListenStream=127.0.0.1:80

[Install]
WantedBy=sockets.target
FIM
  cat >$unidade.service <<FIM
[Unit]
Description=Leva http://diario ao Meu Diário
Requires=meudiario-porta.socket
After=meudiario-porta.socket

[Service]
ExecStart=/usr/lib/systemd/systemd-socket-proxyd 127.0.0.1:8090
DynamicUser=yes
PrivateTmp=yes
FIM
  grep -qxF "$linha" /etc/hosts || printf '%s\n' "$linha" >>/etc/hosts
  systemctl daemon-reload
  systemctl enable -q --now meudiario-porta.socket
  echo "Pronto. Feche e abra o Firefox. Depois, clique no ícone Meu Diário ou digite: diario"
else
  systemctl disable -q --now meudiario-porta.socket meudiario-porta.service 2>/dev/null || true
  rm -f $unidade.socket $unidade.service
  sed -i '/# Meu Diário$/d' /etc/hosts
  systemctl daemon-reload
  echo "Pronto. O blog voltou a http://meudiario.localhost:8090."
fi
