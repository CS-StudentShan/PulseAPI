
export interface Monitor {
  id: number;
  name: string;
  url: string;
  status: "operational" | "degraded" | "down";
  responseTime: number | null;
  uptime: number;
  lastChecked: string;
}

export const monitors: Monitor[] = [
  {
    id: 1,
    name: "Authentication API",
    url: "https://auth.example.com",
    status: "operational",
    responseTime: 98,
    uptime: 99.99,
    lastChecked: "Demo data",
  },
  {
    id: 2,
    name: "Payment API",
    url: "https://payment.example.com",
    status: "operational",
    responseTime: 142,
    uptime: 99.95,
    lastChecked: "Demo data",
  },
  {
    id: 3,
    name: "User Service",
    url: "https://users.example.com",
    status: "operational",
    responseTime: 112,
    uptime: 100,
    lastChecked: "Demo data",
  },
  {
    id: 4,
    name: "Notification API",
    url: "https://notify.example.com",
    status: "down",
    responseTime: null,
    uptime: 94.2,
    lastChecked: "Demo data",
  },
  {
    id: 5,
    name: "Analytics API",
    url: "https://analytics.example.com",
    status: "degraded",
    responseTime: 420,
    uptime: 98.5,
    lastChecked: "Demo data",
  },
];
