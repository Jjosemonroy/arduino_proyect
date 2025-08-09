const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');

// Middleware para verificar JWT
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
        return res.status(401).json({ 
            error: 'Token de acceso requerido',
            message: 'Debe proporcionar un token de autenticación'
        });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ 
                error: 'Token inválido',
                message: 'El token de autenticación no es válido'
            });
        }
        req.user = user;
        next();
    });
};

// Middleware para verificar roles (opcional)
const requireRole = (role) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ 
                error: 'Usuario no autenticado',
                message: 'Debe iniciar sesión primero'
            });
        }

        if (req.user.role !== role && req.user.role !== 'admin') {
            return res.status(403).json({ 
                error: 'Acceso denegado',
                message: 'No tiene permisos para acceder a este recurso'
            });
        }

        next();
    };
};

// Validación de login
const validateLogin = [
    body('username').isLength({ min: 3 }).withMessage('Usuario debe tener al menos 3 caracteres'),
    body('password').isLength({ min: 6 }).withMessage('Contraseña debe tener al menos 6 caracteres'),
    (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ 
                error: 'Datos inválidos',
                errors: errors.array()
            });
        }
        next();
    }
];

// Generar token JWT
const generateToken = (user) => {
    return jwt.sign(
        { 
            id: user.id, 
            username: user.username, 
            role: user.role 
        },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN }
    );
};

module.exports = {
    authenticateToken,
    requireRole,
    validateLogin,
    generateToken
}; 