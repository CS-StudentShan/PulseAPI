import "dotenv/config";
import { configuredTarget } from "./services/monitorTarget.js";
import { startMonitoringWorker } from "./workers/monitorWorker.js";

if (!process.env.PULSEAPI_PROBE_ORIGIN) {
  throw new Error("Set PULSEAPI_PROBE_ORIGIN to the origin of your own running PulseAPI server");
}
const target = configuredTarget(process.env.PULSEAPI_PROBE_ORIGIN);
console.log("[Probe] Independent monitoring enabled for the configured PulseAPI origin");
startMonitoringWorker(target, true);
