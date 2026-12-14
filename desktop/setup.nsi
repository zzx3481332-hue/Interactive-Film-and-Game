Unicode true
RequestExecutionLevel user
!include "MUI2.nsh"
!define APP "云海圣城"
!define UNINST "Software\Microsoft\Windows\CurrentVersion\Uninstall\CloudSanctuary"
Name "${APP}"
OutFile "..\artifacts\CloudSanctuary-Setup.exe"
InstallDir "$LOCALAPPDATA\CloudSanctuary"
SetCompressor /FINAL zlib
BrandingText "云海圣城  ·  互动电影"
!define MUI_ICON "..\artifacts\city.ico"
!define MUI_UNICON "..\artifacts\city.ico"
!define MUI_WELCOMEFINISHPAGE_BITMAP "..\artifacts\wizard.bmp"
!define MUI_WELCOMEPAGE_TITLE "云海圣城 · 断桥"
!define MUI_WELCOMEPAGE_TEXT "安装六幕主片与三个互动片段。主片可离线观看，旁白与支线生成需要联网。$\r$\n$\r$\n每台设备首次联网启用有 20 次对话、6 次视频提交。重装和升级沿用余额。生成视频前会再次确认计费。请先退出正在运行的旧版本。"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\CloudSanctuary.exe"
!define MUI_FINISHPAGE_RUN_TEXT "进入云海圣城"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "SimpChinese"

Section
 SetOutPath "$INSTDIR"
 File "..\artifacts\CloudSanctuary.exe"
 File "..\artifacts\city.ico"
 File "..\artifacts\lib\net462\Microsoft.Web.WebView2.Core.dll"
 File "..\artifacts\lib\net462\Microsoft.Web.WebView2.WinForms.dll"
 File "..\artifacts\build\native\x64\WebView2Loader.dll"
 File /oname=WebView2.LICENSE.txt "..\artifacts\LICENSE.txt"
 File "..\artifacts\access.key"
 File "..\artifacts\node.LICENSE.txt"
 File /oname=runtime.exe "${NODE}"
 File "host.mjs"
 File "使用说明.txt"
 File "..\dist\hold.html"
 File "..\dist\hold.css"
 File "..\dist\hold.mjs"
 File "..\dist\hold-story.mjs"
 File "..\dist\hold-effects.mjs"
 File "..\dist\rail.mjs"
 File "..\dist\world.mjs"
 File "..\dist\fx.mjs"
 File "..\dist\lucide.min.js"
 File "..\dist\lucide.LICENSE.txt"
 SetOutPath "$INSTDIR\media"
 SetCompress off
 File "..\dist\media\city-logo.png"
 File "..\dist\media\city-icon.png"
 File "..\dist\media\city-v2.jpg"
 File "..\dist\media\city-v2.mp4"
 File "..\dist\media\title-theme.mp3"
 File "..\dist\media\cloudhold.mp4"
 File "..\dist\media\touch1.mp4"
 File "..\dist\media\touch2.mp4"
 File "..\dist\media\touch3.mp4"
 File "..\dist\media\press.webm"
 File "..\dist\media\tap.webm"
 File "..\dist\media\drag.webm"
 File "..\dist\media\reel.svg"
 SetCompress auto
 SetOutPath "$INSTDIR"
 WriteUninstaller "$INSTDIR\Uninstall.exe"
 ; Silent test installs outside the user's application directory are isolated.
 IfSilent 0 register
 StrCmp "$INSTDIR" "$LOCALAPPDATA\CloudSanctuary" register done
 register:
 CreateShortCut "$DESKTOP\云海圣城.lnk" "$INSTDIR\CloudSanctuary.exe" "" "$INSTDIR\city.ico" 0
 CreateShortCut "$SMPROGRAMS\云海圣城.lnk" "$INSTDIR\CloudSanctuary.exe" "" "$INSTDIR\city.ico" 0
 CreateShortCut "$SMPROGRAMS\云海圣城（浏览器版）.lnk" "$INSTDIR\CloudSanctuary.exe" "--browser" "$INSTDIR\city.ico" 0
 WriteRegStr HKCU "${UNINST}" "DisplayName" "${APP}"
 WriteRegStr HKCU "${UNINST}" "DisplayVersion" "1.1.7"
 WriteRegStr HKCU "${UNINST}" "DisplayIcon" "$INSTDIR\city.ico,0"
 WriteRegStr HKCU "${UNINST}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
 done:
SectionEnd

Section "Uninstall"
 IfSilent 0 unregister
 StrCmp "$INSTDIR" "$LOCALAPPDATA\CloudSanctuary" unregister files
 unregister:
 Delete "$DESKTOP\云海圣城.lnk"
 Delete "$SMPROGRAMS\云海圣城.lnk"
 Delete "$SMPROGRAMS\云海圣城（浏览器版）.lnk"
 DeleteRegKey HKCU "${UNINST}"
 files:
 Delete "$INSTDIR\city.ico"
 Delete "$INSTDIR\media\city-logo.png"
 Delete "$INSTDIR\media\city-icon.png"
 Delete "$INSTDIR\CloudSanctuary.exe"
 Delete "$INSTDIR\Microsoft.Web.WebView2.Core.dll"
 Delete "$INSTDIR\Microsoft.Web.WebView2.WinForms.dll"
 Delete "$INSTDIR\WebView2Loader.dll"
 Delete "$INSTDIR\WebView2.LICENSE.txt"
 Delete "$INSTDIR\Uninstall.exe"
 Delete "$INSTDIR\runtime.exe"
 Delete "$INSTDIR\access.key"
 Delete "$INSTDIR\node.LICENSE.txt"
 Delete "$INSTDIR\host.mjs"
 Delete "$INSTDIR\使用说明.txt"
 Delete "$INSTDIR\hold.html"
 Delete "$INSTDIR\hold.css"
 Delete "$INSTDIR\hold.mjs"
 Delete "$INSTDIR\hold-story.mjs"
 Delete "$INSTDIR\hold-effects.mjs"
 Delete "$INSTDIR\rail.mjs"
 Delete "$INSTDIR\world.mjs"
 Delete "$INSTDIR\fx.mjs"
 Delete "$INSTDIR\lucide.min.js"
 Delete "$INSTDIR\lucide.LICENSE.txt"
 Delete "$INSTDIR\media\cloudhold.mp4"
 Delete "$INSTDIR\media\cloudview.jpg"
 Delete "$INSTDIR\media\city-v2.jpg"
 Delete "$INSTDIR\media\city-v2.mp4"
 Delete "$INSTDIR\media\title-theme.mp3"
 Delete "$INSTDIR\media\touch1.mp4"
 Delete "$INSTDIR\media\touch2.mp4"
 Delete "$INSTDIR\media\touch3.mp4"
 Delete "$INSTDIR\media\press.webm"
 Delete "$INSTDIR\media\tap.webm"
 Delete "$INSTDIR\media\drag.webm"
 Delete "$INSTDIR\media\reel.svg"
 RMDir "$INSTDIR\media"
 RMDir "$INSTDIR"
SectionEnd
