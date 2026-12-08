@echo off
chcp 65001 >nul
cd /d "%~dp0"
taskkill /IM electron.exe /F >nul 2>&1
if not exist node_modules\electron (
  echo İlk açılış: paketler kuruluyor, birkaç dakika sürebilir...
  call npm install --no-audit --no-fund
)
start "Okul Zil" /min cmd /c "npm start"
