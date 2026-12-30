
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
  pending: number;
  averageUptime: number | null;
  averageLatency: number | null;
  checks: number;
  freshness: "fresh" | "stale" | "waiting";
}

export interface CreateMonitorData {
  name: string;
  url: string;
  interval: number;
}

export interface UpdateMonitorData {
  name: string;
  interval: number;
}

export async function getHealth() {
  const response = await api.get<HealthResponse>("/health");
  return response.data;
}

export async function getMonitors() {
  const response = await api.get<Monitor[]>("/monitors");
  return response.data;
}

export async function getOverview() {
  const response = await api.get<{ monitors: Monitor[]; stats: DashboardStats }>("/monitors/overview");
  return response.data;
}

export async function getStats() {
  const response = await api.get<DashboardStats>(
    "/monitors/stats"
  );
  return response.data;
}

export async function createMonitor(data: CreateMonitorData, headers: Record<string, string>) {
  const response = await api.post("/monitors", data, { headers });
  return response.data;
}

export async function updateMonitor(
  id: number,
  data: UpdateMonitorData,
  headers: Record<string, string>
) {
  const response = await api.patch(`/monitors/${id}`, data, { headers });
  return response.data;
}

export async function deleteMonitor(id: number, headers: Record<string, string>) {
  await api.delete(`/monitors/${id}`, { headers });
}

export default api;
