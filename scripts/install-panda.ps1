param(
  [switch]$CreateShortcuts = $true
)

$ErrorActionPreference = "Stop"
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path

Write-Host "=== Installing Panda Studio ===" -ForegroundColor Green
Set-Location $RepoRoot

if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
  throw "Node.js & npm not found. Please install Node.js 20+ first."
}

if (-not (Test-Path (Join-Path $RepoRoot "node_modules\electron"))) {
  Write-Host "Installing Electron & npm packages..."
  npm install
}

if ($CreateShortcuts) {
  $electronExe = Join-Path $RepoRoot "node_modules\electron\dist\electron.exe"
  $icoPath = Join-Path $RepoRoot "build\icon.ico"
  $wsh = New-Object -ComObject WScript.Shell

  foreach ($dir in @(
    "$env:APPDATA\Microsoft\Windows\Start Menu\Programs",
    "$env:USERPROFILE\Desktop"
  )) {
    $lnkPath = Join-Path $dir "Panda Studio.lnk"
    $sc = $wsh.CreateShortcut($lnkPath)
    $sc.TargetPath = $electronExe
    $sc.Arguments = '"' + $RepoRoot + '"'
    $sc.WorkingDirectory = $RepoRoot
    $sc.IconLocation = "$icoPath,0"
    $sc.Description = "Panda Studio"
    $sc.Save()
    Write-Host "Created shortcut: $lnkPath"
  }
}

Write-Host "Done! Run 'npm start' or double-click run-panda.cmd or Desktop 'Panda Studio'." -ForegroundColor Cyan
