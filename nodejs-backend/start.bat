@echo off
echo ========================================
echo    Sistema de Sensor Ultrasónico
echo    Backend Node.js
echo ========================================
echo.

echo Verificando Node.js...
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Error: Node.js no está instalado
    echo Por favor instala Node.js desde https://nodejs.org/
    pause
    exit /b 1
)

echo ✅ Node.js detectado
echo.

echo Instalando dependencias...
npm install
if errorlevel 1 (
    echo ❌ Error instalando dependencias
    pause
    exit /b 1
)

echo ✅ Dependencias instaladas
echo.

echo Iniciando servidor Node.js...
echo 🌐 Servidor disponible en: http://localhost:8000
echo 📡 WebSocket disponible en: ws://localhost:8000/ws
echo.
echo Presiona Ctrl+C para detener el servidor
echo.

npm start 