$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot)
$node=(Get-Command node.exe).Source
if ((& $node -p "process.arch + process.version") -ne 'x64v24.18.0') { throw 'Expected Node x64 v24.18.0' }
if ((Get-AuthenticodeSignature $node).Status -ne 'Valid') { throw 'Unverified runtime' }
if ((Get-FileHash artifacts/node.LICENSE.txt).Hash -ne '148EACF7863EF4329224A29398623077200A27194AA075569FAF4A0A85566CA5') { throw 'Missing Node license' }
$sdk='artifacts/webview2-1.0.3537.50.zip'
if (!(Test-Path -LiteralPath $sdk)) {
 Invoke-WebRequest -UseBasicParsing 'https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.3537.50/microsoft.web.webview2.1.0.3537.50.nupkg' -OutFile $sdk
}
if ((Get-FileHash $sdk).Hash -ne '5EA526BBD728ADDA0DA4D31219267E96460494A427E4894C4E09D9F320F4B9AA') { throw 'Unexpected WebView2 SDK' }
& tar.exe -xf $sdk -C artifacts lib/net462/Microsoft.Web.WebView2.Core.dll lib/net462/Microsoft.Web.WebView2.WinForms.dll build/native/x64/WebView2Loader.dll LICENSE.txt
if ($LASTEXITCODE) { throw 'WebView2 extraction failed' }
foreach ($dll in @('lib/net462/Microsoft.Web.WebView2.Core.dll','lib/net462/Microsoft.Web.WebView2.WinForms.dll','build/native/x64/WebView2Loader.dll')) {
 $signed=Get-AuthenticodeSignature "artifacts/$dll"
 if ($signed.Status -ne 'Valid' -or $signed.SignerCertificate.Subject -notmatch '^CN=Microsoft Corporation,') { throw 'Unverified WebView2 DLL' }
}
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /codepage:65001 /out:artifacts\Brand.exe desktop\Brand.cs
if ($LASTEXITCODE) { throw 'Brand compiler build failed' }
& .\artifacts\Brand.exe
if ($LASTEXITCODE) { throw 'Brand resources missing or invalid' }
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /codepage:65001 /platform:x64 /target:winexe /win32icon:artifacts\city.ico /optimize+ /r:artifacts\lib\net462\Microsoft.Web.WebView2.Core.dll /r:artifacts\lib\net462\Microsoft.Web.WebView2.WinForms.dll /out:artifacts\CloudSanctuary.exe desktop\Launch.cs
if ($LASTEXITCODE) { throw 'Launcher build failed' }
& $node desktop/issue.mjs
if ($LASTEXITCODE) { throw 'Pass preparation failed' }
& .\artifacts\nsis\makensis.exe /V2 /INPUTCHARSET UTF8 "/DNODE=$node" desktop\setup.nsi
if ($LASTEXITCODE) { throw 'Setup build failed' }
Get-Item artifacts/CloudSanctuary-Setup.exe | Select-Object Name,Length
(Get-FileHash artifacts/CloudSanctuary-Setup.exe).Hash
