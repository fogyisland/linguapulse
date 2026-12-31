; Inno Setup script for the LinguaPulse WPF desktop client.
; Built by scripts/build_desktop_releases.ps1 against the self-contained
; dotnet publish output — every file in that folder ships (256 files,
; ~160 MB), so the installer carries the .NET 8 Desktop Runtime inline and
; needs no separate runtime install.

#define MyAppName "LinguaPulse Desktop"
; Version can be overridden from the build script: ISCC /DMyAppVersion=x.y.z
#ifndef MyAppVersion
  #define MyAppVersion "0.7.0"
#endif
#define MyAppPublisher "LinguaPulse"
#define MyAppExeName "LinguaPulse.exe"

[Setup]
AppId={{8E4F2C6A-9B1D-4A7E-B3F5-2C8D1A0E7B42}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppVerName={#MyAppName} {#MyAppVersion}
AppPublisher={#MyAppPublisher}
DefaultDirName={autopf}\LinguaPulse
DefaultGroupName=LinguaPulse
DisableProgramGroupPage=yes
OutputDir=..\build\releases\desktop\wpf
OutputBaseFilename=LinguaPulse.Setup.v{#MyAppVersion}
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
ArchitecturesInstallIn64BitMode=x64compatible
ArchitecturesAllowed=x64compatible
UninstallDisplayIcon={app}\{#MyAppExeName}
MinVersion=10.0

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; \
    GroupDescription: "{cm:AdditionalIcons}"; Flags: unchecked

[Files]
Source: "bin\Release\net8.0-windows\win-x64\publish\*"; \
    DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"
Name: "{group}\{cm:UninstallProgram,{#MyAppName}}"; Filename: "{uninstallexe}"
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; \
    Tasks: desktopicon

[Run]
Filename: "{app}\{#MyAppExeName}"; Description: "{cm:LaunchProgram,{#MyAppName}}"; \
    Flags: nowait postinstall skipifsilent
