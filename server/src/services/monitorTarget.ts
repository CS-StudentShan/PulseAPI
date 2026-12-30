export interface MonitorTarget {
  name: string;
  url: string;
}

export const localTarget: MonitorTarget = {
  name: "PulseAPI Health (Live)",
  url: "http://127.0.0.1:5000/api/health",
};

// Operator configuration only. Never pass a URL received from an API request or DB record.
export function configuredTarget(origin: string | undefined): MonitorTarget {
  if (!origin) return localTarget;
  const url = new URL(origin);
  const local = url.origin === "http://127.0.0.1:5000";
  const https = url.protocol === "https:" && url.port === "" &&
    /^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$/i.test(url.hostname) &&
    !url.hostname.endsWith(".local") && !url.hostname.endsWith(".localhost");
  if ((!local && !https) || url.username || url.password ||
      url.pathname !== "/" || url.search || url.hash) {
    throw new Error("PULSEAPI_PROBE_ORIGIN must be your own HTTPS origin or http://127.0.0.1:5000");
  }
  return { name: "PulseAPI Health (Independent)", url: `${url.origin}/api/health` };
}

export function freshness(lastChecked: Date | null, interval: number, now = Date.now()) {
  if (!lastChecked) return "waiting" as const;
  const age = now - lastChecked.getTime();
  return age < 0 || age >= Math.max(180, interval * 3) * 1000
    ? "stale" as const : "fresh" as const;
}
