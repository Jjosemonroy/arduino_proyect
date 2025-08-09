const WebSocket = require('ws');
const axios = require('axios');

// Configuración de prueba
const CONFIG = {
    baseUrl: 'http://localhost:8000',
    wsUrl: 'ws://localhost:8000/ws',
    numClients: 10,
    testDuration: 30000, // 30 segundos
    requestInterval: 1000 // 1 segundo
};

// Estadísticas de prueba
const stats = {
    totalRequests: 0,
    successfulRequests: 0,
    failedRequests: 0,
    totalWebSocketMessages: 0,
    averageResponseTime: 0,
    startTime: Date.now()
};

// Función para simular múltiples sensores
function simulateMultipleSensors() {
    console.log('🧪 Iniciando prueba de carga...');
    console.log(`📊 Configuración:`);
    console.log(`   - Clientes: ${CONFIG.numClients}`);
    console.log(`   - Duración: ${CONFIG.testDuration / 1000}s`);
    console.log(`   - Intervalo: ${CONFIG.requestInterval}ms`);
    console.log('');

    // Crear múltiples clientes WebSocket
    const clients = [];
    for (let i = 0; i < CONFIG.numClients; i++) {
        const ws = new WebSocket(CONFIG.wsUrl);
        
        ws.on('open', () => {
            console.log(`✅ Cliente ${i + 1} conectado`);
            stats.successfulRequests++;
        });
        
        ws.on('message', (data) => {
            stats.totalWebSocketMessages++;
            const message = JSON.parse(data);
            console.log(`📡 Cliente ${i + 1} recibió: ${message.distance}cm`);
        });
        
        ws.on('error', (error) => {
            console.log(`❌ Error en cliente ${i + 1}:`, error.message);
            stats.failedRequests++;
        });
        
        ws.on('close', () => {
            console.log(`🔌 Cliente ${i + 1} desconectado`);
        });
        
        clients.push(ws);
    }

    // Función para hacer requests HTTP
    async function makeHttpRequests() {
        const startTime = Date.now();
        
        try {
            const response = await axios.get(`${CONFIG.baseUrl}/api/status`);
            const responseTime = Date.now() - startTime;
            stats.averageResponseTime = (stats.averageResponseTime + responseTime) / 2;
            stats.totalRequests++;
            stats.successfulRequests++;
            
            console.log(`🌐 Request HTTP exitoso - Tiempo: ${responseTime}ms`);
        } catch (error) {
            stats.totalRequests++;
            stats.failedRequests++;
            console.log(`❌ Error en request HTTP:`, error.message);
        }
    }

    // Hacer requests HTTP periódicos
    const httpInterval = setInterval(makeHttpRequests, CONFIG.requestInterval);

    // Detener prueba después del tiempo especificado
    setTimeout(() => {
        console.log('\n🛑 Deteniendo prueba de carga...');
        
        // Cerrar conexiones WebSocket
        clients.forEach((client, index) => {
            client.close();
        });
        
        // Detener requests HTTP
        clearInterval(httpInterval);
        
        // Mostrar resultados
        showResults();
        
    }, CONFIG.testDuration);
}

// Función para mostrar resultados
function showResults() {
    const duration = (Date.now() - stats.startTime) / 1000;
    
    console.log('\n📊 RESULTADOS DE LA PRUEBA DE CARGA:');
    console.log('=====================================');
    console.log(`⏱️  Duración: ${duration.toFixed(2)}s`);
    console.log(`📡 Total requests HTTP: ${stats.totalRequests}`);
    console.log(`✅ Requests exitosos: ${stats.successfulRequests}`);
    console.log(`❌ Requests fallidos: ${stats.failedRequests}`);
    console.log(`📊 Tasa de éxito: ${((stats.successfulRequests / stats.totalRequests) * 100).toFixed(2)}%`);
    console.log(`⚡ Tiempo promedio de respuesta: ${stats.averageResponseTime.toFixed(2)}ms`);
    console.log(`🌐 Mensajes WebSocket recibidos: ${stats.totalWebSocketMessages}`);
    console.log(`📈 Requests por segundo: ${(stats.totalRequests / duration).toFixed(2)}`);
    console.log(`📈 Mensajes WebSocket por segundo: ${(stats.totalWebSocketMessages / duration).toFixed(2)}`);
    
    // Evaluación de rendimiento
    console.log('\n🎯 EVALUACIÓN DE RENDIMIENTO:');
    if (stats.averageResponseTime < 100) {
        console.log('✅ Excelente: Tiempo de respuesta < 100ms');
    } else if (stats.averageResponseTime < 500) {
        console.log('🟡 Bueno: Tiempo de respuesta < 500ms');
    } else {
        console.log('🔴 Lento: Tiempo de respuesta > 500ms');
    }
    
    if ((stats.successfulRequests / stats.totalRequests) > 0.95) {
        console.log('✅ Excelente: Tasa de éxito > 95%');
    } else if ((stats.successfulRequests / stats.totalRequests) > 0.90) {
        console.log('🟡 Bueno: Tasa de éxito > 90%');
    } else {
        console.log('🔴 Bajo: Tasa de éxito < 90%');
    }
    
    console.log('\n💡 RECOMENDACIONES:');
    if (stats.averageResponseTime > 500) {
        console.log('   - Considerar optimizar el código del servidor');
        console.log('   - Revisar la configuración de rate limiting');
    }
    
    if ((stats.successfulRequests / stats.totalRequests) < 0.95) {
        console.log('   - Revisar la configuración de rate limiting');
        console.log('   - Verificar la conectividad de red');
    }
    
    console.log('   - Para producción, considerar usar HTTPS/WSS');
    console.log('   - Implementar monitoreo continuo de rendimiento');
}

// Función para probar autenticación
async function testAuthentication() {
    console.log('\n🔐 Probando autenticación...');
    
    try {
        // Probar login
        const loginResponse = await axios.post(`${CONFIG.baseUrl}/auth/login`, {
            username: 'admin',
            password: 'password'
        });
        
        console.log('✅ Login exitoso');
        const token = loginResponse.data.token;
        
        // Probar endpoint protegido
        const protectedResponse = await axios.get(`${CONFIG.baseUrl}/api/data`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        console.log('✅ Endpoint protegido accesible');
        console.log(`📊 Datos recibidos: ${JSON.stringify(protectedResponse.data)}`);
        
    } catch (error) {
        console.log('❌ Error en autenticación:', error.response?.data || error.message);
    }
}

// Función principal
async function runTests() {
    console.log('🚀 INICIANDO PRUEBAS DE CARGA Y SEGURIDAD');
    console.log('==========================================');
    
    // Probar autenticación primero
    await testAuthentication();
    
    // Iniciar prueba de carga
    simulateMultipleSensors();
}

// Ejecutar pruebas si se llama directamente
if (require.main === module) {
    runTests();
}

module.exports = {
    simulateMultipleSensors,
    testAuthentication,
    showResults
}; 