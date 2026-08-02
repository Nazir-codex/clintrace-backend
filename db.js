const { Pool } = require("pg");

// DATABASE_URL example:
// postgresql://username:password@localhost:5432/clintrace
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.PGSSL === "true" ? { rejectUnauthorized: false } : false,
});

module.exports = { pool };
