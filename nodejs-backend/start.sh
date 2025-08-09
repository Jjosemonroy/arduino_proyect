#!/bin/bash

echo "========================================"
echo "   Sistema de Sensor Ultrasónico"
echo "   Backend Node.js"
echo "========================================"
echo

echo "Verificando Node.js..."
if ! command -v node &> /dev/null; then
    echo "❌ Error: Node.js no está instalado"
    echo "Por favor instala Node.js desde https://nodejs.org/"
    exit 1
fi

echo "✅ Node.js detectado"
echo

echo "Instalando dependencias..."
npm install
if [ $? -ne 0 ]; then
    echo "❌ Error instalando dependencias"
    exit 1
fi

echo "✅ Dependencias instaladas"
echo

echo "Iniciando servidor Node.js..."
echo "🌐 Servidor disponible en: http://localhost:8000"
echo "📡 WebSocket disponible en: ws://localhost:8000/ws"
echo
echo "Presiona Ctrl+C para detener el servidor"
echo

npm start 