const jwt = require('jsonwebtoken');

// Expects header:  Authorization: Bearer <token>
module.exports = function protect(req, res, next) {
    const [scheme, token] = (req.headers.authorization || '').split(' ');

    if (scheme !== 'Bearer' || !token) {
        return res.status(401).json({ error: 'Not authorized: missing token' });
    }

    try {
        req.userId = jwt.verify(token, process.env.JWT_SECRET).id;
        next();
    } catch (err) {
        const msg =
            err.name === 'TokenExpiredError'
                ? 'Session expired, please log in again'
                : 'Not authorized: invalid token';
        res.status(401).json({ error: msg });
    }
};