@echo off
rem Okul Zil - guncelleme. (Bu dosyada bilerek Turkce harf kullanilmadi.)
title Okul Zil - Guncelleme
rem Guncelleme bu dosyanin kendisini de degistirebilir; bu yuzden gecici bir kopyasindan calisir.
if not "%~1"=="calis" (
  copy /y "%~f0" "%TEMP%\okulzil-guncelle.bat" >nul
  "%TEMP%\okulzil-guncelle.bat" calis "%~dp0."
  exit /b
)
cd /d "%~2"

echo.
echo  ==========================================
echo    Okul Zil ve Pano - Guncelleme
echo  ==========================================
echo.

echo [1/4] Acik olan program kapatiliyor...
taskkill /IM electron.exe /F >nul 2>&1
timeout /t 2 /nobreak >nul

echo [2/4] Yeni surum indiriliyor...
git fetch origin
if errorlevel 1 goto hata_git
rem Ayarlar, sesler ve medya bu klasorde degil; asagidaki komut onlara dokunmaz.
git reset --hard origin/main
if errorlevel 1 goto hata_git

echo [3/4] Gerekli paketler kontrol ediliyor...
call npm.cmd install --no-audit --no-fund
if errorlevel 1 goto hata_npm

echo [4/4] Program aciliyor...
call baslat.bat
echo.
echo  Tamam. Bu pencere birkac saniye icinde kapanacak.
timeout /t 4 >nul
exit /b 0

:hata_git
echo.
echo  HATA: Guncelleme indirilemedi. Internet baglantisini kontrol edin.
echo  Eski surum aciliyor...
call baslat.bat
pause
exit /b 1

:hata_npm
echo.
echo  HATA: Paketler kurulamadi. Internet baglantisini kontrol edin.
pause
exit /b 1
