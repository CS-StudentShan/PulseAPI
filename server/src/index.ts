
import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";

import monitorRoutes from "./routes/monitorRoutes.js";
import { startMonitoringWorker } from "./workers/monitorWorker.js";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 5000);

const allowedOrigins = [
  "http://localhost:5173",
  process.env.CLIENT_ORIGIN,
].filter((origin): origin is string => Boolean(origin));

const publicDemo =
  process.env.NODE_ENV === "production" ||
  process.env.PUBLIC_DEMO === "true";

app.use(helmet());
app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({
    message: "Welcome to PulseAPI",
    version: "0.3.0",
  });
});

app.get("/api/health", (_req, res) => {
  res.json({
    status: "operational",
    service: "PulseAPI",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

app.use("/api/monitors", (req, res, next) => {
  if (
    publicDemo &&
    !["GET", "HEAD", "OPTIONS"].includes(req.method)
  ) {
    res.status(403).json({
      message: "Public demo is read-only",
    });
    return;
  }

  next();
});

app.use("/api/monitors", monitorRoutes);

app.listen(
  PORT,
  publicDemo ? "0.0.0.0" : "127.0.0.1",
  () => {
    console.log(`PulseAPI backend running on port ${PORT}`);

    if (
      !publicDemo &&
      process.env.ENABLE_LOCAL_MONITORING === "true"
    ) {
      startMonitoringWorker();
    }
  }
);
