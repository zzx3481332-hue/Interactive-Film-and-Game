$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot)
$node=(Get-Command node.exe).Source
if ((& $node -p "process.arch + process.version") -ne 'x64v24.18.0') { throw 'Expected Node x64 v24.18.0' }
if ((Get-AuthenticodeSignature $node).Status -ne 'Valid') { throw 'Unverified runtime' }
if ((Get-FileHash artifacts/node.LICENSE.txt).Hash -ne '148EACF7863EF4329224A29398623077200A27194AA075569FAF4A0A85566CA5') { throw 'Missing Node license' }
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /codepage:65001 /target:winexe /optimize+ /out:artifacts\CloudSanctuary.exe desktop\Launch.cs
if ($LASTEXITCODE) { throw 'Launcher build failed' }
& $node desktop/issue.mjs
if ($LASTEXITCODE) { throw 'Pass preparation failed' }
& .\artifacts\nsis\makensis.exe /V2 /INPUTCHARSET UTF8 "/DNODE=$node" desktop\setup.nsi
if ($LASTEXITCODE) { throw 'Setup build failed' }
Get-Item artifacts/CloudSanctuary-Setup.exe | Select-Object Name,Length
(Get-FileHash artifacts/CloudSanctuary-Setup.exe).Hash
