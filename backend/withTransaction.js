const pool = require("./db");

async function withTransaction(work) {
  const client = await pool.connect();
  let started = false;

  try {
    await client.query("BEGIN");
    started = true;
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    if (started) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Transaction rollback failed:", rollbackError.message);
      }
    }
    throw error;
  } finally {
    client.release();
  }
}

module.exports = withTransaction;
