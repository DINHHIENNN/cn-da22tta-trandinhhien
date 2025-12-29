const jwt = require('jsonwebtoken');
const authConfig = require('../config/auth');

module.exports = function auth(req, res, next) {
    const authHeader = req.headers['authorization'] || req.headers['Authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'Thiếu token xác thực.' });
    }

    const token = authHeader.substring(7);
    try {
        const decoded = jwt.verify(token, authConfig.secret);
        req.user = { id: decoded.id, role: decoded.role };
        next();
    } catch (err) {
        return res.status(401).json({ message: 'Token không hợp lệ hoặc đã hết hạn.' });
    }
}
