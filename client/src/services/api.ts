
import axios from "axios";
import type { Monitor } from "../types/monitor";

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    "http://localhost:5000/api",
  timeout: 5000,
});

export interface HealthResponse {
  status: string;
  service: string;
  timestamp: string;
  uptime: number;
}

export interface DashboardStats {
  total: number;
  operational: number;
  down: number;
  degraded: number;
  averageUptime: number;
  averageLatency: number;
}

export async function getHealth(): Promise<HealthResponse> {
  const response = await api.get<HealthResponse>("/health");
  return response.data;
}

export async function getMonitors(): Promise<Monitor[]> {
  const response = await api.get<Monitor[]>("/monitors");
  return response.data;
}

export async function getStats(): Promise<DashboardStats> {
  const response = await api.get<DashboardStats>("/monitors/stats");
  return response.data;
}

export default api;
