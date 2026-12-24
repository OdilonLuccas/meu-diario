#!/usr/bin/env bash
# Testa o aplicativo do celular sozinho, no celular simulado (AVD "teste"): monta um APK de teste (x86_64, em
# dist/teste, sem tocar no aplicativo de verdade), liga o celular simulado sem janela, instala do zero, abre o
# aplicativo, confere o diário por dentro (testes/celular.mjs) e dispara o lembrete para ver as notificações.
#
#   ./app/android/testar-apk.sh            monta e testa
#   SEM_MONTAR=1 ./app/android/testar-apk.sh   usa o APK de teste que já está em dist/teste
#
# Leva uns 5 minutos. Se o celular simulado já estiver ligado, usa ele e não desliga no fim.
set -euo pipefail
cd "$(dirname "$0")/../.."
FERR=${ANDROID_DEV:-$HOME/.local/share/android-dev}
export ANDROID_SDK_ROOT=$FERR/sdk ANDROID_AVD_HOME=$FERR/avd
ADB=$ANDROID_SDK_ROOT/platform-tools/adb
PACOTE=app.meudiario.android
PORTA=18090 # a mesma do aplicativo: o diário só aceita pedidos pelo próprio endereço
passo() { echo -e "\n▸ $*"; }
erro() {
  echo "✗ $*" >&2
  exit 1
}

if [ -z "${SEM_MONTAR:-}" ]; then
  passo "Montando o APK de teste"
  DEPURAR=1 ABIS=x86_64 ./app/android/montar-apk.sh | tail -1
fi
APK=$(ls dist/teste/MeuDiario-*A.apk 2>/dev/null | head -1)
[ -n "$APK" ] || erro "Não achei o APK de teste em dist/teste."

passo "Ligando o celular simulado"
liguei=""
if ! "$ADB" devices | grep -q "^emulator-"; then
  "$ANDROID_SDK_ROOT/emulator/emulator" -avd teste -no-window -no-audio -no-boot-anim -no-snapshot-save \
    -gpu swiftshader_indirect >"$FERR/emulador.log" 2>&1 &
  liguei=$!
fi
desligar() {
  "$ADB" forward --remove "tcp:$PORTA" >/dev/null 2>&1 || true
  if [ -n "$liguei" ]; then
    "$ADB" emu kill >/dev/null 2>&1 || kill "$liguei" 2>/dev/null || true
  fi
}
trap desligar EXIT
"$ADB" wait-for-device
for _ in $(seq 1 120); do
  [ "$("$ADB" shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && break
  sleep 3
done
[ "$("$ADB" shell getprop sys.boot_completed | tr -d '\r')" = 1 ] || erro "O celular simulado não terminou de ligar."
"$ADB" root >/dev/null 2>&1 || true # para disparar o lembrete na hora (só no celular simulado)
"$ADB" wait-for-device

passo "Instalando do zero"
"$ADB" uninstall "$PACOTE" >/dev/null 2>&1 || true
"$ADB" install -r "$APK" | tail -1
"$ADB" shell pm grant "$PACOTE" android.permission.POST_NOTIFICATIONS 2>/dev/null || true
# logo depois de ligar, o celular simulado ainda está lento: tenta abrir até 4 vezes antes de dizer que falhou
"$ADB" shell input keyevent KEYCODE_WAKEUP >/dev/null 2>&1 || true
abriu=""
for tentativa in 1 2 3 4; do
  if "$ADB" shell am start -W -n "$PACOTE/.Principal" 2>/dev/null | grep -q "Status: ok"; then abriu=1; break; fi
  echo "  (o aplicativo ainda não abriu; tentando de novo, $tentativa de 4)"
  "$ADB" shell am force-stop "$PACOTE" >/dev/null 2>&1 || true
  sleep 10
done
[ -n "$abriu" ] || erro "O aplicativo não abriu."

passo "Esperando o diário ligar dentro do celular"
"$ADB" forward "tcp:$PORTA" tcp:18090 >/dev/null
for _ in $(seq 1 90); do
  curl -fs -o /dev/null "http://127.0.0.1:$PORTA/criar" && break
  sleep 2
done
curl -fs -o /dev/null "http://127.0.0.1:$PORTA/criar" || erro "O diário não respondeu em 3 minutos."
echo "  ok"

# os pacotes leves de teste: 0.99.1 (bom), 0.99.3 (pelo automático) e 0.99.4 (com defeito: o aplicativo tem de voltar para o anterior)
leve=$(ls dist/teste/MeuDiario-*A-programa-*.zip 2>/dev/null | head -1)
[ -n "$leve" ] || erro "Não achei o pacote leve de teste em dist/teste."
pacotes=$(mktemp -d)
python3 - "$leve" "$pacotes" <<'PY'
import json, sys, zipfile
de, pasta = sys.argv[1:]
for versao, quebrado in (("0.99.1", False), ("0.99.3", False), ("0.99.4", True)):
    with zipfile.ZipFile(de) as a, zipfile.ZipFile(f"{pasta}/{versao}.zip", "w", zipfile.ZIP_DEFLATED) as b:
        for i in a.infolist():
            d = a.read(i)
            if i.filename == "package.json":
                p = json.loads(d)
                p["version"] = versao
                d = json.dumps(p).encode()
            if quebrado and i.filename == "painel/servidor.js":
                d = b"process.exit(3);\n"
            b.writestr(i, d)
PY

falhou=0
ADB="$ADB" LEVE_OK="$pacotes/0.99.1.zip" LEVE_AUTO="$pacotes/0.99.3.zip" LEVE_QUEBRADO="$pacotes/0.99.4.zip" \
  node --experimental-websocket --no-warnings testes/celular.mjs "$PORTA" || falhou=1
rm -rf "$pacotes"

passo "Lembrete: avisos de hoje"
hoje=$(date +%F)
estudos=$("$ADB" shell run-as "$PACOTE" cat files/diario/.estado/lembrar-estudos.json 2>/dev/null || true)
if grep -q "\"data\":\"$hoje\"" <<<"$estudos"; then echo "  ✓ avisos de Estudos de hoje calculados"; else
  echo "  ✗ sem os avisos de Estudos de hoje"
  falhou=1
fi
"$ADB" shell am broadcast -a "$PACOTE.LEMBRETE" -n "$PACOTE/.Lembrete" >/dev/null
sleep 4
avisos=$("$ADB" shell dumpsys notification --noredact 2>/dev/null | tr -d '\r')
if grep -q "Prova do teste: faltam 3 dias" <<<"$avisos"; then echo "  ✓ notificação da prova"; else
  echo "  ✗ faltou a notificação da prova"
  falhou=1
fi
# o dia já tem texto escrito: o "Como foi hoje?" não deve aparecer
if grep -q "Como foi hoje" <<<"$avisos"; then
  echo "  ✗ apareceu o \"Como foi hoje?\" num dia que já tem texto"
  falhou=1
else echo "  ✓ sem o \"Como foi hoje?\" (o dia já tem texto)"; fi

[ "$falhou" = 0 ] && echo -e "\n✓ O aplicativo do celular passou no teste." || erro "O aplicativo do celular tem problemas: veja os ✗ acima."
