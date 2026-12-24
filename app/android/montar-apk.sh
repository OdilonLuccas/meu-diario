#!/bin/bash
# Monta o aplicativo do celular (Android): dist/MeuDiario-<versão>A.apk. Roda aqui no Linux, sem sudo.
# Precisa das ferramentas do Android em ~/.local/share/android-dev (JDK, SDK com build-tools 36 e patchelf).
#
# O aplicativo leva o mesmo programa do diário que vai para o Windows, mais o Node e o rclone feitos para Android
# (pacotes do Termux, conferidos pela assinatura da lista de pacotes). O Android só executa programas que estão na
# pasta de bibliotecas do aplicativo, então eles entram com nome de biblioteca (libmdnode.so, libmdrclone.so) e as
# bibliotecas de que dependem ganham nomes próprios (libmd*.so), para não se misturarem com as do sistema.
# Nunca leva as suas anotações: elas chegam pela sincronização ou por um arquivo exportado.
#   ./app/android/montar-apk.sh                 (celulares comuns e o celular simulado do computador)
#   ABIS=arm64-v8a ./app/android/montar-apk.sh  (só celulares: arquivo menor)
#   DEPURAR=1 ABIS=x86_64 ./app/android/montar-apk.sh  (teste no celular simulado: dá para olhar os arquivos)
set -euo pipefail
cd "$(dirname "$(readlink -f "$0")")/../.."
FERR=${ANDROID_DEV:-$HOME/.local/share/android-dev}
SDK=$FERR/sdk
BT=$SDK/build-tools/36.0.0
PLAT=$SDK/platforms/android-36/android.jar
JDK=$FERR/jdk/bin
export JAVA_HOME=$FERR/jdk PATH=$FERR/jdk/bin:$PATH # o d8 e o apksigner usam o java do PATH
PATCHELF=$FERR/patchelf
ABIS=${ABIS:-"arm64-v8a x86_64"}
TERMUX=https://packages-cf.termux.dev/apt/termux-main
PACOTES="nodejs-lts rclone ca-certificates" # e as dependências deles
# A chave que assina o aplicativo. Guarde uma cópia: sem ela, o celular não aceita a próxima versão por cima.
CHAVE=${MEUDIARIO_CHAVE:-$HOME/.config/meu-diario/android}

for f in "$BT/aapt2" "$PLAT" "$JDK/javac" "$PATCHELF"; do
  [ -e "$f" ] || {
    echo "Falta $f (ferramentas do Android)."
    exit 1
  }
done

versao=$(node -p 'require("./package.json").version')
rotulo="${versao%.0}A" # regra das versões: no celular, com A no fim (0.17A)
IFS=. read -r v1 v2 v3 <<<"$versao"
codigo=$((v1 * 1000000 + v2 * 1000 + v3))
cache="$HOME/.cache/meu-diario/termux"
# o de teste (DEPURAR) fica em dist/teste: não apaga nem troca o aplicativo de verdade
destino=dist
[ -n "${DEPURAR:-}" ] && destino=dist/teste
mkdir -p "$cache" "$destino"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

# 1. o Node e o rclone de cada tipo de celular
novo_nome() { # libz.so.1 -> libmdz.so; libc++_shared.so -> libmdcxx.so
  local b=${1#lib}
  b=${b%%.so*}
  b=${b//+/x}
  echo "libmd${b%_shared}.so"
}
for abi in $ABIS; do
  case $abi in
    arm64-v8a) arch=aarch64 ;;
    x86_64) arch=x86_64 ;;
    *) echo "Tipo de celular desconhecido: $abi" && exit 1 ;;
  esac
  pasta="$cache/$arch"
  mkdir -p "$pasta/debs"
  rm -rf "$pasta/raiz"
  curl -fsSL -o "$pasta/Packages" "$TERMUX/dists/stable/main/binary-$arch/Packages"
  # a lista dos pacotes (com as dependências) e a impressão digital de cada um
  python3 - "$pasta/Packages" $PACOTES >"$pasta/lista" <<'PY'
import re, sys
pk = {}
for b in open(sys.argv[1]).read().split("\n\n"):
    d = dict(l.split(": ", 1) for l in b.split("\n") if ": " in l and not l.startswith(" "))
    if "Package" in d: pk[d["Package"]] = d
feitos, fila = [], list(sys.argv[2:])
while fila:
    p = fila.pop()
    if p in feitos: continue
    feitos.append(p)
    fila += [x for x in (re.sub(r"\(.*?\)", "", d).split("|")[0].strip() for d in pk[p].get("Depends", "").split(",")) if x]
for p in feitos: print(pk[p]["Filename"], pk[p]["SHA256"])
PY
  while read -r arq sha; do
    deb="$pasta/debs/$(basename "$arq")"
    if [ ! -f "$deb" ]; then
      curl -fsSL -o "$deb.parte" "$TERMUX/$arq"
      mv "$deb.parte" "$deb"
    fi
    echo "$sha  $deb" | sha256sum -c --quiet || {
      echo "O pacote $(basename "$arq") não confere com a lista do Termux."
      rm -f "$deb"
      exit 1
    }
    dpkg-deb -x "$deb" "$pasta/raiz"
  done <"$pasta/lista"
  usr="$pasta/raiz/data/data/com.termux/files/usr"
  saida="$tmp/apk/lib/$abi"
  mkdir -p "$saida"
  # copia o Node, o rclone e as bibliotecas de que eles precisam, já com os nomes novos
  fila=("$usr/bin/node:libmdnode.so" "$usr/bin/rclone:libmdrclone.so")
  feitos=" "
  while [ ${#fila[@]} -gt 0 ]; do
    item=${fila[0]}
    fila=("${fila[@]:1}")
    origem=${item%%:*} nome=${item##*:}
    [[ $feitos == *" $nome "* ]] && continue
    feitos+="$nome "
    cp -L "$origem" "$saida/$nome"
    chmod 755 "$saida/$nome"
    "$PATCHELF" --set-rpath '$ORIGIN' "$saida/$nome" # as bibliotecas ficam ao lado
    [[ $nome == libmdnode.so || $nome == libmdrclone.so ]] || "$PATCHELF" --set-soname "$nome" "$saida/$nome"
    for dep in $("$PATCHELF" --print-needed "$saida/$nome"); do
      [ -e "$usr/lib/$dep" ] || continue # do sistema (libc, libm, libdl, liblog)
      "$PATCHELF" --replace-needed "$dep" "$(novo_nome "$dep")" "$saida/$nome"
      fila+=("$usr/lib/$dep:$(novo_nome "$dep")")
    done
  done
  # o rclone do Termux procura o DNS em /data/data/com.termux/.../resolv.conf; passa a ler um arquivo do aplicativo
  # (mesmo tamanho de texto: as barras repetidas valem como uma só), que o aplicativo escreve com o DNS da rede
  python3 - "$saida/libmdrclone.so" <<'PY'
import sys
f = sys.argv[1]
b = open(f, "rb").read()
de, para = b"/data/data/com.termux/files/usr/etc/resolv.conf", b"/data/data/app.meudiario.android/files//dns.txt"
assert len(de) == len(para) and b.count(de) >= 1, "o rclone mudou: confira o caminho do resolv.conf"
open(f, "wb").write(b.replace(de, para))
PY
  ls "$saida" | tr '\n' ' '
  echo "($abi)"
done
certificados="$cache/$(echo "$ABIS" | awk '{print $1}' | sed 's/arm64-v8a/aarch64/')/raiz/data/data/com.termux/files/usr/etc/tls/cert.pem"

# 2. o programa do diário, sem as anotações (igual ao do Windows)
prog="$tmp/programa"
mkdir -p "$prog/inicio" "$prog/tls"
git ls-files -co --exclude-standard |
  grep -v '^\(_data/[^/]*\.json\|posts/[^/]*\.md\|capas/\|fotos/\|dist/\|app/windows/\|app/android/\)' |
  tar c -T - | tar x -C "$prog"
cp _data/niveis.json "$prog/_data/" # é do programa
cp -r node_modules "$prog/"
cp "$certificados" "$prog/tls/cert.pem"
: >"$prog/tls/openssl.cnf"
node --input-type=module -e '
  const { comeco } = await import(process.cwd() + "/painel/pastas.js");
  const fs = await import("node:fs");
  const d = comeco("");
  d.site.titulo = "Meu Diário";
  for (const [k, v] of Object.entries(d)) fs.writeFileSync(`${process.argv[1]}/${k}.json`, JSON.stringify(v, null, 2) + "\n");
' "$prog/inicio"
mkdir -p "$tmp/apk/assets"
(cd "$prog" && zip -q -r -X -9 "$tmp/apk/assets/programa.zip" .)
# a base do aplicativo (janela, notificações, ponte com as páginas): a impressão digital do código Java, do manifesto e
# dos recursos. O pacote leve (só o programa) serve para os celulares com a mesma base: troca sem instalar nada.
base=$(git ls-files -co --exclude-standard app/android/java app/android/AndroidManifest.xml app/android/res | sort |
  while read -r f; do printf '%s\n' "$f" && sha256sum <"$f"; done | sha256sum | cut -c1-16)
printf '%s' "$base" >"$tmp/apk/assets/base.txt"

# 3. o aplicativo: recursos, código Java, bibliotecas e programa
"$BT/aapt2" compile --dir app/android/res -o "$tmp/res.zip"
mkdir -p "$tmp/gen" "$tmp/classes" "$tmp/dex"
"$BT/aapt2" link -o "$tmp/base.apk" -I "$PLAT" --manifest app/android/AndroidManifest.xml "$tmp/res.zip" \
  --java "$tmp/gen" --version-code "$codigo" --version-name "$rotulo" \
  --min-sdk-version 29 --target-sdk-version 36 ${DEPURAR:+--debug-mode} # DEPURAR=1: só para testes
"$JDK/javac" -nowarn -Xlint:-options --release 17 -encoding UTF-8 -classpath "$PLAT" -d "$tmp/classes" \
  $(find app/android/java "$tmp/gen" -name '*.java')
"$BT/d8" --release --min-api 29 --lib "$PLAT" --output "$tmp/dex" $(find "$tmp/classes" -name '*.class')
cp "$tmp/base.apk" "$tmp/montado.apk"
(cd "$tmp/dex" && zip -q -X "$tmp/montado.apk" classes.dex)
(cd "$tmp/apk" && zip -q -r -X "$tmp/montado.apk" lib assets/base.txt && zip -q -0 -X "$tmp/montado.apk" assets/programa.zip)
"$BT/zipalign" -f -P 16 4 "$tmp/montado.apk" "$tmp/alinhado.apk"

# 4. a assinatura (a chave é criada na primeira vez)
if [ ! -f "$CHAVE/assinatura.jks" ]; then
  mkdir -p "$CHAVE"
  chmod 700 "$CHAVE"
  head -c 24 /dev/urandom | base64 | tr -d '/+=' >"$CHAVE/senha.txt"
  chmod 600 "$CHAVE/senha.txt"
  "$JDK/keytool" -genkeypair -keystore "$CHAVE/assinatura.jks" -storepass:file "$CHAVE/senha.txt" \
    -alias meudiario -keyalg RSA -keysize 4096 -validity 36500 -dname "CN=Meu Diario" 2>/dev/null
  chmod 600 "$CHAVE/assinatura.jks"
  echo "Chave nova do aplicativo em $CHAVE (guarde uma cópia)."
fi
apk="$PWD/$destino/MeuDiario-$rotulo.apk"
rm -f "$destino"/MeuDiario-*A.apk "$destino"/MeuDiario-*A-programa-*.zip*
"$BT/apksigner" sign --ks "$CHAVE/assinatura.jks" --ks-pass "file:$CHAVE/senha.txt" \
  --ks-key-alias meudiario --out "$apk" "$tmp/alinhado.apk"
rm -f "$apk.idsig"
# para a sincronização levar a versão nova aos celulares (painel/sincronia.js, PROGRAMAS.android); o de teste, não
[ -n "${DEPURAR:-}" ] || printf '{"versao":"%s","rotulo":"%s","sha256":"%s","arquivo":"%s"}\n' "$versao" "$rotulo" \
  "$(sha256sum "$apk" | cut -d" " -f1)" "MeuDiario-$rotulo.apk" >dist/MeuDiario-Android.json
# a assinatura, para o aplicativo baixar a versão nova sozinho pelo GitHub (o teste com DEPURAR não é assinado)
[ -n "${DEPURAR:-}" ] || node app/assinar.mjs "$apk" "$versao" android
# o pacote leve: o mesmo programa de dentro do aplicativo, para os celulares com esta base
leve="$destino/MeuDiario-$rotulo-programa-$base.zip"
cp "$tmp/apk/assets/programa.zip" "$leve"
[ -n "${DEPURAR:-}" ] || node app/assinar.mjs "$leve" "$versao" "android-programa-$base"
echo "Pronto: $destino/MeuDiario-$rotulo.apk ($(du -h "$apk" | cut -f1)) e o pacote leve ($(du -h "$leve" | cut -f1))"
