# Desliga o Meu Diário (o programa, o rclone e a janela do aplicativo) para trocar ou tirar os arquivos.
param([Parameter(Mandatory)][string]$Pasta)
Get-CimInstance Win32_Process -ErrorAction SilentlyContinue |
  Where-Object {
    (($_.Name -in "node.exe", "rclone.exe") -and $_.ExecutablePath -like "$Pasta\*") -or
    ($_.Name -eq "msedge.exe" -and $_.CommandLine -like "*$Pasta\.navegador*")
  } |
  ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
Start-Sleep -Milliseconds 800
