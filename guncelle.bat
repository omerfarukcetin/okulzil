@echo off
chcp 65001 >nul
title Okul Zil - Güncelleme
rem Güncelleme bu dosyanın kendisini de değiştirebilir; bu yüzden geçici bir kopyasından çalışır.
if not "%~1"=="calis" (
  copy /y "%~f0" "%TEMP%\okulzil-guncelle.bat" >nul
  "%TEMP%\okulzil-guncelle.bat" calis "%~dp0"
  exit /b
)
cd /d "%~2"

echo.
echo  ==========================================
echo    Okul Zil ve Pano - Güncelleme
echo  ==========================================
echo.

echo [1/4] Açık olan program kapatılıyor...
taskkill /IM electron.exe /F >nul 2>&1
timeout /t 2 /nobreak >nul

echo [2/4] Yeni sürüm indiriliyor...
git fetch origin
if errorlevel 1 goto hata_git
rem Ayarlar, sesler ve medya bu klasörde değil; aşağıdaki komut onlara dokunmaz.
git reset --hard origin/main
if errorlevel 1 goto hata_git

echo [3/4] Gerekli paketler kontrol ediliyor...
call npm install --no-audit --no-fund
if errorlevel 1 goto hata_npm

echo [4/4] Program açılıyor...
start "Okul Zil" /min cmd /c "npm start"
echo.
echo  Tamam. Bu pencere birkaç saniye içinde kapanacak.
timeout /t 4 >nul
exit /b 0

:hata_git
echo.
echo  HATA: Güncelleme indirilemedi. İnternet bağlantısını kontrol edin.
echo  Eski sürüm açılıyor...
start "Okul Zil" /min cmd /c "npm start"
pause
exit /b 1

:hata_npm
echo.
echo  HATA: Paketler kurulamadı. İnternet bağlantısını kontrol edin.
pause
exit /b 1
