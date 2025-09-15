// src/middlewares/auth.js
const jwt = require('jsonwebtoken');
require('dotenv').config();

module.exports = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ error: 'Token not provided' });

    const token = authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : authHeader;

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Somente campos essenciais do payload
        req.user = {
            id: decoded.id,
            name: decoded.name,
            email: decoded.email,
            permission: decoded.permission, // 'admin' | 'user'
            created_at: decoded.created_at,
            updated_at: decoded.updated_at,
        };

        return next();
    } catch (err) {
        return res.status(401).json({ error: 'Invalid or expired token' });
    }
};
