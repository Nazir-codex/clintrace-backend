-- ClinTrace seed data
-- Mirrors the mock data used in the frontend prototype

INSERT INTO conditions (name, metric_name, unit, range_low, range_high, critical_threshold, direction) VALUES
  ('Type 2 Diabetes',      'Fasting Glucose', 'mg/dL',           70,  100, 126, 'high'),
  ('Hypertension',         'Systolic BP',     'mmHg',            90,  120, 140, 'high'),
  ('Sickle Cell Disease',  'Hemoglobin',      'g/dL',            11,   16,   7, 'low'),
  ('Chronic Kidney Disease','eGFR',           'mL/min/1.73m²',   90,  120,  60, 'low'),
  ('Asthma',               'Peak Flow',       'L/min',          400,  600, 250, 'low')
ON CONFLICT (name) DO NOTHING;

-- Patients (IDs auto-generate via next_patient_id(), so we capture them for the readings below)
WITH new_patients AS (
  INSERT INTO patients (name, age, sex, region, community, condition_id)
  SELECT p.name, p.age, p.sex, p.region, p.community, c.id
  FROM (VALUES
    ('Abena Owusu',  54, 'F', 'Ashanti',       'Bantama',     'Type 2 Diabetes'),
    ('Kwame Asante', 61, 'M', 'Greater Accra', 'Madina',      'Hypertension'),
    ('Ama Serwaa',   19, 'F', 'Northern',      'Tamale',      'Sickle Cell Disease'),
    ('Yaw Boateng',  67, 'M', 'Volta',         'Hohoe',       'Chronic Kidney Disease'),
    ('Efua Mensah',  33, 'F', 'Central',       'Cape Coast',  'Asthma'),
    ('Kojo Appiah',  58, 'M', 'Eastern',       'Koforidua',   'Type 2 Diabetes'),
    ('Adjoa Darko',  71, 'F', 'Ashanti',       'Ejisu',       'Hypertension'),
    ('Fiifi Arthur', 45, 'M', 'Western',       'Takoradi',    'Chronic Kidney Disease')
  ) AS p(name, age, sex, region, community, condition_name)
  JOIN conditions c ON c.name = p.condition_name
  RETURNING id, name
)
INSERT INTO vitals_readings (patient_id, reading_date, value)
SELECT np.id, d.reading_date, d.value
FROM new_patients np
JOIN (VALUES
  ('Abena Owusu',  DATE '2026-02-12', 118), ('Abena Owusu',  DATE '2026-03-18', 122),
  ('Abena Owusu',  DATE '2026-04-22', 125), ('Abena Owusu',  DATE '2026-05-27', 129),
  ('Abena Owusu',  DATE '2026-06-30', 133), ('Abena Owusu',  DATE '2026-08-01', 136),

  ('Kwame Asante', DATE '2026-02-12', 128), ('Kwame Asante', DATE '2026-03-18', 130),
  ('Kwame Asante', DATE '2026-04-22', 133), ('Kwame Asante', DATE '2026-05-27', 136),
  ('Kwame Asante', DATE '2026-06-30', 138), ('Kwame Asante', DATE '2026-08-01', 141),

  ('Ama Serwaa',   DATE '2026-02-12', 9.4), ('Ama Serwaa',   DATE '2026-03-18', 9.2),
  ('Ama Serwaa',   DATE '2026-04-22', 9.0), ('Ama Serwaa',   DATE '2026-05-27', 8.7),
  ('Ama Serwaa',   DATE '2026-06-30', 8.5), ('Ama Serwaa',   DATE '2026-08-01', 8.3),

  ('Yaw Boateng',  DATE '2026-02-12', 71),  ('Yaw Boateng',  DATE '2026-03-18', 68),
  ('Yaw Boateng',  DATE '2026-04-22', 66),  ('Yaw Boateng',  DATE '2026-05-27', 63),
  ('Yaw Boateng',  DATE '2026-06-30', 61),  ('Yaw Boateng',  DATE '2026-08-01', 59),

  ('Efua Mensah',  DATE '2026-02-12', 460), ('Efua Mensah',  DATE '2026-03-18', 445),
  ('Efua Mensah',  DATE '2026-04-22', 430), ('Efua Mensah',  DATE '2026-05-27', 415),
  ('Efua Mensah',  DATE '2026-06-30', 402), ('Efua Mensah',  DATE '2026-08-01', 390),

  ('Kojo Appiah',  DATE '2026-02-12', 132), ('Kojo Appiah',  DATE '2026-03-18', 137),
  ('Kojo Appiah',  DATE '2026-04-22', 141), ('Kojo Appiah',  DATE '2026-05-27', 145),
  ('Kojo Appiah',  DATE '2026-06-30', 148), ('Kojo Appiah',  DATE '2026-08-01', 151),

  ('Adjoa Darko',  DATE '2026-02-12', 146), ('Adjoa Darko',  DATE '2026-03-18', 147),
  ('Adjoa Darko',  DATE '2026-04-22', 149), ('Adjoa Darko',  DATE '2026-05-27', 150),
  ('Adjoa Darko',  DATE '2026-06-30', 151), ('Adjoa Darko',  DATE '2026-08-01', 152),

  ('Fiifi Arthur', DATE '2026-02-12', 88),  ('Fiifi Arthur', DATE '2026-03-18', 86),
  ('Fiifi Arthur', DATE '2026-04-22', 85),  ('Fiifi Arthur', DATE '2026-05-27', 83),
  ('Fiifi Arthur', DATE '2026-06-30', 82),  ('Fiifi Arthur', DATE '2026-08-01', 81)
) AS d(name, reading_date, value) ON d.name = np.name;
