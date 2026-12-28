<#
.SYNOPSIS
  Build LinguaPulse into three distinct release targets:
    1. PC / Tablet (Android & iOS Tablet + Windows/Web): lib/main_desktop_tablet.dart
    2. Mobile Android:                                   lib/main_android_mobile.dart
    3. Mobile iOS (run on macOS with Xcode):             lib/main_ios_mobile.dart
#>
param(
  [ValidateSet('all', 'desktopTablet', 'androidMobile', 'iosMobile')]
  [string]$Target = 'all'
)

$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Force -Path 'build/releases/desktop_tablet', 'build/releases/android_mobile', 'build/releases/ios_mobile' | Out-Null

if ($Target -eq 'all' -or $Target -eq 'desktopTablet') {
  Write-Host '==> Building 1/3: PC / Tablet (Windows & Web)...'
  flutter build web --release -t lib/main_desktop_tablet.dart --dart-define=LP_TARGET=desktopTablet
  Copy-Item -Recurse -Force 'build/web/*' 'build/releases/desktop_tablet/'
  if ($IsWindows -or $env:OS -eq 'Windows_NT') {
    flutter build windows --release -t lib/main_desktop_tablet.dart --dart-define=LP_TARGET=desktopTablet
  }
}

if ($Target -eq 'all' -or $Target -eq 'androidMobile') {
  Write-Host '==> Building 2/3: Mobile Android (split-per-abi APK)...'
  flutter build apk --release --split-per-abi -t lib/main_android_mobile.dart --dart-define=LP_TARGET=androidMobile
  Copy-Item -Force 'build/app/outputs/flutter-apk/*.apk' 'build/releases/android_mobile/'
}

if ($Target -eq 'all' -or $Target -eq 'iosMobile') {
  if ($IsMacOS) {
    Write-Host '==> Building 3/3: Mobile iOS (IPA)...'
    flutter build ipa --release -t lib/main_ios_mobile.dart --dart-define=LP_TARGET=iosMobile
    Copy-Item -Force 'build/ios/ipa/*.ipa' 'build/releases/ios_mobile/'
  } else {
    Write-Host '==> Skipping iOS IPA build (requires macOS + Xcode). Entrypoint ready at lib/main_ios_mobile.dart'
  }
}
