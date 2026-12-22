#!/bin/bash
# Põe o Meu Diário no menu de aplicativos e na área de trabalho, com o ícone próprio.
# Abre numa janela só dele, sem barra de endereço (precisa do Chrome, do Chromium ou do Edge; sem eles, abre no navegador comum).
#   ./app/instalar-linux.sh            instala
#   ./app/instalar-linux.sh remover    tira do menu e da área de trabalho
cd "$(dirname "$(readlink -f "$0")")/.." || exit 1
menu="$HOME/.local/share/applications/meu-diario.desktop"
mesa="$(xdg-user-dir DESKTOP 2>/dev/null || echo "$HOME/Desktop")/meu-diario.desktop"
if [ "$1" = remover ]; then
  rm -f "$menu" "$mesa"
  echo "Removido do menu e da área de trabalho."
  exit 0
fi
mkdir -p "$(dirname "$menu")"
cat >"$menu" <<FIM
[Desktop Entry]
Type=Application
Name=Meu Diário
Comment=Diário, livros, filmes, músicas e metas
Exec="$PWD/abrir.sh" --app
Icon=$PWD/app/icone-512.png
StartupWMClass=MeuDiario
Categories=Office;
FIM
chmod +x "$menu"
[ -d "$(dirname "$mesa")" ] && cp "$menu" "$mesa" && chmod +x "$mesa" && gio set "$mesa" metadata::trusted true 2>/dev/null
update-desktop-database -q "$(dirname "$menu")" 2>/dev/null
echo "Pronto. O Meu Diário está no menu de aplicativos e na área de trabalho."
