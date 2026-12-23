export interface Monitor {
  id: number;
  name: string;
  url: string;
  status: "operational" | "degraded" | "down";
  responseTime: number | null;
  uptime: number;
  lastChecked: string;
}

export interface LatencyData {
  time: string;
  latency: number;
}