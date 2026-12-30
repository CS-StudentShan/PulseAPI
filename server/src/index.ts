
import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";

import monitorRoutes from "./routes/monitorRoutes.js";
import incidentRoutes from "./routes/incidentRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";
import readinessRoutes from "./routes/readinessRoutes.js";
import createAuthRoutes from "./routes/authRoutes.js";
import { createAdminAuth } from "./services/adminAuth.js";
import { configuredTarget } from "./services/monitorTarget.js";
import { startMonitoringWorker } from "./workers/monitorWorker.js";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 5000);

const publicDemo =
  process.env.PUBLIC_DEMO === "true" ||
  process.env.NODE_ENV === "production";

if (publicDemo && (!process.env.PULSEAPI_PROBE_ORIGIN ||
    !configuredTarget(process.env.PULSEAPI_PROBE_ORIGIN).url.startsWith("https://"))) {
  throw new Error("Public mode requires your own deployed HTTPS PULSEAPI_PROBE_ORIGIN and a dedicated demo database");
}

const adminAuth = createAdminAuth(publicDemo, process.env.PULSEAPI_ADMIN_KEY);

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

// Authorize writes. Public demo and unconfigured instances are read-only.
app.use("/api/monitors", (req, res, next) => {
  const access = adminAuth.monitorAccess(req.method, req.get("Authorization"));
  if (access === 200) {
    next();
    return;
  }

  res.status(access).json({
    message: access === 403
      ? "Monitor management is read-only"
      : "Administrator authentication required",
  });
});

// API routes
app.use("/api/ready", readinessRoutes);
app.use("/api/auth", createAuthRoutes(adminAuth));
app.use("/api/monitors", monitorRoutes);
app.use("/api/incidents", incidentRoutes);
app.use("/api/analytics", analyticsRoutes);

// Start server
app.listen(
  PORT,
  publicDemo ? "0.0.0.0" : "127.0.0.1",
  () => {
    console.log(`PulseAPI backend running on port ${PORT}`);
    console.log(`[Auth] Mode: ${adminAuth.mode}`);

    if (simulateOutage) {
      console.warn("[Testing] Local outage simulation enabled");
    }

    if (
      !publicDemo &&
      process.env.ENABLE_LOCAL_MONITORING === "true" &&
      !process.env.PULSEAPI_PROBE_ORIGIN
    ) {
      startMonitoringWorker();
    }
  }
);
