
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
  averageUptime: number;
  averageLatency: number;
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

export async function getStats() {
  const response = await api.get<DashboardStats>(
    "/monitors/stats"
  );
  return response.data;
}

export async function createMonitor(data: CreateMonitorData) {
  const response = await api.post("/monitors", data);
  return response.data;
}

export async function updateMonitor(
  id: number,
  data: UpdateMonitorData
) {
  const response = await api.patch(`/monitors/${id}`, data);
  return response.data;
}

export async function deleteMonitor(id: number) {
  await api.delete(`/monitors/${id}`);
}

export default api;
