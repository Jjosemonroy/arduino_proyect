const express = require('express');
const bcrypt = require('bcryptjs');
const { validateLogin, generateToken } = require('../middleware/auth');

const router = express.Router();

// Usuarios de ejemplo (en producción usar base de datos)
const users = [
    {
        id: 1,
        username: 'admin',
        password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password
        role: 'admin'
    },
    {
        id: 2,
        username: 'user',
        password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password
        role: 'user'
    }
];

// Ruta de login
router.post('/login', validateLogin, async (req, res) => {
    try {
        const { username, password } = req.body;
        
        // Buscar usuario
        const user = users.find(u => u.username === username);
        if (!user) {
            return res.status(401).json({
                error: 'Credenciales inválidas',
                message: 'Usuario o contraseña incorrectos'
            });
        }
        
        // Verificar contraseña
        const isValidPassword = await bcrypt.compare(password, user.password);
        if (!isValidPassword) {
            return res.status(401).json({
                error: 'Credenciales inválidas',
                message: 'Usuario o contraseña incorrectos'
            });
        }
        
        // Generar token
        const token = generateToken(user);
        
        res.json({
            success: true,
            message: 'Login exitoso',
            token: token,
            user: {
                id: user.id,
                username: user.username,
                role: user.role
            }
        });
        
    } catch (error) {
        console.error('Error en login:', error);
        res.status(500).json({
            error: 'Error interno del servidor',
            message: 'Ocurrió un error durante el login'
        });
    }
});

// Ruta para verificar token
router.get('/verify', (req, res) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) {
        return res.status(401).json({
            error: 'Token requerido',
            message: 'No se proporcionó token de autenticación'
        });
    }
    
    try {
        const jwt = require('jsonwebtoken');
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        res.json({
            success: true,
            message: 'Token válido',
            user: decoded
        });
    } catch (error) {
        res.status(403).json({
            error: 'Token inválido',
            message: 'El token proporcionado no es válido'
        });
    }
});

// Ruta para obtener información del usuario actual
router.get('/me', (req, res) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) {
        return res.status(401).json({
            error: 'Token requerido',
            message: 'No se proporcionó token de autenticación'
        });
    }
    
    try {
        const jwt = require('jsonwebtoken');
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        const user = users.find(u => u.id === decoded.id);
        if (!user) {
            return res.status(404).json({
                error: 'Usuario no encontrado',
                message: 'El usuario no existe'
            });
        }
        
        res.json({
            success: true,
            user: {
                id: user.id,
                username: user.username,
                role: user.role
            }
        });
    } catch (error) {
        res.status(403).json({
            error: 'Token inválido',
            message: 'El token proporcionado no es válido'
        });
    }
});

// Ruta para logout (opcional, ya que JWT es stateless)
router.post('/logout', (req, res) => {
    res.json({
        success: true,
        message: 'Logout exitoso'
    });
});

module.exports = router; 