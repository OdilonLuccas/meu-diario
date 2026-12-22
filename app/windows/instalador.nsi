;  O instalador do Meu Diário para Windows (montado por montar-pacote.sh, com o NSIS).
;  Instala só para o usuário, sem pedir administrador, em %LOCALAPPDATA%\MeuDiario.
;  Rodar de novo atualiza o programa: as anotações ficam como estão.
Unicode true
SetCompressor /SOLID lzma
Name "Meu Diário"
Caption "Meu Diário ${ROTULO}"
OutFile "${SAIDA}"
InstallDir "$LOCALAPPDATA\MeuDiario"
RequestExecutionLevel user
ShowInstDetails nevershow
ShowUninstDetails nevershow
BrandingText "Meu Diário ${ROTULO} (Windows, teste)"
VIProductVersion "${VERSAO}.0"
VIAddVersionKey /LANG=1046 "ProductName" "Meu Diário"
VIAddVersionKey /LANG=1046 "FileDescription" "Instalador do Meu Diário"
VIAddVersionKey /LANG=1046 "FileVersion" "${VERSAO}"
VIAddVersionKey /LANG=1046 "ProductVersion" "${ROTULO}"
VIAddVersionKey /LANG=1046 "LegalCopyright" "Licença MIT"

!include "MUI2.nsh"
!define MUI_ICON "${PROG}\app\icone.ico"
!define MUI_UNICON "${PROG}\app\icone.ico"
!define MUI_WELCOMEPAGE_TITLE "Meu Diário"
!define MUI_WELCOMEPAGE_TEXT "O seu diário, com biblioteca, locadora, discoteca e metas.$\r$\n$\r$\nVai para o menu Iniciar e para a área de trabalho, e liga junto com o Windows. Não precisa de administrador.$\r$\n$\r$\nJá usa o Meu Diário em outro computador? Depois de instalar, clique em Trazer o meu diário."
!define MUI_FINISHPAGE_RUN
!define MUI_FINISHPAGE_RUN_TEXT "Abrir o Meu Diário"
!define MUI_FINISHPAGE_RUN_FUNCTION Abrir
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "PortugueseBR"

!define CHAVE "Software\Microsoft\Windows\CurrentVersion\Uninstall\MeuDiario"
!define WSCRIPT "$WINDIR\System32\wscript.exe"
!define PS 'powershell.exe -NoProfile -ExecutionPolicy Bypass -File'

Section
  ; se já estiver instalado e ligado, desliga para trocar os arquivos
  InitPluginsDir
  File "/oname=$PLUGINSDIR\parar.ps1" "${PROG}\app\windows\parar.ps1"
  nsExec::Exec '${PS} "$PLUGINSDIR\parar.ps1" -Pasta "$INSTDIR"'
  Pop $0

  ; troca o programa inteiro (assim voltar para uma versão mais antiga não deixa arquivos da nova);
  ; as anotações (_data, posts, capas, fotos, .estado, pessoas, lixeira) não são tocadas
  RMDir /r "$INSTDIR\painel"
  RMDir /r "$INSTDIR\js"
  RMDir /r "$INSTDIR\css"
  RMDir /r "$INSTDIR\config"
  RMDir /r "$INSTDIR\_includes"
  RMDir /r "$INSTDIR\paginas"
  RMDir /r "$INSTDIR\app"
  RMDir /r "$INSTDIR\docs"
  RMDir /r "$INSTDIR\node_modules"
  SetOutPath "$INSTDIR"
  File /r "${PROG}\*.*"
  ; guarda este instalador entre as versões, para poder voltar a ela depois (Ajustes > Atualizações e versões)
  CreateDirectory "$INSTDIR\.estado\versoes"
  StrCmp "$EXEPATH" "$INSTDIR\.estado\versoes\${VERSAO}.exe" +2
    CopyFiles /SILENT "$EXEPATH" "$INSTDIR\.estado\versoes\${VERSAO}.exe"
  ; o diário vazio só na primeira vez
  IfFileExists "$INSTDIR\_data\site.json" pronto
    SetOutPath "$INSTDIR\_data"
    File "${INICIO}\*.json"
  pronto:
  SetOutPath "$INSTDIR"

  CreateShortcut "$DESKTOP\Meu Diário.lnk" "${WSCRIPT}" '"$INSTDIR\app\windows\abrir.vbs"' "$INSTDIR\app\icone.ico"
  CreateShortcut "$SMPROGRAMS\Meu Diário.lnk" "${WSCRIPT}" '"$INSTDIR\app\windows\abrir.vbs"' "$INSTDIR\app\icone.ico"
  CreateShortcut "$SMSTARTUP\Meu Diário (ligar).lnk" "${WSCRIPT}" '"$INSTDIR\app\windows\abrir.vbs" /ligar' "$INSTDIR\app\icone.ico"

  WriteUninstaller "$INSTDIR\Desinstalar.exe"
  WriteRegStr HKCU "${CHAVE}" "DisplayName" "Meu Diário"
  WriteRegStr HKCU "${CHAVE}" "DisplayVersion" "${ROTULO}"
  WriteRegStr HKCU "${CHAVE}" "Publisher" "Meu Diário"
  WriteRegStr HKCU "${CHAVE}" "DisplayIcon" "$INSTDIR\app\icone.ico"
  WriteRegStr HKCU "${CHAVE}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${CHAVE}" "UninstallString" '"$INSTDIR\Desinstalar.exe"'
  WriteRegDWORD HKCU "${CHAVE}" "NoModify" 1
  WriteRegDWORD HKCU "${CHAVE}" "NoRepair" 1
  WriteRegDWORD HKCU "${CHAVE}" "EstimatedSize" ${TAMANHO}
SectionEnd

; atualização pelo próprio diário (instalador com /S): abre de novo no fim
Function .onInstSuccess
  IfSilent 0 +2
  Exec '"${WSCRIPT}" "$INSTDIR\app\windows\abrir.vbs"'
FunctionEnd

Function Abrir
  Exec '"${WSCRIPT}" "$INSTDIR\app\windows\abrir.vbs"'
FunctionEnd

Section "Uninstall"
  MessageBox MB_YESNOCANCEL|MB_ICONQUESTION "Apagar também o que você escreveu neste computador?$\r$\n$\r$\nSim: apaga tudo.$\r$\nNão: tira o programa e guarda as anotações em $INSTDIR.$\r$\n$\r$\nSe a sincronização estiver ligada, o diário continua na sua nuvem." /SD IDYES IDYES tudo IDNO guarda
  Abort
  tudo:
    nsExec::Exec '${PS} "$INSTDIR\app\windows\desinstalar.ps1" -Pasta "$INSTDIR"'
    Goto atalhos
  guarda:
    nsExec::Exec '${PS} "$INSTDIR\app\windows\desinstalar.ps1" -Pasta "$INSTDIR" -Manter'
  atalhos:
  Pop $0
  Delete "$DESKTOP\Meu Diário.lnk"
  Delete "$SMPROGRAMS\Meu Diário.lnk"
  Delete "$SMSTARTUP\Meu Diário (ligar).lnk"
  Delete "$INSTDIR\Desinstalar.exe"
  DeleteRegKey HKCU "${CHAVE}"
SectionEnd
