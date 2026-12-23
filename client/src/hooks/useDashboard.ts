
import { useEffect, useState } from "react";
import { getMonitors, getStats } from "../services/api";
import type { DashboardStats } from "../services/api";
import type { Monitor } from "../types/monitor";

export function useDashboard() {
  const [monitors, setMonitors] = useState<Monitor[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;

    async function fetchDashboard() {
      try {
        const [monitorData, statsData] = await Promise.all([
          getMonitors(),
          getStats(),
        ]);

        if (active) {
          setMonitors(monitorData);
          setStats(statsData);
          setError(null);
        }
      } catch {
        if (active) {
          setError("Unable to fetch monitoring data.");
        }
      } finally {
        if (active) {
          setLoading(false);
          timer = setTimeout(fetchDashboard, 10000);
        }
      }
    }

    void fetchDashboard();

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  return { monitors, stats, loading, error };
}
