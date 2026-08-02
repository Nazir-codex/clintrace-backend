require("dotenv").config();
const express = require("express");
const cors = require("cors");

const patientsRouter = require("./routes/patients");
const conditionsRouter = require("./routes/conditions");
const dashboardRouter = require("./routes/dashboard");

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/patients", patientsRouter);
app.use("/api/conditions", conditionsRouter);
app.use("/api/dashboard", dashboardRouter);

app.use((req, res) => res.status(404).json({ error: "Not found" }));

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`ClinTrace API running on port ${PORT}`));
