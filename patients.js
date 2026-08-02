const express = require("express");
const { pool } = require("../db");
const { getStatus } = require("../status");

const router = express.Router();

const PATIENT_WITH_LATEST = `
  SELECT
    p.id, p.name, p.age, p.sex, p.region, p.community, p.created_at,
    c.id AS condition_id, c.name AS condition_name, c.metric_name, c.unit,
    c.range_low, c.range_high, c.critical_threshold, c.direction,
    lr.reading_date AS latest_date, lr.value AS latest_value
  FROM patients p
  JOIN conditions c ON c.id = p.condition_id
  LEFT JOIN LATERAL (
    SELECT reading_date, value FROM vitals_readings vr
    WHERE vr.patient_id = p.id
    ORDER BY reading_date DESC LIMIT 1
  ) lr ON true
`;

function shapePatient(row) {
  const condition = {
    id: row.condition_id,
    name: row.condition_name,
    metric_name: row.metric_name,
    unit: row.unit,
    range_low: row.range_low,
    range_high: row.range_high,
    critical_threshold: row.critical_threshold,
    direction: row.direction,
  };
  const status = row.latest_value != null ? getStatus(condition, row.latest_value) : null;
  return {
    id: row.id,
    name: row.name,
    age: row.age,
    sex: row.sex,
    region: row.region,
    community: row.community,
    condition,
    latest: row.latest_value != null ? { date: row.latest_date, value: Number(row.latest_value) } : null,
    status,
  };
}

// GET /api/patients?search=&condition=
router.get("/", async (req, res) => {
  try {
    const { search, condition } = req.query;
    const clauses = [];
    const params = [];

    if (search) {
      params.push(`%${search.toLowerCase()}%`);
      clauses.push(`(LOWER(p.name) LIKE $${params.length} OR LOWER(p.id) LIKE $${params.length})`);
    }
    if (condition) {
      params.push(condition);
      clauses.push(`c.name = $${params.length}`);
    }

    const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
    const { rows } = await pool.query(
      `${PATIENT_WITH_LATEST} ${where} ORDER BY p.created_at DESC`,
      params
    );
    res.json(rows.map(shapePatient));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load patients" });
  }
});

// GET /api/patients/:id — full detail with reading history
router.get("/:id", async (req, res) => {
  try {
    const { rows } = await pool.query(`${PATIENT_WITH_LATEST} WHERE p.id = $1`, [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: "Patient not found" });

    const history = await pool.query(
      `SELECT reading_date AS date, value FROM vitals_readings
       WHERE patient_id = $1 ORDER BY reading_date ASC`,
      [req.params.id]
    );

    res.json({ ...shapePatient(rows[0]), history: history.rows.map((h) => ({ date: h.date, value: Number(h.value) })) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load patient" });
  }
});

// POST /api/patients — register a new patient with a starting reading
// body: { name, age, sex, region, community, condition, value, date? }
router.post("/", async (req, res) => {
  const { name, age, sex, region, community, condition, value, date } = req.body;
  if (!name || !age || !sex || !region || !community || !condition || value == null) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const condRes = await client.query("SELECT id FROM conditions WHERE name = $1", [condition]);
    if (!condRes.rows.length) throw new Error("Unknown condition");
    const conditionId = condRes.rows[0].id;

    const patientRes = await client.query(
      `INSERT INTO patients (name, age, sex, region, community, condition_id)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [name, age, sex, region, community, conditionId]
    );
    const patientId = patientRes.rows[0].id;

    await client.query(
      `INSERT INTO vitals_readings (patient_id, reading_date, value)
       VALUES ($1, COALESCE($2, CURRENT_DATE), $3)`,
      [patientId, date || null, value]
    );

    await client.query("COMMIT");
    res.status(201).json({ id: patientId });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    res.status(500).json({ error: "Could not register patient" });
  } finally {
    client.release();
  }
});

// POST /api/patients/:id/readings — log a new vitals reading for an existing patient
// body: { value, date? }
router.post("/:id/readings", async (req, res) => {
  const { value, date } = req.body;
  if (value == null) return res.status(400).json({ error: "value is required" });

  try {
    const exists = await pool.query("SELECT 1 FROM patients WHERE id = $1", [req.params.id]);
    if (!exists.rows.length) return res.status(404).json({ error: "Patient not found" });

    const { rows } = await pool.query(
      `INSERT INTO vitals_readings (patient_id, reading_date, value)
       VALUES ($1, COALESCE($2, CURRENT_DATE), $3)
       RETURNING id, reading_date AS date, value`,
      [req.params.id, date || null, value]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not log reading" });
  }
});

module.exports = router;
