import jwt from 'jsonwebtoken';

export function authRequired(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Yetkisiz' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.id, email: payload.email, role: payload.role || 'user' };
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Token geçersiz/expired' });
  }
}

export function requireRole(role) {
  return (req, res, next) => {
    if (req.user?.role === role || req.user?.role === 'admin') return next();
    return res.status(403).json({ error: 'Yetersiz yetki' });
  };
}