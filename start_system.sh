#!/bin/bash

echo "========================================"
echo "   Sistema de Sensor Ultrasónico"
echo "========================================"
echo

# Verificar Python
if ! command -v python3 &> /dev/null; then
    echo "ERROR: Python3 no está instalado"
    echo "Por favor instala Python 3.8+ desde https://python.org"
    exit 1
fi

echo "Verificando dependencias..."
cd backend
pip3 install -r requirements.txt > /dev/null 2>&1
if [ $? -ne 0 ]; then
    echo "ERROR: No se pudieron instalar las dependencias"
    echo "Ejecuta manualmente: pip3 install -r requirements.txt"
    exit 1
fi

echo
echo "========================================"
echo "   Iniciando Backend FastAPI..."
echo "========================================"
echo
echo "IMPORTANTE: Asegúrate de que:"
echo "1. El Arduino esté conectado por USB"
echo "2. El puerto serial esté configurado en main.py"
echo "3. El sensor HC-SR04 esté conectado correctamente"
echo
echo "El sistema estará disponible en:"
echo "- Backend: http://localhost:8000"
echo "- API Docs: http://localhost:8000/docs"
echo "- Frontend: Abre frontend/index.html en tu navegador"
echo
echo "Presiona Ctrl+C para detener el servidor"
echo "========================================"
echo

python3 run.py 