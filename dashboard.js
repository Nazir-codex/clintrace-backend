const express = require("express");
const { pool } = require("../db");
const { getStatus } = require("../status");

const router = express.Router();

// GET /api/dashboard/summary — KPIs, condition breakdown, and flagged patients
router.get("/summary", async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        p.id, p.name, p.age, p.sex, p.condition_id,
        c.name AS condition_name, c.metric_name, c.unit,
        c.range_low, c.range_high, c.critical_threshold, c.direction,
        lr.reading_date AS latest_date, lr.value AS latest_value,
        prev.value AS previous_value
      FROM patients p
      JOIN conditions c ON c.id = p.condition_id
      LEFT JOIN LATERAL (
        SELECT reading_date, value FROM vitals_readings vr
        WHERE vr.patient_id = p.id ORDER BY reading_date DESC LIMIT 1
      ) lr ON true
      LEFT JOIN LATERAL (
        SELECT value FROM vitals_readings vr
        WHERE vr.patient_id = p.id ORDER BY reading_date DESC OFFSET 1 LIMIT 1
      ) prev ON true
    `);

    const readingCountRes = await pool.query("SELECT COUNT(*) FROM vitals_readings");
    const readingsLogged = Number(readingCountRes.rows[0].count);

    const byCondition = {};
    const flagged = [];
    let watchCount = 0;

    for (const row of rows) {
      byCondition[row.condition_name] = (byCondition[row.condition_name] || 0) + 1;

      if (row.latest_value == null) continue;
      const condition = {
        range_low: row.range_low,
        range_high: row.range_high,
        critical_threshold: row.critical_threshold,
        direction: row.direction,
      };
      const status = getStatus(condition, row.latest_value);
      if (status.tone === "critical") {
        flagged.push({
          id: row.id,
          name: row.name,
          age: row.age,
          sex: row.sex,
          condition: row.condition_name,
          metric_name: row.metric_name,
          unit: row.unit,
          latest: { date: row.latest_date, value: Number(row.latest_value) },
          delta: row.previous_value != null ? Number(row.latest_value) - Number(row.previous_value) : 0,
          status,
        });
      } else if (status.tone === "watch") {
        watchCount += 1;
      }
    }

    res.json({
      totalPatients: rows.length,
      readingsLogged,
      conditionsMonitored: Object.keys(byCondition).length,
      flaggedCount: flagged.length,
      watchCount,
      byCondition: Object.entries(byCondition).map(([name, count]) => ({ name, count })),
      flagged,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load dashboard summary" });
  }
});

module.exports = router;
