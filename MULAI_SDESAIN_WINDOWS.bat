@echo off
setlocal
cd /d "%~dp0"
echo ================================================
echo       SDESAIN PERCETAKAN - LOCAL DEVELOPMENT
echo ================================================
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js belum terpasang. Install Node.js LTS terlebih dahulu.
  echo https://nodejs.org/
  pause
  exit /b 1
)
where npm >nul 2>nul
if errorlevel 1 (
  echo npm tidak ditemukan. Periksa instalasi Node.js.
  pause
  exit /b 1
)
if not exist .env (
  echo File .env belum ada.
  echo Salin .env.example menjadi .env lalu isi konfigurasi Supabase.
  copy .env.example .env >nul
  echo File .env dibuat dari template. Silakan isi nilainya, lalu jalankan file ini lagi.
  notepad .env
  pause
  exit /b 0
)
if not exist node_modules (
  echo Menginstal dependensi proyek...
  call npm install
  if errorlevel 1 goto failed
)
echo Menjalankan website SDESAIN...
call npm run dev
if errorlevel 1 goto failed
goto end
:failed
echo.
echo Terjadi kendala. Salin pesan error terminal untuk diperiksa.
pause
:end
endlocal
