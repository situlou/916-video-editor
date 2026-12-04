# Prepares the 916 video editor plugin on this computer. It never touches the brand (profile folder) or video projects.
# Without -Install it only checks, and prints one line:
#   READY            everything is in place
#   MISSING <names>  programs to install first (node, ffmpeg, ffprobe, python, edge)
#   NEEDS_SETUP      the Python parts and models are not here yet; run again with -Install (about 600 MB, a few minutes)
# With -Install it installs the Python parts and models into ~/.916-video, then prints READY, or FAILED <reason>.
param([switch]$Install, [string]$HomeDir = $HOME)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$root = $PSScriptRoot
$base = Join-Path $HomeDir '.916-video'
$venv = Join-Path $base 'venv'
$py = Join-Path $venv 'Scripts\python.exe'
$models = Join-Path $base 'models'
$marker = Join-Path $base 'ready.txt'

$downloads = @(
  @{ Name = 'selfie_segmenter.tflite'; Hash = '191AC9529AE506EE0BEEFA6B2C945A172DAB9D07D1E802A290A4E4038226658B'; Url = 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite' },
  @{ Name = 'hand_landmarker.task'; Hash = 'FBC2A30080C3C557093B5DDFC334698132EB341044CCEE322CCF8BCF3607CDE1'; Url = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task' }
)
# The marker names what was installed: a new requirements file or model means setting up again.
$requirements = Join-Path $root 'requirements.txt'
$want = (Get-FileHash -LiteralPath $requirements).Hash + ' ' + (($downloads | ForEach-Object { $_.Hash }) -join ' ')

$missing = @()
foreach ($program in 'node', 'ffmpeg', 'ffprobe', 'python') {
  if (-not (Get-Command $program -ErrorAction SilentlyContinue)) { $missing += $program }
}
if (Get-Command node -ErrorAction SilentlyContinue) {
  if ([int]((node --version).TrimStart('v').Split('.')[0]) -lt 22) { $missing += 'node' }
}
$edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path -LiteralPath $_ }
if (-not $edge) { $missing += 'edge' }
if ($missing) { Write-Output ('MISSING ' + (($missing | Select-Object -Unique) -join ' ')); exit 0 }

$ready = (Test-Path -LiteralPath $py) -and (Test-Path -LiteralPath $marker) -and ((Get-Content -LiteralPath $marker -Raw).Trim() -eq $want)
if ($ready) { Write-Output 'READY'; exit 0 }
if (-not $Install) { Write-Output 'NEEDS_SETUP'; exit 0 }

try {
  New-Item -ItemType Directory -Force $base, $models | Out-Null
  if (-not (Test-Path -LiteralPath $py)) {
    python -m venv $venv
    if ($LASTEXITCODE) { throw 'could not create the Python environment' }
  }
  & $py -m pip install --quiet --disable-pip-version-check -r $requirements
  if ($LASTEXITCODE) { throw 'could not install the Python parts' }
  [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
  foreach ($d in $downloads) {
    $model = Join-Path $models $d.Name
    if ((Test-Path -LiteralPath $model) -and (Get-FileHash -LiteralPath $model).Hash -eq $d.Hash) { continue }
    $temp = "$model.part"
    Invoke-WebRequest -UseBasicParsing $d.Url -OutFile $temp
    if ((Get-FileHash -LiteralPath $temp).Hash -ne $d.Hash) { Remove-Item -LiteralPath $temp; throw "the model $($d.Name) is not the expected file" }
    Move-Item -Force -LiteralPath $temp $model
  }
  Set-Content -LiteralPath $marker -Value $want -Encoding ascii
  Write-Output 'READY'
} catch {
  Write-Output "FAILED $($_.Exception.Message)"
}
