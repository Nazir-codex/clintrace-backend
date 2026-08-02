-- ClinTrace schema
-- Chronic disease tracking for the Ghanaian healthcare context

CREATE TABLE IF NOT EXISTS conditions (
  id                  SERIAL PRIMARY KEY,
  name                TEXT UNIQUE NOT NULL,        -- e.g. 'Type 2 Diabetes'
  metric_name         TEXT NOT NULL,                -- e.g. 'Fasting Glucose'
  unit                TEXT NOT NULL,                -- e.g. 'mg/dL'
  range_low           NUMERIC NOT NULL,             -- healthy reference range
  range_high          NUMERIC NOT NULL,
  critical_threshold  NUMERIC NOT NULL,             -- value that triggers a flag
  direction           TEXT NOT NULL CHECK (direction IN ('high', 'low'))
  -- 'high' = flagged when the reading is AT/ABOVE critical_threshold (e.g. glucose, BP)
  -- 'low'  = flagged when the reading is AT/BELOW critical_threshold (e.g. hemoglobin, eGFR)
);

-- Human-friendly patient IDs: GH-CT-1042, GH-CT-1043, ...
CREATE SEQUENCE IF NOT EXISTS patient_id_seq START 1042;

CREATE OR REPLACE FUNCTION next_patient_id() RETURNS TEXT AS $$
  SELECT 'GH-CT-' || LPAD(nextval('patient_id_seq')::text, 4, '0');
$$ LANGUAGE sql;

CREATE TABLE IF NOT EXISTS patients (
  id            TEXT PRIMARY KEY DEFAULT next_patient_id(),
  name          TEXT NOT NULL,
  age           INTEGER NOT NULL CHECK (age >= 0),
  sex           TEXT NOT NULL CHECK (sex IN ('M', 'F')),
  region        TEXT NOT NULL,
  community     TEXT NOT NULL,
  condition_id  INTEGER NOT NULL REFERENCES conditions(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS vitals_readings (
  id            SERIAL PRIMARY KEY,
  patient_id    TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  reading_date  DATE NOT NULL,
  value         NUMERIC NOT NULL,
  recorded_by   TEXT,                              -- clinician / lab tech name, optional for now
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_readings_patient_date
  ON vitals_readings (patient_id, reading_date DESC);

CREATE INDEX IF NOT EXISTS idx_patients_condition
  ON patients (condition_id);
