# ClinTrace API

Backend for ClinTrace, a chronic disease tracking system for the Ghanaian healthcare context.

## Setup

```bash
npm install
cp .env.example .env        # then fill in DATABASE_URL
createdb clintrace          # or use an existing Postgres instance
npm run db:setup            # runs schema.sql then seed.sql
npm run dev                 # starts the API on http://localhost:4000
```

## Data model

- **conditions** — the chronic condition catalog (Type 2 Diabetes, Hypertension, Sickle Cell
  Disease, Chronic Kidney Disease, Asthma), each with its tracked metric, unit, healthy range,
  and the threshold that triggers a flag.
- **patients** — one row per patient, linked to a condition. IDs auto-generate as `GH-CT-1042`, etc.
- **vitals_readings** — one row per clinic visit reading, linked to a patient.

Status (`Stable` / `Monitor` / `Flagged`) is never stored — it's computed from the latest
reading against the condition's range and threshold, in `status.js`, so the API and the
frontend prototype always agree on the logic.

## API reference

| Method | Route                        | Description                                      |
|--------|-------------------------------|---------------------------------------------------|
| GET    | `/api/health`                 | Health check                                       |
| GET    | `/api/conditions`             | List all tracked conditions                        |
| GET    | `/api/patients`                | List patients, with latest reading + status. Supports `?search=` and `?condition=` |
| GET    | `/api/patients/:id`            | Patient detail with full reading history            |
| POST   | `/api/patients`                | Register a patient + starting reading               |
| POST   | `/api/patients/:id/readings`   | Log a new reading for an existing patient           |
| GET    | `/api/dashboard/summary`       | KPIs, condition breakdown, and flagged patients      |

### Register a patient

```
POST /api/patients
{
  "name": "Abena Owusu",
  "age": 54,
  "sex": "F",
  "region": "Ashanti",
  "community": "Bantama",
  "condition": "Type 2 Diabetes",
  "value": 118,
  "date": "2026-08-02"   // optional, defaults to today
}
```

### Log a reading

```
POST /api/patients/GH-CT-1042/readings
{ "value": 131, "date": "2026-08-02" }
```

## Connecting the frontend

Replace the `SEED_PATIENTS` mock state in `ClinTraceApp.jsx` with calls to this API:
- On load: `GET /api/dashboard/summary` for the dashboard, `GET /api/patients` for the registry
- On patient click: `GET /api/patients/:id`
- On "Register patient": `POST /api/patients`
