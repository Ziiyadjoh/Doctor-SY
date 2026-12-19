const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../db");

exports.login = async (req, res) => {
  const secret = process.env.AUTH_JWT_SECRET;
  if (!secret || secret.length < 32) return res.status(503).json({ error: "Authentication is not configured" });

  const { username, password } = req.body || {};
  if (typeof username !== "string" || typeof password !== "string" || !username.trim() || username.length > 64 || !password || password.length > 128) {
    return res.status(400).json({ error: "Username and password are required" });
  }

  try {
    const result = await pool.query(
      "SELECT user_id, username, password_hash, role, token_version FROM users WHERE username = $1 AND is_active = TRUE",
      [username.trim()]
    );
    if (!result.rowCount || !(await bcrypt.compare(password, result.rows[0].password_hash))) {
      return res.status(401).json({ error: "Invalid username or password" });
    }

    const row = result.rows[0];
    const user = { userId: row.user_id, username: row.username, role: row.role, tokenVersion: row.token_version };
    const token = jwt.sign(user, secret, { algorithm: "HS256", expiresIn: "8h" });
    pool.query(
      "INSERT INTO audit_logs (actor_user_id, actor_username, action, entity, entity_id, details) VALUES ($1, $2, 'login', 'user', $3, '{}'::jsonb)",
      [user.userId, user.username, String(user.userId)]
    ).catch((error) => console.error("Audit log write failed:", error.message));
    return res.json({ token, user: { id: user.userId, username: user.username, role: user.role } });
  } catch (error) {
    console.error("Login failed:", error.message);
    return res.status(500).json({ error: "Could not sign in" });
  }
};

exports.logout = async (req, res) => {
  if (!req.user) return res.json({ message: "Signed out" });
  try {
    await pool.query("UPDATE users SET token_version = token_version + 1 WHERE user_id = $1", [req.user.userId]);
    return res.json({ message: "Signed out" });
  } catch (error) {
    console.error("Could not invalidate session:", error.message);
    return res.status(500).json({ error: "Could not sign out" });
  }
};

exports.listUsers = async (_req, res) => {
  try {
    const result = await pool.query("SELECT user_id, username, role, is_active, created_at FROM users ORDER BY user_id");
    return res.json(result.rows);
  } catch (error) {
    console.error("Could not list users:", error.message);
    return res.status(500).json({ error: "Could not list users" });
  }
};

exports.listAuditLogs = async (req, res) => {
  const rawLimit = Number(req.query.limit) || 100;
  const limit = Math.min(Math.max(Math.floor(rawLimit), 1), 500);
  try {
    const result = await pool.query(
      "SELECT audit_id, actor_user_id, actor_username, action, entity, entity_id, details, created_at FROM audit_logs ORDER BY created_at DESC LIMIT $1",
      [limit]
    );
    return res.json(result.rows);
  } catch (error) {
    console.error("Could not list audit logs:", error.message);
    return res.status(500).json({ error: "Could not list audit logs" });
  }
};

exports.createUser = async (req, res) => {
  const { username, password, role } = req.body || {};
  if (typeof username !== "string" || !/^[a-zA-Z0-9._-]{3,64}$/.test(username.trim())) {
    return res.status(400).json({ error: "Username must be 3 to 64 letters, numbers, dots, underscores, or hyphens" });
  }
  if (typeof password !== "string" || password.length < 12 || password.length > 128) {
    return res.status(400).json({ error: "Password must be between 12 and 128 characters" });
  }
  if (!['admin', 'staff'].includes(role)) return res.status(400).json({ error: "Role must be admin or staff" });

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const result = await pool.query(
      "INSERT INTO users (username, password_hash, role) VALUES ($1, $2, $3) RETURNING user_id, username, role, is_active, created_at",
      [username.trim(), passwordHash, role]
    );
    return res.status(201).json({ user: result.rows[0] });
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({ error: "Username is already in use" });
    console.error("Could not create user:", error.message);
    return res.status(500).json({ error: "Could not create user" });
  }
};

exports.setUserActive = async (req, res) => {
  const userId = Number(req.params.userId);
  const isActive = req.body?.is_active;
  if (!Number.isSafeInteger(userId) || userId < 1 || typeof isActive !== "boolean") {
    return res.status(400).json({ error: "Valid user id and active state are required" });
  }
  if (req.user?.userId === userId && !isActive) return res.status(400).json({ error: "You cannot deactivate your own account" });
  try {
    const result = await pool.connect();
    try {
      await result.query("BEGIN");
      await result.query("SELECT pg_advisory_xact_lock(731902, 9)");
      const target = await result.query("SELECT user_id, role, is_active FROM users WHERE user_id = $1 FOR UPDATE", [userId]);
      if (!target.rowCount) {
        await result.query("ROLLBACK");
        return res.status(404).json({ error: "User not found" });
      }
      if (target.rows[0].role === "admin" && target.rows[0].is_active && !isActive) {
        const admins = await result.query("SELECT COUNT(*)::int AS active_count FROM users WHERE role = 'admin' AND is_active = TRUE");
        if (admins.rows[0].active_count <= 1) {
          await result.query("ROLLBACK");
          return res.status(409).json({ error: "The last active admin cannot be deactivated" });
        }
      }
      const updated = await result.query(
        "UPDATE users SET is_active = $1, token_version = token_version + 1 WHERE user_id = $2 RETURNING user_id, username, role, is_active, created_at",
        [isActive, userId]
      );
      await result.query("COMMIT");
      return res.json({ user: updated.rows[0] });
    } catch (error) {
      await result.query("ROLLBACK").catch(() => {});
      throw error;
    } finally {
      result.release();
    }
  } catch (error) {
    console.error("Could not update user:", error.message);
    return res.status(500).json({ error: "Could not update user" });
  }
};
