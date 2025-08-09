// Configuración centralizada para el backend Node.js
module.exports = {
    // Configuración del servidor
    server: {
        port: process.env.PORT || 8000,
        host: '0.0.0.0'
    },
    
    // Configuración del Arduino
    arduino: {
        baudRate: 9600,
        manualPort: null, // Dejar en null para detección automática
        // manualPort: 'COM3', // Descomenta y cambia por tu puerto si es necesario
        timeout: 1000,
        retryInterval: 5000 // Reintentar conexión cada 5 segundos
    },
    
    // Configuración de WebSocket
    websocket: {
        path: '/ws',
        maxConnections: 100
    },
    
    // Configuración de CORS
    cors: {
        origins: ['*'],
        credentials: true
    },
    
    // Configuración de logs
    logging: {
        level: process.env.LOG_LEVEL || 'info',
        enableConsole: true,
        enableFile: false
    },
    
    // Configuración de IPv6
    ipv6: {
        enableLocalDetection: true,
        fallbackAddress: 'fe80::1a2b:3c4d:5e6f:7890'
    },
    
    // Configuración de datos
    data: {
        updateInterval: 500, // ms
        maxHistorySize: 1000
    }
}; 