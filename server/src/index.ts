
import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";

import monitorRoutes from "./routes/monitorRoutes.js";
import incidentRoutes from "./routes/incidentRoutes.js";
import { startMonitoringWorker } from "./workers/monitorWorker.js";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 5000);

const publicDemo =
  process.env.PUBLIC_DEMO === "true" ||
  process.env.NODE_ENV === "production";

const simulateOutage =
  !publicDemo &&
  process.env.PULSEAPI_SIMULATE_OUTAGE === "true";

const allowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  process.env.CLIENT_ORIGIN,
].filter(Boolean);

app.use(helmet());

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Origin not allowed by CORS"));
      }
    },
  })
);

app.use(express.json({ limit: "100kb" }));

// Root endpoint
app.get("/", (_req, res) => {
  res.json({
    service: "PulseAPI",
    status: "running",
  });
});

// Health endpoint
app.get("/api/health", (_req, res) => {
  if (simulateOutage) {
    res.status(503).json({
      status: "down",
      service: "PulseAPI",
      message: "Controlled local outage simulation",
      simulation: true,
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });

    return;
  }

  res.json({
    status: "operational",
    service: "PulseAPI",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// Protect public demo from modifications
app.use("/api/monitors", (req, res, next) => {
  const allowedMethods = ["GET", "HEAD", "OPTIONS"];

  if (publicDemo && !allowedMethods.includes(req.method)) {
    res.status(403).json({
      message: "Public demo is read-only",
    });

    return;
  }

  next();
});

// API routes
app.use("/api/monitors", monitorRoutes);
app.use("/api/incidents", incidentRoutes);

// Start server
app.listen(
  PORT,
  publicDemo ? "0.0.0.0" : "127.0.0.1",
  () => {
    console.log(`PulseAPI backend running on port ${PORT}`);

    if (simulateOutage) {
      console.warn("[Testing] Local outage simulation enabled");
    }

    if (
      !publicDemo &&
      process.env.ENABLE_LOCAL_MONITORING === "true"
    ) {
      startMonitoringWorker();
    }
  }
);
