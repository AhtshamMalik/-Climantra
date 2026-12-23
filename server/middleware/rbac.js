export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    const userRoles = req.user.roles || [];
    if (userRoles.includes('SUPER_ADMIN') || allowedRoles.some((r) => userRoles.includes(r))) {
      return next();
    }
    return res.status(403).json({
      success: false,
      message: `Forbidden: requires role ${allowedRoles.join(' or ')}`,
    });
  };
}

export function requirePermission(...requiredPerms) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    const userRoles = req.user.roles || [];
    if (userRoles.includes('SUPER_ADMIN')) return next();

    const perms = new Set(req.user.permissions || []);
    const hasAll = requiredPerms.every((p) => perms.has(p));
    if (!hasAll) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: missing permission (${requiredPerms.join(', ')})`,
      });
    }
    return next();
  };
}
