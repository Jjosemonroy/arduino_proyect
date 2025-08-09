const rateLimit = require('express-rate-limit');
const helmet = require('helmet');

// Rate limiting para API
const apiLimiter = rateLimit({
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutos
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100, // máximo 100 requests por ventana
    message: {
        error: 'Demasiadas solicitudes',
        message: 'Ha excedido el límite de solicitudes. Intente nuevamente más tarde.',
        retryAfter: Math.ceil((parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000) / 1000)
    },
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
        res.status(429).json({
            error: 'Demasiadas solicitudes',
            message: 'Ha excedido el límite de solicitudes. Intente nuevamente más tarde.',
            retryAfter: Math.ceil((parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000) / 1000)
        });
    }
});

// Rate limiting específico para WebSocket
const wsLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minuto
    max: 10, // máximo 10 conexiones por minuto
    message: {
        error: 'Demasiadas conexiones WebSocket',
        message: 'Ha excedido el límite de conexiones WebSocket.'
    }
});

// Configuración de Helmet para headers de seguridad
const helmetConfig = helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdnjs.cloudflare.com"],
            fontSrc: ["'self'", "https://fonts.gstatic.com", "https://cdnjs.cloudflare.com"],
            scriptSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net", "https://cdnjs.cloudflare.com"],
            imgSrc: ["'self'", "data:", "https:"],
            connectSrc: ["'self'", "ws:", "wss:"]
        }
    },
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" }
});

// Middleware para logging de requests
const requestLogger = (req, res, next) => {
    if (process.env.ENABLE_REQUEST_LOGGING === 'true') {
        const start = Date.now();
        res.on('finish', () => {
            const duration = Date.now() - start;
            console.log(`${new Date().toISOString()} - ${req.method} ${req.path} - ${res.statusCode} - ${duration}ms`);
        });
    }
    next();
};

// Middleware para validar IP
const validateIP = (req, res, next) => {
    const clientIP = req.ip || req.connection.remoteAddress;
    
    // Permitir localhost y direcciones especiales
    if (clientIP === '::1' || clientIP === '127.0.0.1' || clientIP === 'localhost' || !clientIP) {
        req.clientIP = clientIP || '127.0.0.1';
        return next();
    }
    
    // Permitir IPv4 e IPv6
    const ipv4Regex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
    const ipv6Regex = /^(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$/;
    
    if (!ipv4Regex.test(clientIP) && !ipv6Regex.test(clientIP)) {
        return res.status(400).json({
            error: 'IP inválida',
            message: 'La dirección IP del cliente no es válida'
        });
    }
    
    req.clientIP = clientIP;
    next();
};

// Middleware para CORS mejorado
const corsOptions = {
    origin: function (origin, callback) {
        // Permitir requests sin origin (como aplicaciones móviles)
        if (!origin) return callback(null, true);
        
        const allowedOrigins = [
            'http://localhost:3000',
            'http://localhost:8000',
            'http://127.0.0.1:3000',
            'http://127.0.0.1:8000'
        ];
        
        if (allowedOrigins.indexOf(origin) !== -1) {
            callback(null, true);
        } else {
            callback(new Error('No permitido por CORS'));
        }
    },
    credentials: true,
    optionsSuccessStatus: 200
};

// Middleware para prevenir ataques comunes
const securityMiddleware = (req, res, next) => {
    // Prevenir clickjacking
    res.setHeader('X-Frame-Options', 'DENY');
    
    // Prevenir MIME type sniffing
    res.setHeader('X-Content-Type-Options', 'nosniff');
    
    // Prevenir XSS
    res.setHeader('X-XSS-Protection', '1; mode=block');
    
    // Referrer Policy
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    
    next();
};

module.exports = {
    apiLimiter,
    wsLimiter,
    helmetConfig,
    requestLogger,
    validateIP,
    corsOptions,
    securityMiddleware
}; 