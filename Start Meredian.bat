@echo off
cd /d "%~dp0"
if exist "release\win-unpacked\Meredian.exe" (
  start "" "release\win-unpacked\Meredian.exe"
  exit /b 0
)
if not exist "dist\index.html" (
  call npm run build:ui
)
if exist "node_modules\electron\dist\electron.exe" (
  start "" "node_modules\electron\dist\electron.exe" .
  exit /b 0
)
echo Installing Meredian...
call npm install
call npm run build:ui
start "" "node_modules\electron\dist\electron.exe" .
