param([Parameter(Mandatory)][string]$Makensis)

$ErrorActionPreference = 'Stop'
$compiler = (Resolve-Path -LiteralPath $Makensis).Path
$hook = (Resolve-Path -LiteralPath "$PSScriptRoot/../src-tauri/windows/update-hooks.nsh").Path
$parent = (Resolve-Path -LiteralPath ([IO.Path]::GetTempPath())).Path.TrimEnd('\')
$root = Join-Path $parent ('orbit-update-hook-' + [guid]::NewGuid().ToString('N'))
$null = New-Item -ItemType Directory -Path $root
$root = (Resolve-Path -LiteralPath $root).Path
if ((Split-Path -Parent $root) -ne $parent -or (Split-Path -Leaf $root) -notmatch '^orbit-update-hook-[a-f0-9]{32}$') {
  throw 'Unexpected temporary directory.'
}

try {
  $installed = Join-Path $root 'installed'
  $null = New-Item -ItemType Directory -Path $installed
  $program = Join-Path $installed 'orbit-test.exe'
  $ready = Join-Path $root 'process-ready.txt'
  $probe = Join-Path $root 'probe.exe'
  $uninstaller = Join-Path $root 'uninstall.exe'
  $replacement = Join-Path $root 'replacement.txt'
  $source = Join-Path $root 'holder.cs'
  @'
using System;
using System.IO;
using System.Threading;

class FileHolder {
    static void Main(string[] args) {
        using (var handle = args.Length == 2 ? null : File.Open(args[2], FileMode.Open,
                FileAccess.Read, args[3] == "shared" ? FileShare.ReadWrite : FileShare.Read)) {
            File.WriteAllText(args[0], "ready");
            Thread.Sleep(Int32.Parse(args[1]));
        }
    }
}
'@ | Set-Content -LiteralPath $source -Encoding utf8NoBOM
  & "$env:WINDIR/Microsoft.NET/Framework64/v4.0.30319/csc.exe" /nologo "/out:$program" $source
  if ($LASTEXITCODE -ne 0) { throw 'Failed to build the test executable.' }
  $reader = Join-Path $root 'reader.exe'
  Copy-Item -LiteralPath $program -Destination $reader
  $original = (Get-FileHash -LiteralPath $program).Hash
  Set-Content -LiteralPath $replacement -Value 'installed replacement' -NoNewline
  $updated = (Get-FileHash -LiteralPath $replacement).Hash

  $script = Join-Path $root 'probe.nsi'
  @'
Unicode true
Name "ORBIT update hook test"
OutFile "${PROBE}"
InstallDir "${INSTALLED}"
RequestExecutionLevel user
SilentInstall silent
SilentUnInstall silent
!include "LogicLib.nsh"
!macro CheckIfAppIsRunning executablePath productName
  !error "ORBIT must replace the template's file check."
!macroend
!include "${HOOK}"
LoadLanguageFile "${NSISDIR}\Contrib\Language files\English.nlf"
LoadLanguageFile "${NSISDIR}\Contrib\Language files\Spanish.nlf"
Section
  SetOutPath "$INSTDIR"
  !insertmacro CheckIfAppIsRunning "$INSTDIR\orbit-test.exe" "ORBIT"
  File /oname=orbit-test.exe "${REPLACEMENT}"
  WriteUninstaller "${UNINSTALLER}"
SectionEnd
Section Uninstall
  !insertmacro NSIS_HOOK_PREUNINSTALL
  !insertmacro CheckIfAppIsRunning "${INSTALLED}\orbit-test.exe" "ORBIT"
  ClearErrors
  Delete "${INSTALLED}\orbit-test.exe"
  IfErrors 0 +2
    SetErrorLevel 2
SectionEnd
'@ | Set-Content -LiteralPath $script -Encoding utf8NoBOM
  & $compiler -INPUTCHARSET UTF8 -V2 "-DPROBE=$probe" "-DINSTALLED=$installed" "-DHOOK=$hook" "-DREPLACEMENT=$replacement" "-DUNINSTALLER=$uninstaller" $script
  if ($LASTEXITCODE -ne 0) { throw 'Failed to compile the NSIS hook.' }

  function Invoke-Probe([int]$ExpectedExit, [string]$Installer = $probe) {
    $process = if ($Installer -eq $uninstaller) {
      Start-Process -FilePath $Installer -ArgumentList "_?=$root" -WindowStyle Hidden -PassThru
    } else {
      Start-Process -FilePath $Installer -WindowStyle Hidden -PassThru
    }
    try {
      if (!$process.WaitForExit(55000)) { throw 'The installer probe timed out.' }
      if ($process.ExitCode -ne $ExpectedExit) {
        throw "Unexpected installer result: $($process.ExitCode), expected $ExpectedExit."
      }
    } finally {
      if (!$process.HasExited) { $process.Kill(); $process.WaitForExit() }
      $process.Dispose()
    }
  }

  function Invoke-WhileRunning([int]$Milliseconds, [string]$Mode, [int]$ExpectedExit, [bool]$MustExit, [string]$Installer = $probe) {
    if (Test-Path -LiteralPath $ready) { Remove-Item -LiteralPath $ready }
    Copy-Item -LiteralPath $reader -Destination $program -Force
    $start = [Diagnostics.ProcessStartInfo]::new($(if ($Mode -eq 'running') { $program } else { $reader }))
    $start.UseShellExecute = $false
    $start.CreateNoWindow = $true
    $start.ArgumentList.Add($ready)
    $start.ArgumentList.Add([string]$Milliseconds)
    if ($Mode -ne 'running') {
      $start.ArgumentList.Add($program)
      $start.ArgumentList.Add($Mode)
    }
    $holder = [Diagnostics.Process]::Start($start)
    try {
      $deadline = [Diagnostics.Stopwatch]::StartNew()
      while (!(Test-Path -LiteralPath $ready) -and !$holder.HasExited -and $deadline.ElapsedMilliseconds -lt 5000) {
        Start-Sleep -Milliseconds 25
      }
      if (!(Test-Path -LiteralPath $ready) -or $holder.HasExited) { throw 'The test process failed to start.' }
      Invoke-Probe $ExpectedExit $Installer
      if ($MustExit -ne $holder.HasExited) { throw "Unexpected holder state for $Mode." }
      $expectedHash = if ($ExpectedExit -eq 0) { $updated } else { $original }
      if ((Get-FileHash -LiteralPath $program).Hash -cne $expectedHash) {
        throw "Unexpected executable contents after testing $Mode."
      }
    } finally {
      if (!$holder.HasExited) { $holder.Kill(); $holder.WaitForExit() }
      $holder.Dispose()
    }
  }

  Remove-Item -LiteralPath $program
  Invoke-Probe 0
  if ((Get-FileHash -LiteralPath $program).Hash -cne $updated) { throw 'Fresh installation did not copy the executable.' }
  Invoke-WhileRunning 4000 'running' 0 $true
  Invoke-WhileRunning 4000 'blocked' 0 $true
  Invoke-WhileRunning 60000 'blocked' 1 $false
  Invoke-WhileRunning 60000 'shared' 0 $false
  Invoke-WhileRunning 60000 'running' 1 $false $uninstaller
  Invoke-Probe 0 $uninstaller
  if (Test-Path -LiteralPath $program) { throw 'The uninstaller did not remove the closed executable.' }
  Invoke-Probe 0
  Write-Output 'NSIS: clean install, delayed process exit, transient and persistent locks, shared read, uninstall and retry passed.'
} finally {
  if ((Resolve-Path -LiteralPath $root).Path -eq $root -and (Split-Path -Parent $root) -eq $parent) {
    Remove-Item -LiteralPath $root -Recurse -Force
  }
}
