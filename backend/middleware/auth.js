const jwt = require("jsonwebtoken");
const pool = require("../db");

async function authenticate(req, res, next) {
  if (!req.app.locals.authEnforced) return next();
  const secret = process.env.AUTH_JWT_SECRET;
  if (!secret || secret.length < 32) return res.status(503).json({ error: "Authentication is not configured" });

  const authorization = req.get("authorization") || "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) return res.status(401).json({ error: "Authentication required" });

  try {
    const payload = jwt.verify(match[1], secret, { algorithms: ["HS256"] });
    const activeUser = await pool.query("SELECT user_id, username, role, is_active, token_version FROM users WHERE user_id = $1", [payload.userId]);
    if (!activeUser.rowCount || !activeUser.rows[0].is_active || activeUser.rows[0].token_version !== payload.tokenVersion) {
      return res.status(401).json({ error: "Invalid or expired session" });
    }
    req.user = { userId: activeUser.rows[0].user_id, username: activeUser.rows[0].username, role: activeUser.rows[0].role };
    return next();
  } catch (error) {
    if (error.name !== "JsonWebTokenError" && error.name !== "TokenExpiredError" && error.name !== "NotBeforeError") {
      console.error("Authentication lookup failed:", error.message);
      return res.status(503).json({ error: "Authentication service is unavailable" });
    }
    return res.status(401).json({ error: "Invalid or expired session" });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.app.locals.authEnforced) return next();
    if (!req.user) return res.status(401).json({ error: "Authentication required" });
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: "You do not have permission to perform this action" });
    }
    return next();
  };
}

module.exports = { authenticate, requireRole };
