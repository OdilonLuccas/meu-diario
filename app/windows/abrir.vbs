' Abre o Meu Diario no Windows: liga o programa, se ainda nao estiver ligado, e abre a janela do aplicativo.
'   abrir.vbs          liga e abre
'   abrir.vbs /ligar   so liga (e o que roda quando o Windows inicia)
Option Explicit
Dim sh, fso, raiz, log, i
Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
raiz = fso.GetParentFolderName(fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName)))
log = sh.ExpandEnvironmentStrings("%TEMP%") & "\meudiario.log"

Function NoAr()
  Dim h
  On Error Resume Next
  Set h = CreateObject("WinHttp.WinHttpRequest.5.1")
  h.Option(6) = False ' sem seguir o redirecionamento
  h.SetTimeouts 1000, 1000, 2000, 2000
  h.Open "GET", "http://127.0.0.1:8090/app/manifest.webmanifest", False
  h.Send
  If Err.Number <> 0 Then Exit Function
  ' 200, ou o aviso de que o endereco certo e meudiario.localhost
  NoAr = (h.Status = 200) Or (h.Status = 303 And InStr(h.GetResponseHeader("Location"), "/app/manifest.webmanifest") > 0)
End Function

If Not NoAr() Then
  sh.CurrentDirectory = raiz
  sh.Run "cmd /c """"" & raiz & "\node\node.exe"" painel\servidor.js > """ & log & """ 2>&1""", 0, False
  For i = 1 To 60
    WScript.Sleep 500
    If NoAr() Then Exit For
  Next
  If Not NoAr() Then
    MsgBox "O Meu Diario nao ligou. Veja o motivo em " & log, 48, "Meu Diario"
    WScript.Quit 1
  End If
End If

If WScript.Arguments.Count = 0 Then
  sh.Run "msedge --app=http://meudiario.localhost:8090/blog/ --user-data-dir=""" & raiz & "\.navegador"" --no-first-run --no-default-browser-check", 1, False
End If
