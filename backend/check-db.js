const { Client } = require("pg");
const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

async function main() {
  if (!process.env.PGPASSWORD) {
    throw new Error("PGPASSWORD must be configured in backend/.env or the process environment");
  }

  const admin = new Client({
    user: process.env.PGUSER || "postgres",
    host: process.env.PGHOST || "localhost",
    database: "postgres",
    password: process.env.PGPASSWORD,
    port: Number(process.env.PGPORT) || 5432,
  });

  try {
    await admin.connect();
    const r = await admin.query("SELECT datname FROM pg_database WHERE datname = 'perle'");
    if (r.rowCount === 0) {
      await admin.query("CREATE DATABASE perle");
      console.log("created database perle");
    } else {
      console.log("database perle exists");
    }
    await admin.end();
  } catch (err) {
    console.error("PG_CONNECT_FAIL:" + err.message);
    process.exit(1);
  }

  const db = new Client({
    user: process.env.PGUSER || "postgres",
    host: process.env.PGHOST || "localhost",
    database: "perle",
    password: process.env.PGPASSWORD,
    port: Number(process.env.PGPORT) || 5432,
  });

  await db.connect();
  const tables = await db.query(
    "SELECT table_name FROM information_schema.tables WHERE table_schema='public'"
  );
  console.log("tables:", tables.rows.map((row) => row.table_name).join(", ") || "(none)");

  if (tables.rowCount === 0) {
    const sql = fs.readFileSync(path.join(__dirname, "database.sql"), "utf8");
    await db.query(sql);
    console.log("applied database.sql");
  }

  await db.end();
}

main();
