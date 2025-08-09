const { SerialPort } = require('serialport');

async function listPorts() {
    console.log('🔍 Detectando puertos seriales disponibles...\n');
    
    try {
        const ports = await SerialPort.list();
        
        if (ports.length === 0) {
            console.log('❌ No se encontraron puertos seriales disponibles');
            console.log('💡 Asegúrate de que el Arduino esté conectado');
            return;
        }
        
        console.log(`✅ Se encontraron ${ports.length} puerto(s) serial(es):\n`);
        
        ports.forEach((port, index) => {
            console.log(`${index + 1}. Puerto: ${port.path}`);
            console.log(`   Fabricante: ${port.manufacturer || 'Desconocido'}`);
            console.log(`   Producto: ${port.productId || 'Desconocido'}`);
            console.log(`   Vendor ID: ${port.vendorId || 'Desconocido'}`);
            console.log(`   Serial Number: ${port.serialNumber || 'No disponible'}`);
            
            // Detectar si es Arduino
            const isArduino = port.manufacturer?.toLowerCase().includes('arduino') ||
                            port.manufacturer?.toLowerCase().includes('usb serial') ||
                            port.manufacturer?.toLowerCase().includes('ch340') ||
                            port.manufacturer?.toLowerCase().includes('cp210x');
            
            if (isArduino) {
                console.log(`   🎯 ARDUINO DETECTADO`);
            }
            
            console.log('');
        });
        
        // Mostrar recomendación
        const arduinoPorts = ports.filter(port => 
            port.manufacturer?.toLowerCase().includes('arduino') ||
            port.manufacturer?.toLowerCase().includes('usb serial') ||
            port.manufacturer?.toLowerCase().includes('ch340') ||
            port.manufacturer?.toLowerCase().includes('cp210x')
        );
        
        if (arduinoPorts.length > 0) {
            console.log('🎯 Puertos Arduino detectados:');
            arduinoPorts.forEach(port => {
                console.log(`   - ${port.path} (${port.manufacturer})`);
            });
            console.log('\n💡 El sistema usará automáticamente el primer puerto Arduino detectado');
        } else {
            console.log('⚠️ No se detectaron puertos específicos de Arduino');
            console.log('💡 El sistema usará el primer puerto disponible');
        }
        
    } catch (error) {
        console.error('❌ Error detectando puertos:', error.message);
    }
}

// Ejecutar si se llama directamente
if (require.main === module) {
    listPorts();
}

module.exports = { listPorts }; 