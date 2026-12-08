@echo off
rem Okul Zil - programi acar. (Bu dosyada bilerek Turkce harf kullanilmadi.)
title Okul Zil - Baslat
cd /d "%~dp0"

where node >nul 2>&1
if errorlevel 1 (
  echo.
  echo  HATA: Node.js bulunamadi. https://nodejs.org adresinden LTS surumunu kurun.
  echo.
  pause
  exit /b 1
)

taskkill /IM electron.exe /F >nul 2>&1

if not exist "node_modules\electron\dist" (
  echo  Ilk acilis: gerekli paketler kuruluyor, birkac dakika surebilir...
  call npm.cmd install --no-audit --no-fund
  if errorlevel 1 (
    echo.
    echo  HATA: Paketler kurulamadi. Internet baglantisini kontrol edin.
    pause
    exit /b 1
  )
)

echo  Okul Zil aciliyor...
rem Program kapanirken hata olursa pencere acik kalir, hatayi okuyabilirsiniz.
start "Okul Zil" /min cmd /c "npm.cmd start || (echo. & echo  Program bir hatayla kapandi. Yukaridaki yaziyi Omer'e gonderin. & pause)"
exit /b 0
