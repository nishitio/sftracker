function getUserFromRequest(req) {
  // Demo only: derive user from headers
  const role = (req.headers['x-user-role'] || '').toString();
  const userId = (req.headers['x-user-id'] || '').toString();
  return { id: userId || 'anonymous', role: role || 'guest' };
}

function requireRole(req, roles = []) {
  const user = getUserFromRequest(req);
  if (!roles.includes(user.role)) {
    const err = new Error('Forbidden');
    err.statusCode = 403;
    throw err;
  }
  return user;
}

module.exports = {
  getUserFromRequest,
  requireRole,
};
