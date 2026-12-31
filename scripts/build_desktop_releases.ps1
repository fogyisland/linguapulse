<#
.SYNOPSIS
  Build the two native desktop clients into release artifacts:
    1. WPF  -> self-contained publish -> Inno Setup installer (.exe)
    2. Rust -> single exe -> zip
  Quality gate runs first (unit tests + lint); a failed gate blocks packaging.

.PARAMETER Target
  all | wpf | rust

.NOTES
  The mingw ld on this machine cannot link proc-macro dylibs through the
  non-ASCII user-profile path, so every cargo call pins the MSVC toolchain
  explicitly (rustup default is msvc since 2026-12-31; the explicit pin is
  belt-and-suspenders for machines where the default drifted back to gnu).
#>
param(
  [ValidateSet('all', 'wpf', 'rust')]
  [string]$Target = 'all'
)

$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
New-Item -ItemType Directory -Force -Path "$repo\build\releases\desktop\wpf", "$repo\build\releases\desktop\rust" | Out-Null

function Assert-LastExit([string]$Step) {
  if ($LASTEXITCODE -ne 0) {
    throw "Quality gate failed at step: $Step (exit $LASTEXITEXITCODE)".Replace('$LASTEXITEXITCODE', "$LASTEXITCODE")
  }
}

# ==================== 1. Quality gate (local, before packaging) ====================
Write-Host '==> Quality gate: cargo test + clippy -D warnings (msvc toolchain)...'
Push-Location "$repo\client-rust"
try {
  & "$env:USERPROFILE\.cargo\bin\cargo.exe" +stable-x86_64-pc-windows-msvc test --quiet
  Assert-LastExit 'cargo test'
  & "$env:USERPROFILE\.cargo\bin\cargo.exe" +stable-x86_64-pc-windows-msvc clippy --all-targets --quiet -- -D warnings
  Assert-LastExit 'cargo clippy'
} finally {
  Pop-Location
}

Write-Host '==> Quality gate: dotnet test (WPF xunit live smoke, skips without server)...'
dotnet test "$repo\client-wpf\LinguaPulse.Wpf.Tests\LinguaPulse.Wpf.Tests.csproj" --nologo -v q
Assert-LastExit 'dotnet test'

# ==================== 2. Rust -> single exe zip ====================
if ($Target -eq 'all' -or $Target -eq 'rust') {
  Write-Host '==> Building Rust client (release, msvc toolchain)...'
  Push-Location "$repo\client-rust"
  try {
    & "$env:USERPROFILE\.cargo\bin\cargo.exe" +stable-x86_64-pc-windows-msvc build --release --quiet
    Assert-LastExit 'cargo build --release'
  } finally {
    Pop-Location
  }
  $rustVersion = (Select-String -Path "$repo\client-rust\Cargo.toml" -Pattern '^version = "(.+)"').Matches[0].Groups[1].Value
  $rustZip = "$repo\build\releases\desktop\rust\LinguaPulse.Rust.v$rustVersion.zip"
  Compress-Archive -Force -Path "$repo\client-rust\target\release\lingua-pulse.exe" -DestinationPath $rustZip
  Write-Host "    -> $rustZip ($([math]::Round((Get-Item $rustZip).Length / 1MB, 1)) MB)"
}

# ==================== 3. WPF -> publish -> Inno Setup installer ====================
if ($Target -eq 'all' -or $Target -eq 'wpf') {
  Write-Host '==> Publishing WPF client (self-contained, win-x64)...'
  dotnet publish "$repo\client-wpf\LinguaPulse.Wpf.csproj" -c Release -r win-x64 --self-contained true -p:PublishSingleFile=false -v q --nologo
  Assert-LastExit 'dotnet publish'

  $iscc = @(
    "$env:LOCALAPPDATA\Programs\Inno Setup 6\ISCC.exe",
    "${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe",
    "$env:ProgramFiles\Inno Setup 6\ISCC.exe"
  ) | Where-Object { Test-Path $_ } | Select-Object -First 1
  if (-not $iscc) { throw 'Inno Setup 6 (ISCC.exe) not found — install with: winget install JRSoftware.InnoSetup' }

  $wpfVersion = (Select-String -Path "$repo\client-wpf\LinguaPulse.Wpf.csproj" -Pattern '<Version>(.+)</Version>').Matches[0].Groups[1].Value

  Write-Host '==> Compiling Inno Setup installer...'
  & $iscc "/DMyAppVersion=$wpfVersion" /Q "$repo\client-wpf\installer.iss"
  if ($LASTEXITCODE -ne 0) { throw 'ISCC failed' }

  $setup = "$repo\build\releases\desktop\wpf\LinguaPulse.Setup.v$wpfVersion.exe"
  if (-not (Test-Path $setup)) { throw "installer missing: $setup" }
  Write-Host "    -> $setup ($([math]::Round((Get-Item $setup).Length / 1MB, 1)) MB)"
}

Write-Host '==> Desktop releases done.'
