require('dotenv').config();
const express = require('express');
const http = require('http');
const https = require('https');
const WebSocket = require('ws');
const cors = require('cors');
const { SerialPort } = require('serialport');
const { ReadlineParser } = require('@serialport/parser-readline');
const os = require('os');
const path = require('path');
const fs = require('fs');

// Importar middlewares de seguridad
const { 
    apiLimiter, 
    wsLimiter, 
    helmetConfig, 
    requestLogger, 
    validateIP, 
    corsOptions, 
    securityMiddleware 
} = require('./middleware/security');

// Importar middleware de autenticación
const { authenticateToken, requireRole } = require('./middleware/auth');

// Importar rutas de autenticación
const authRoutes = require('./routes/auth');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Configurar middlewares de seguridad
app.use(helmetConfig);
app.use(securityMiddleware);
app.use(requestLogger);
// app.use(validateIP); // Deshabilitado temporalmente para desarrollo

// Configurar CORS mejorado
app.use(cors(corsOptions));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting para API
app.use('/api/', apiLimiter);

// Servir archivos estáticos
app.use(express.static(path.join(__dirname, '../frontend')));

// Rutas de autenticación
app.use('/auth', authRoutes);

// Ruta específica para el frontend
app.get('/dashboard-minimal', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/dashboard-minimal.html'));
});

app.get('/dashboard-futuristic', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/dashboard-futuristic.html'));
});

app.get('/dashboard-technical', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/dashboard-technical.html'));
});

// Variables globales
let connectedClients = [];
let arduinoData = {
    distance: 0,
    timestamp: "",
    ipv6_address: ""
};
let serialConnection = null;
let isReading = false;
let manualPort = null; // Dejar en null para detección automática

// Función para obtener dirección IPv6 local
function getLocalIPv6Address() {
    try {
        const interfaces = os.networkInterfaces();
        
        for (const name of Object.keys(interfaces)) {
            for (const interface of interfaces[name]) {
                // Buscar direcciones IPv6 locales (fe80::)
                if (interface.family === 'IPv6' && interface.address.startsWith('fe80::')) {
                    console.log(`✅ Dirección IPv6 local detectada: ${interface.address}`);
                    return interface.address;
                }
            }
        }
        
        // Si no se encuentra fe80::, buscar cualquier IPv6
        for (const name of Object.keys(interfaces)) {
            for (const interface of interfaces[name]) {
                if (interface.family === 'IPv6') {
                    console.log(`✅ Dirección IPv6 detectada: ${interface.address}`);
                    return interface.address;
                }
            }
        }
        
        // Fallback: usar localhost IPv6
        console.log("⚠️ No se detectó IPv6 local, usando ::1");
        return "::1";
        
    } catch (error) {
        console.error(`Error obteniendo IPv6 local: ${error}`);
        // Fallback a dirección simulada
        return "fe80::1a2b:3c4d:5e6f:7890";
    }
}

// Función para detectar puerto Arduino
async function detectArduinoPort() {
    try {
        const ports = await SerialPort.list();
        const arduinoPorts = [];
        
        for (const port of ports) {
            // Filtrar por descripción común de Arduino
            const description = port.manufacturer?.toLowerCase() || '';
            if (description.includes('arduino') || 
                description.includes('usb serial') || 
                description.includes('ch340') || 
                description.includes('cp210x')) {
                arduinoPorts.push(port.path);
                console.log(`Puerto Arduino detectado: ${port.path} - ${port.manufacturer}`);
            }
        }
        
        // Si no se encuentra Arduino específico, usar el primer puerto disponible
        if (arduinoPorts.length === 0) {
            const availablePorts = ports.map(p => p.path);
            if (availablePorts.length > 0) {
                console.log(`No se detectó Arduino específico. Puertos disponibles: ${availablePorts}`);
                return availablePorts[0];
            } else {
                throw new Error("No se encontraron puertos seriales disponibles");
            }
        }
        
        return arduinoPorts[0];
        
    } catch (error) {
        console.error(`Error detectando puertos: ${error}`);
        throw error;
    }
}

// Función para leer datos del Arduino
async function readArduinoData() {
    try {
        // Usar puerto manual si está configurado, sino detectar automáticamente
        let port;
        if (manualPort) {
            port = manualPort;
            console.log(`Usando puerto manual configurado: ${port}`);
        } else {
            port = await detectArduinoPort();
            console.log(`Puerto detectado automáticamente: ${port}`);
        }
        
        // Configurar conexión serial
        serialConnection = new SerialPort({
            path: port,
            baudRate: 9600,
            autoOpen: false
        });
        
        const parser = serialConnection.pipe(new ReadlineParser({ delimiter: '\r\n' }));
        
        serialConnection.open((error) => {
            if (error) {
                console.error(`Error abriendo puerto serial: ${error}`);
                return;
            }
            
            console.log(`✅ Conectado al Arduino en puerto: ${port}`);
            isReading = true;
            
            // Obtener IPv6 local una sola vez
            const localIPv6 = getLocalIPv6Address();
            
            parser.on('data', (line) => {
                if (isReading && line && !isNaN(parseFloat(line))) {
                    const distance = parseFloat(line);
                    
                    // Actualizar datos globales
                    arduinoData = {
                        distance: distance,
                        timestamp: new Date().toISOString(),
                        ipv6_address: localIPv6
                    };
                    
                    console.log(`Datos recibidos: ${JSON.stringify(arduinoData)}`);
                    
                    // Enviar a todos los clientes WebSocket conectados
                    broadcastData(arduinoData);
                }
            });
        });
        
        serialConnection.on('error', (error) => {
            console.error(`Error de conexión serial: ${error}`);
        });
        
    } catch (error) {
        console.error(`Error general: ${error}`);
        console.log("Asegúrate de que el Arduino esté conectado y el puerto sea correcto");
    }
}

// Función para enviar datos a todos los clientes WebSocket
function broadcastData(data) {
    if (connectedClients.length > 0) {
        const message = JSON.stringify(data);
        connectedClients.forEach((client) => {
            if (client.readyState === WebSocket.OPEN) {
                client.send(message);
            }
        });
    }
}

// Manejo de conexiones WebSocket
wss.on('connection', (ws) => {
    connectedClients.push(ws);
    console.log(`Cliente conectado. Total de clientes: ${connectedClients.length}`);
    
    // Enviar datos actuales inmediatamente
    ws.send(JSON.stringify(arduinoData));
    
    ws.on('close', () => {
        connectedClients = connectedClients.filter(client => client !== ws);
        console.log(`Cliente desconectado. Clientes activos: ${connectedClients.length}`);
    });
    
    ws.on('error', (error) => {
        console.error(`Error en WebSocket: ${error}`);
        connectedClients = connectedClients.filter(client => client !== ws);
    });
});

// Endpoints API con autenticación
app.get('/', (req, res) => {
    res.json({ 
        message: "Sistema de Sensor Ultrasónico - Backend Node.js",
        version: "2.0.0",
        features: [
            "Autenticación JWT",
            "Rate Limiting",
            "Headers de Seguridad",
            "IPv6 Support",
            "WebSocket Seguro"
        ]
    });
});

// Endpoints públicos (sin autenticación)
app.get('/api/status', (req, res) => {
    res.json({
        status: "running",
        connected_clients: connectedClients.length,
        arduino_connected: serialConnection !== null && serialConnection.isOpen,
        last_data: arduinoData,
        security: {
            rate_limiting: "enabled",
            jwt_auth: "enabled",
            ipv6_support: "enabled"
        }
    });
});

// Endpoints protegidos (requieren autenticación)
app.get('/api/data', authenticateToken, (req, res) => {
    res.json({
        ...arduinoData,
        user: req.user.username,
        timestamp: new Date().toISOString()
    });
});

app.get('/api/admin/system', authenticateToken, requireRole('admin'), (req, res) => {
    res.json({
        system_info: {
            uptime: process.uptime(),
            memory: process.memoryUsage(),
            platform: process.platform,
            node_version: process.version
        },
        arduino_info: {
            port: serialConnection ? serialConnection.path : null,
            baud_rate: 9600,
            is_open: serialConnection ? serialConnection.isOpen : false
        },
        security_info: {
            connected_clients: connectedClients.length,
            rate_limiting_enabled: true,
            jwt_enabled: true
        }
    });
});

// Iniciar lectura del Arduino al arrancar
async function startArduinoReading() {
    try {
        await readArduinoData();
    } catch (error) {
        console.error(`Error iniciando lectura Arduino: ${error}`);
    }
}

// Manejo de cierre graceful mejorado
process.on('SIGINT', () => {
    console.log('\n🔄 Cerrando servidor...');
    isReading = false;
    
    // Cerrar conexión serial
    if (serialConnection && serialConnection.isOpen) {
        serialConnection.close();
        console.log('✅ Conexión serial cerrada');
    }
    
    // Cerrar WebSocket
    wss.close(() => {
        console.log('✅ WebSocket cerrado');
    });
    
    // Cerrar servidor HTTP
    server.close(() => {
        console.log('✅ Servidor HTTP cerrado');
        console.log('✅ Sistema apagado correctamente');
        process.exit(0);
    });
    
    // Timeout de seguridad
    setTimeout(() => {
        console.log('⚠️ Forzando cierre...');
        process.exit(1);
    }, 5000);
});

// Función para crear servidor HTTPS (opcional)
function createHttpsServer() {
    try {
        const privateKey = fs.readFileSync('./ssl/private.key', 'utf8');
        const certificate = fs.readFileSync('./ssl/certificate.crt', 'utf8');
        const credentials = { key: privateKey, cert: certificate };
        
        const httpsServer = https.createServer(credentials, app);
        const wssSecure = new WebSocket.Server({ server: httpsServer });
        
        console.log('🔒 Servidor HTTPS configurado');
        return { httpsServer, wssSecure };
    } catch (error) {
        console.log('⚠️ Certificados SSL no encontrados, usando HTTP');
        return null;
    }
}

// Iniciar servidor
const PORT = process.env.PORT || 8000;
const serverConfig = createHttpsServer();

if (serverConfig) {
    // Servidor HTTPS
    serverConfig.httpsServer.listen(PORT, () => {
        console.log(`🔒 Servidor HTTPS iniciado en puerto ${PORT}`);
        console.log(`📡 WebSocket seguro disponible en wss://localhost:${PORT}`);
        console.log(`🌐 API segura disponible en https://localhost:${PORT}`);
        console.log(`🔐 Autenticación JWT habilitada`);
        console.log(`🛡️ Rate limiting habilitado`);
        console.log(`🌐 Soporte IPv6 habilitado`);
        
        // Iniciar lectura del Arduino
        startArduinoReading();
    });
} else {
    // Servidor HTTP (fallback)
    server.listen(PORT, () => {
        console.log(`🚀 Servidor HTTP iniciado en puerto ${PORT}`);
        console.log(`📡 WebSocket disponible en ws://localhost:${PORT}`);
        console.log(`🌐 API disponible en http://localhost:${PORT}`);
        console.log(`🔐 Autenticación JWT habilitada`);
        console.log(`🛡️ Rate limiting habilitado`);
        console.log(`🌐 Soporte IPv6 habilitado`);
        
        // Iniciar lectura del Arduino
        startArduinoReading();
    });
} 