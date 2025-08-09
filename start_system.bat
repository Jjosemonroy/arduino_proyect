@echo off
echo ========================================
echo    Sistema de Sensor Ultrasónico
echo ========================================
echo.

echo Verificando Python...
python --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Python no está instalado o no está en el PATH
    echo Por favor instala Python 3.8+ desde https://python.org
    pause
    exit /b 1
)

echo Verificando dependencias...
cd backend
pip install -r requirements.txt >nul 2>&1
if errorlevel 1 (
    echo ERROR: No se pudieron instalar las dependencias
    echo Ejecuta manualmente: pip install -r requirements.txt
    pause
    exit /b 1
)

echo.
echo ========================================
echo    Detectando puertos Arduino...
echo ========================================
python list_ports.py
echo.

echo.
echo ========================================
echo    Iniciando Backend FastAPI...
echo ========================================
echo.
echo IMPORTANTE: Asegúrate de que:
echo 1. El Arduino esté conectado por USB
echo 2. El puerto serial esté configurado en main.py
echo 3. El sensor HC-SR04 esté conectado correctamente
echo.
echo El sistema estará disponible en:
echo - Backend: http://localhost:8000
echo - API Docs: http://localhost:8000/docs
echo - Frontend: Abre frontend/index.html en tu navegador
echo.
echo Presiona Ctrl+C para detener el servidor
echo ========================================
echo.

python run.py

pause 