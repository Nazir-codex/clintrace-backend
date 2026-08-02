const express = require("express");
const { pool } = require("../db");

const router = express.Router();

// GET /api/conditions — condition catalog (used to power the Add Patient form)
router.get("/", async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, name, metric_name, unit, range_low, range_high, critical_threshold, direction
       FROM conditions ORDER BY name`
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load conditions" });
  }
});

module.exports = router;
