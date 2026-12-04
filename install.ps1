# Installs the 916 commands for this Windows user. It never touches the profile folder.
param([switch]$Yes, [string]$HomeDir = $HOME)
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$base = Join-Path $HomeDir '.916-video'
$version = (Get-Content -LiteralPath (Join-Path $root 'VERSION') -Raw).Trim()
foreach ($program in 'node', 'ffmpeg', 'ffprobe', 'python') {
  if (-not (Get-Command $program -ErrorAction SilentlyContinue)) { throw "Missing program: $program" }
}
Write-Host "This installs version $version in $base and the 916 commands in $HomeDir\.claude\skills."
Write-Host 'Python parts use about 600 MB; MediaPipe models add about 10 MB. The speech model adds about 1.5 GB the first time, if it is not here yet.'
if (-not $Yes -and (Read-Host 'Continue? (y/n)') -ne 'y') { exit 1 }

$venv = Join-Path $base 'venv'
$py = Join-Path $venv 'Scripts\python.exe'
New-Item -ItemType Directory -Force $base | Out-Null
if (-not (Test-Path -LiteralPath $py)) { python -m venv $venv; if ($LASTEXITCODE) { throw 'Could not create the Python environment.' } }
& $py -m pip install --quiet --disable-pip-version-check -r (Join-Path $root 'requirements.txt')
if ($LASTEXITCODE) { throw 'Could not install the Python parts.' }

$models = Join-Path $base 'models'
New-Item -ItemType Directory -Force $models | Out-Null
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$downloads = @(
  @{ Name = 'selfie_segmenter.tflite'; Hash = '191AC9529AE506EE0BEEFA6B2C945A172DAB9D07D1E802A290A4E4038226658B'; Url = 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite' },
  @{ Name = 'hand_landmarker.task'; Hash = 'FBC2A30080C3C557093B5DDFC334698132EB341044CCEE322CCF8BCF3607CDE1'; Url = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task' }
)
foreach ($d in $downloads) {
  $model = Join-Path $models $d.Name
  if ((Test-Path -LiteralPath $model) -and (Get-FileHash -LiteralPath $model).Hash -eq $d.Hash) { continue }
  $temp = "$model.part"
  Invoke-WebRequest -UseBasicParsing $d.Url -OutFile $temp
  if ((Get-FileHash -LiteralPath $temp).Hash -ne $d.Hash) { Remove-Item -LiteralPath $temp; throw "The model $($d.Name) is not the expected file." }
  Move-Item -Force -LiteralPath $temp $model
}

# Copy to a new folder first, then switch. Old versions stay for old projects.
$engines = Join-Path $base 'engine'
$target = Join-Path $engines $version
$staging = Join-Path $engines ".new-$PID"
New-Item -ItemType Directory -Force $engines | Out-Null
Copy-Item -Recurse -LiteralPath (Join-Path $root 'engine') $staging
if (Test-Path -LiteralPath $target) { Remove-Item -Recurse -Force -LiteralPath $target }
Move-Item -LiteralPath $staging $target
$current = Join-Path $base 'current'
if (Test-Path -LiteralPath $current) { [IO.Directory]::Delete($current) }
New-Item -ItemType Junction -Path $current -Target $target | Out-Null

$skills = Join-Path $HomeDir '.claude\skills'
New-Item -ItemType Directory -Force $skills | Out-Null
Get-ChildItem -LiteralPath (Join-Path $root 'skills') -Directory -Filter '916-*' | ForEach-Object {
  $to = Join-Path $skills $_.Name
  New-Item -ItemType Directory -Force $to | Out-Null
  Copy-Item -Force -LiteralPath (Join-Path $_.FullName 'SKILL.md') (Join-Path $to 'SKILL.md')
}
Write-Host 'Done. Open a new Claude chat and type /916-brand.'
