#!/bin/bash
# Monta o instalador do Windows: dist/MeuDiario-Instalador.exe. Roda aqui no Linux e precisa do NSIS
# (sudo apt install nsis).
# Leva o programa e um diário vazio. Nunca leva as suas anotações: elas chegam pela sincronização.
#   ./app/windows/montar-pacote.sh
set -euo pipefail
cd "$(dirname "$(readlink -f "$0")")/../.."
NODE=v26.15.1  # a versão LTS do Node que vai junto (o Windows não precisa ter o Node instalado)
RCLONE=v1.76.0 # o rclone, que conecta a sincronização ao OneDrive, Google Drive ou Dropbox
versao=$(node -p 'require("./package.json").version')
# Regra das versões: a principal é o número puro (0.11); a do Windows, de teste, leva um W no fim (0.11W).
# Por dentro (comparar e atualizar) vale sempre o número.
rotulo="${versao%.0}W"
cache="$HOME/.cache/meu-diario"
mkdir -p "$cache" dist

# 1. o Node para Windows, conferido pela assinatura publicada pelo nodejs.org
zip="node-$NODE-win-x64.zip"
if [ ! -f "$cache/$zip" ]; then
  curl -fsSL -o "$cache/$zip.parte" "https://nodejs.org/dist/$NODE/$zip"
  curl -fsSL -o "$cache/SHASUMS256-$NODE.txt" "https://nodejs.org/dist/$NODE/SHASUMS256.txt"
  (cd "$cache" && grep " $zip\$" "SHASUMS256-$NODE.txt" | sed "s/$zip/$zip.parte/" | sha256sum -c --quiet) || {
    echo "O Node baixado não confere com o nodejs.org."
    exit 1
  }
  mv "$cache/$zip.parte" "$cache/$zip"
fi

# 2. o rclone para Windows, conferido pela lista de assinaturas do rclone.org
rzip="rclone-$RCLONE-windows-amd64.zip"
if [ ! -f "$cache/$rzip" ]; then
  curl -fsSL -o "$cache/$rzip.parte" "https://downloads.rclone.org/$RCLONE/$rzip"
  curl -fsSL -o "$cache/SHA256SUMS-rclone-$RCLONE" "https://downloads.rclone.org/$RCLONE/SHA256SUMS"
  (cd "$cache" && grep " $rzip\$" "SHA256SUMS-rclone-$RCLONE" | sed "s/$rzip/$rzip.parte/" | sha256sum -c --quiet) || {
    echo "O rclone baixado não confere com o rclone.org."
    exit 1
  }
  mv "$cache/$rzip.parte" "$cache/$rzip"
fi

# 3. o programa, sem as anotações
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
prog="$tmp/MeuDiario"
inicio="$tmp/inicio"
mkdir -p "$prog/node" "$prog/rclone" "$inicio"
git ls-files -co --exclude-standard |
  grep -v '^\(_data/[^/]*\.json\|posts/[^/]*\.md\|capas/\|fotos/\|dist/\)' |
  tar c -T - | tar x -C "$prog"
cp _data/niveis.json "$prog/_data/" # é do programa
mkdir -p "$prog/posts" "$prog/capas" "$prog/fotos"
cp -r node_modules "$prog/"
unzip -q -j "$cache/$zip" "node-$NODE-win-x64/node.exe" -d "$prog/node"
unzip -q -j "$cache/$rzip" "rclone-$RCLONE-windows-amd64/rclone.exe" -d "$prog/rclone"

# 4. o diário vazio da primeira vez
node --input-type=module -e '
  const { comeco } = await import(process.cwd() + "/painel/pastas.js");
  const fs = await import("node:fs");
  const d = comeco("");
  d.site.titulo = "Meu Diário";
  for (const [k, v] of Object.entries(d)) fs.writeFileSync(`${process.argv[1]}/${k}.json`, JSON.stringify(v, null, 2) + "\n");
' "$inicio"

# 5. o .exe
saida="$PWD/dist/MeuDiario-Instalador.exe"
makensis -V2 -INPUTCHARSET UTF8 \
  -DVERSAO="$versao" -DROTULO="$rotulo" -DSAIDA="$saida" -DPROG="$prog" -DINICIO="$inicio" \
  -DTAMANHO="$(du -sk "$prog" | cut -f1)" \
  app/windows/instalador.nsi
# a versão e a impressão digital: a sincronia leva o instalador aos outros computadores (atualização)
printf '{"versao":"%s","rotulo":"%s","sha256":"%s"}\n' "$versao" "$rotulo" "$(sha256sum "$saida" | cut -d" " -f1)" >dist/MeuDiario-Instalador.json
rm -f dist/MeuDiario-Windows.zip
# a cópia com o número (a que vai para a página da versão no GitHub) e a assinatura, para o aplicativo baixar sozinho
cp "$saida" "dist/MeuDiario-$rotulo-Instalador.exe"
node app/assinar.mjs "dist/MeuDiario-$rotulo-Instalador.exe" "$versao" win32
echo "Pronto: dist/MeuDiario-Instalador.exe ($(du -h "$saida" | cut -f1))"
