const jwt = require('jsonwebtoken');

/**
 * Verifies the Bearer JWT from the Authorization header using process.env.SECRET_KEY.
 * Ensures the token's order_id claim matches the requested :id parameter.
 */
function verifyJwt(req, res, next) {
  const secret = process.env.SECRET_KEY;
  if (!secret) {
    return res.status(500).json({ error: 'Server SECRET_KEY is not configured.' });
  }

  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid authorization token.' });
  }

  const token = authHeader.slice(7).trim();
  try {
    const decoded = jwt.verify(token, secret);

    if (
      req.params.id &&
      decoded.order_id &&
      decoded.order_id.toLowerCase() !== req.params.id.trim().toLowerCase()
    ) {
      return res.status(403).json({ error: 'Token does not match requested order.' });
    }

    req.user = decoded;
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }
}

module.exports = { verifyJwt };
