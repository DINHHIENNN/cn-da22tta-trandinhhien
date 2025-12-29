module.exports = function requireRole(...allowedRoles) {
    // Normalize allowed roles to strings for robust comparison
    const allowed = allowedRoles.map(r => String(r));
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ message: 'Chưa xác thực.' });
        }
        const role = req.user.role;
        // Compare as strings to accept numbers or stringified roles from JWT
        if (allowed.includes(String(role))) {
            return next();
        }
        // Debug log to help diagnose unexpected 403
        try {
            console.warn(`roleMiddleware: access denied. userId=${req.user.id} role=${String(role)} allowed=[${allowed.join(',')}], path=${req.path}`);
        } catch (e) { }
        return res.status(403).json({ message: 'Không có quyền truy cập.' });
    };
};
