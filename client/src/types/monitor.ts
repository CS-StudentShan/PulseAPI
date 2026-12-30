
export type MonitorStatus =
  | "pending"
  | "operational"
  | "degraded"
  | "down";

export interface Monitor {
  id: number;
  name: string;
  url: string;
  status: MonitorStatus;
  responseTime: number | null;
  uptime: number | null;
  lastChecked: string;
  isManaged?: boolean;
  freshness?: "fresh" | "stale" | "waiting";
  interval?: number;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface LatencyData {
  time: string;
  latency: number;
}
