const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const { Pool } = require("pg");

if (!process.env.PGPASSWORD) {
  throw new Error("PGPASSWORD must be configured in backend/.env or the process environment");
}

const pool = new Pool({
  user: process.env.PGUSER || "postgres",
  host: process.env.PGHOST || "localhost",
  database: process.env.PGDATABASE || "perle",
  password: process.env.PGPASSWORD,
  port: Number(process.env.PGPORT) || 5432,
});

pool.on("error", (err) => {
  console.error("Unexpected PostgreSQL pool error:", err);
});

module.exports = pool;
