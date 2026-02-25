const jwt = require('jsonwebtoken');
const SECRET_KEY = process.env.JWT_SECRET || 'your_secret_key';
const authMiddleware = (req, res, next) => {
    const token = req.header('Authorization'); // ✅ Token header se le raha hai
    console.log(`fff${token}`)
    if (!token) {
        return res.status(401).json({ error: 'Access denied. No token provided.' });
    }

    try {
        // ✅ "Bearer " hata ke sirf token verify kar raha hai
        const decoded = jwt.verify(token.replace("Bearer ", ""), SECRET_KEY);
        req.user = decoded; // ✅ User ka data `req.user` me store ho raha hai
        next(); // ✅ Agla middleware ya route function call karega
    } catch (error) {
        return res.status(400).json({ error: 'Invalid token' });
    }
};

module.exports = authMiddleware;
