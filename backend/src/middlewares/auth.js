const jwt = require('jsonwebtoken');

module.exports = function auth(...rolesPermitidas) {
  return (req, res, next) => {
    const header = req.headers.authorization;
    if (!header) return res.status(401).json({ erro: 'Token ausente' });
    const [, token] = header.split(' ');
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      req.user = payload;
      if (rolesPermitidas.length && !rolesPermitidas.includes(payload.role)) {
        return res.status(403).json({ erro: 'Acesso negado ao perfil' });
      }
      next();
    } catch {
      return res.status(401).json({ erro: 'Token invalido/expirado' });
    }
  };
};