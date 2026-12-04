# Removes the commands and engine. The brand stays unless -RemoveBrand is used. Video projects always stay.
param([switch]$RemoveBrand, [string]$HomeDir = $HOME)
$ErrorActionPreference = 'Stop'
$base = Join-Path $HomeDir '.916-video'
Get-ChildItem -LiteralPath (Join-Path $PSScriptRoot 'skills') -Directory -Filter '916-*' | ForEach-Object {
  $to = Join-Path $HomeDir ".claude\skills\$($_.Name)"
  if (Test-Path -LiteralPath $to) { Remove-Item -Recurse -Force -LiteralPath $to }
}
$current = Join-Path $base 'current'
if (Test-Path -LiteralPath $current) { [IO.Directory]::Delete($current) }
foreach ($name in 'engine', 'venv', 'models') { $p = Join-Path $base $name; if (Test-Path -LiteralPath $p) { Remove-Item -Recurse -Force -LiteralPath $p } }
if ($RemoveBrand) { $p = Join-Path $base 'profile'; if (Test-Path -LiteralPath $p) { Remove-Item -Recurse -Force -LiteralPath $p } }
Write-Host 'Removed.'
