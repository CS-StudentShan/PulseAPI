
import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
import monitorRoutes from "./routes/monitorRoutes.js";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.use(helmet());

app.use(cors({
  origin: "http://localhost:5173",
}));

app.use(express.json());

app.get("/", (_req, res) => {
  res.json({
    message: "Welcome to PulseAPI",
    version: "0.1.0",
  });
});

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "operational",
    service: "PulseAPI",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// Monitoring routes
app.use("/api/monitors", monitorRoutes);

app.listen(PORT, () => {
  console.log(`PulseAPI backend running on port ${PORT}`);
});

