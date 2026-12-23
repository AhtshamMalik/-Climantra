import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { queryAll, queryGet } from '../database/connection.js';

function getJwtSecret() {
  if (!env.JWT_SECRET || env.JWT_SECRET.length < 16) {
    const err = new Error('JWT_SECRET environment variable is not configured on the server.');
    err.statusCode = 500;
    throw err;
  }
  return env.JWT_SECRET;
}

export function signToken(payload, expiresIn = env.JWT_EXPIRES_IN) {
  return jwt.sign(payload, getJwtSecret(), { expiresIn });
}

export function verifyToken(token) {
  return jwt.verify(token, getJwtSecret());
}

export async function loadAdminWithRoles(adminId) {
  const admin = await queryGet(
    `SELECT a.id, a.name, a.email, a.status, a.avatar_media_id, a.last_login_at, a.created_at,
            m.url AS avatar_url
     FROM admins a
     LEFT JOIN media m ON m.id = a.avatar_media_id
     WHERE a.id = ? AND a.deleted_at IS NULL`,
    adminId
  );
  if (!admin || admin.status !== 'active') return null;

  const roles = await queryAll(
    `SELECT r.id, r.name
     FROM roles r
     JOIN admin_role_relations arr ON arr.role_id = r.id
     WHERE arr.admin_id = ?`,
    admin.id
  );
  const permissions = (
    await queryAll(
      `SELECT DISTINCT p.code
       FROM permissions p
       JOIN role_permissions rp ON rp.permission_id = p.id
       JOIN admin_role_relations arr ON arr.role_id = rp.role_id
       WHERE arr.admin_id = ?`,
      admin.id
    )
  ).map((p) => p.code);

  return {
    ...admin,
    roles: roles.map((r) => r.name),
    roleIds: roles.map((r) => r.id),
    permissions,
  };
}

export function extractTokenFromRequest(req) {
  if (req.cookies?.climantra_token) return req.cookies.climantra_token;
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  return null;
}

export async function requireAuth(req, res, next) {
  try {
    const token = extractTokenFromRequest(req);
    if (!token) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    const decoded = verifyToken(token);
    if (decoded.type && decoded.type !== 'admin_session') {
      return res.status(401).json({ success: false, message: 'Invalid session token' });
    }
    const admin = await loadAdminWithRoles(decoded.sub);
    if (!admin) {
      return res.status(401).json({ success: false, message: 'Account inactive or not found' });
    }
    req.user = admin;
    return next();
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired authentication token' });
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    const token = extractTokenFromRequest(req);
    if (token) {
      const decoded = verifyToken(token);
      if (!decoded.type || decoded.type === 'admin_session') {
        const admin = await loadAdminWithRoles(decoded.sub);
        if (admin) req.user = admin;
      }
    }
  } catch {
    // ignore invalid optional token
  }
  next();
}
