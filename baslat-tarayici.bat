@echo off
rem Okul Zil - Electron OLMADAN acar: sunucu + Microsoft Edge tam ekran.
rem Electron kurulamadiginda ya da gerekmediginde kullanilir. (Bilerek Turkce harf yok.)
title Okul Zil - Tarayici ile baslat
cd /d "%~dp0"

where node >nul 2>&1
if errorlevel 1 (
  echo  HATA: Node.js bulunamadi. https://nodejs.org adresinden LTS surumunu kurun.
  pause
  exit /b 1
)

if not exist "node_modules\express" (
  echo  Gerekli paketler kuruluyor...
  call npm.cmd install --no-audit --no-fund --ignore-scripts
)

rem Electron ile ayni ayar klasoru: ayarlar, sesler, medya ayni kalir
set "DATA_DIR=%APPDATA%\Okul Zil ve Pano"
set "PORT=3000"

taskkill /IM electron.exe /F >nul 2>&1
echo  Sunucu baslatiliyor...
start "Okul Zil Sunucu (KAPATMAYIN)" /min cmd /c "node server\standalone.js || (echo. & echo  Sunucu bir hatayla kapandi. & pause)"
timeout /t 3 /nobreak >nul

echo  Pano tam ekran aciliyor... (Cikmak icin Alt+F4)
start "" msedge --kiosk "http://localhost:3000/pano/?audio=1" --edge-kiosk-type=fullscreen --autoplay-policy=no-user-gesture-required --no-first-run --user-data-dir="%LOCALAPPDATA%\OkulZilPano"
exit /b 0
