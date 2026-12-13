param([string]$HomeDir='artifacts',[switch]$CheckShortcuts)
$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot)
Add-Type -AssemblyName System.Drawing
$ico=[IO.File]::ReadAllBytes((Resolve-Path 'artifacts/city.ico'))
$sizes=for ($i=0;$i -lt [BitConverter]::ToUInt16($ico,4);$i++) {
 $side=$ico[6+16*$i]
 if ($side) { $side } else { 256 }
}
if (($sizes -join ',') -ne '16,24,32,48,64,128,256') {throw 'Unexpected icon sizes'}
$targets=@('artifacts/CloudSanctuary-Setup.exe',"$HomeDir/CloudSanctuary.exe")
if ($HomeDir -ne 'artifacts') {
 $targets+="$HomeDir/Uninstall.exe"
 foreach ($png in 'city-logo.png','city-icon.png') {
  if ((Get-FileHash "$HomeDir/media/$png").Hash -ne (Get-FileHash "dist/media/$png").Hash) {throw "Unexpected installed $png"}
 }
 if ((Get-FileHash "$HomeDir/city.ico").Hash -ne (Get-FileHash 'artifacts/city.ico').Hash) {throw 'Shortcut artwork mismatch'}
}
foreach ($target in $targets) {
 $icon=[Drawing.Icon]::ExtractAssociatedIcon((Resolve-Path $target).Path)
 $reference=New-Object Drawing.Icon((Resolve-Path 'artifacts/city.ico').Path,$icon.Width,$icon.Height)
 $actual=$icon.ToBitmap()
 $expected=$reference.ToBitmap()
 try {
  for ($y=0;$y -lt $icon.Height;$y++) {
   for ($x=0;$x -lt $icon.Width;$x++) {
    if ($actual.GetPixel($x,$y).ToArgb() -ne $expected.GetPixel($x,$y).ToArgb()) {throw "Wrong embedded icon: $target"}
   }
  }
  "Verified embedded icon: $target"
 } finally { $expected.Dispose(); $actual.Dispose(); $reference.Dispose(); $icon.Dispose() }
}
if ($CheckShortcuts) {
 $shell=New-Object -ComObject WScript.Shell
 foreach ($folder in 'DesktopDirectory','Programs') {
  $linkPath=Join-Path ([Environment]::GetFolderPath($folder)) (-join [char[]](0x4e91,0x6d77,0x5723,0x57ce))
  $link=$shell.CreateShortcut((Resolve-Path -LiteralPath "$linkPath.lnk").Path)
  if ($link.TargetPath -ne "$HomeDir\CloudSanctuary.exe" -or $link.IconLocation -ne "$HomeDir\city.ico,0") {throw "Incorrect $folder shortcut"}
  "Verified $folder shortcut"
 }
}
