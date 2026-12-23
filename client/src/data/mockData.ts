import type { Monitor, LatencyData } from "../types/monitor";

export const monitors: Monitor[] = [
  {
    id: 1,
    name: "Authentication API",
    url: "https://auth.example.com",
    status: "operational",
    responseTime: 98,
    uptime: 99.99,
    lastChecked: "Just now",
  },
  {
    id: 2,
    name: "Payment API",
    url: "https://payment.example.com",
    status: "operational",
    responseTime: 142,
    uptime: 99.95,
    lastChecked: "Just now",
  },
  {
    id: 3,
    name: "User Service",
    url: "https://users.example.com",
    status: "operational",
    responseTime: 112,
    uptime: 100,
    lastChecked: "1 min ago",
  },
  {
    id: 4,
    name: "Notification API",
    url: "https://notify.example.com",
    status: "down",
    responseTime: null,
    uptime: 94.2,
    lastChecked: "2 min ago",
  },
  {
    id: 5,
    name: "Analytics API",
    url: "https://analytics.example.com",
    status: "degraded",
    responseTime: 420,
    uptime: 98.5,
    lastChecked: "Just now",
  },
];

export const latencyData: LatencyData[] = [
  { time: "00:00", latency: 110 },
  { time: "02:00", latency: 125 },
  { time: "04:00", latency: 98 },
  { time: "06:00", latency: 145 },
  { time: "08:00", latency: 130 },
  { time: "10:00", latency: 280 },
  { time: "12:00", latency: 190 },
  { time: "14:00", latency: 115 },
  { time: "16:00", latency: 135 },
  { time: "18:00", latency: 105 },
  { time: "20:00", latency: 120 },
  { time: "22:00", latency: 98 },
];