# Tira o Meu Diário. Chamado pelo desinstalador (Desinstalar.exe), que já perguntou o que apagar.
#   -Manter: tira o programa e guarda as anotações na mesma pasta
param([Parameter(Mandatory)][string]$Pasta, [switch]$Manter)
& "$PSScriptRoot\parar.ps1" -Pasta $Pasta
if (-not $Manter) {
  Remove-Item $Pasta -Recurse -Force -ErrorAction SilentlyContinue
  exit
}
$anotacoes = @("_data", "posts", "capas", "fotos", ".estado", "pessoas", "lixeira")
Get-ChildItem $Pasta -Force | Where-Object { $anotacoes -notcontains $_.Name } |
  Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
