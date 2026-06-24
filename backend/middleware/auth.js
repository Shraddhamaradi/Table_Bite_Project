const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'tablebite_super_secret_jwt_key_2026';

/**
 * Decodes and verifies the JWT from the Authorization header.
 * Sets req.user = decoded payload ({ _id, role, name })
 */
const authenticate = (req, res, next) => {
  const authHeader = req.header('Authorization');
  console.log('Backend: Authorization Header:', authHeader);

  const token = authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

  if (!token || token === 'null' || token === 'undefined') {
    console.error('Backend: No valid token provided');
    return res.status(401).json({ message: 'Access denied. No token provided.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    console.log('Backend: Token verified for user:', decoded._id);
    next();
  } catch (ex) {
    console.error('Backend: Token verification failed:', ex.message);
    if (ex.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token expired. Please login again.' });
    }
    return res.status(401).json({ message: 'Invalid or expired token.' });
  }
};

/**
 * Role-based authorization middleware factory.
 * Usage: authorize('admin')  or  authorize(['admin', 'kitchen_staff'])
 *
 * For admin routes: the JWT issued by adminLogin has role = 'admin' and _id = Admin document _id.
 * This means req.user._id is the restaurantId, used to scope all DB queries.
 */
const authorize = (roles = []) => {
  if (typeof roles === 'string') {
    roles = [roles];
  }

  return [
    authenticate,
    (req, res, next) => {
      if (roles.length && !roles.includes(req.user.role)) {
        return res.status(403).json({ message: 'Forbidden. Insufficient permissions.' });
      }
      next();
    }
  ];
};

module.exports = { authenticate, authorize };
