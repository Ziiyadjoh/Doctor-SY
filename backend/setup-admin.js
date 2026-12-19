const bcrypt = require("bcryptjs");
const pool = require("./db");
const ensureSchema = require("./ensureSchema");

async function setupAdmin() {
  await ensureSchema();
  const username = process.env.INITIAL_ADMIN_USERNAME?.trim();
  const password = process.env.INITIAL_ADMIN_PASSWORD;
  if (!username || !/^[a-zA-Z0-9._-]{3,64}$/.test(username) || !password || password.length < 12 || password.length > 128) {
    throw new Error("Set INITIAL_ADMIN_USERNAME and a 12–128 character INITIAL_ADMIN_PASSWORD in the environment");
  }

  const existingAdmin = await pool.query("SELECT 1 FROM users WHERE role = 'admin' LIMIT 1");
  if (existingAdmin.rowCount) throw new Error("An admin account already exists; setup will not overwrite it");

  const passwordHash = await bcrypt.hash(password, 12);
  await pool.query("INSERT INTO users (username, password_hash, role) VALUES ($1, $2, 'admin')", [username, passwordHash]);
  console.log("Initial admin account created. Remove INITIAL_ADMIN_PASSWORD from the environment now.");
}

setupAdmin().catch((error) => {
  console.error("Admin setup failed:", error.message);
  process.exitCode = 1;
}).finally(() => pool.end());
