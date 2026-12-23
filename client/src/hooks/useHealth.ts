
import { useEffect, useState } from "react";
import { getHealth } from "../services/api";
import type { HealthResponse } from "../services/api";

export function useHealth() {
  const [health, setHealth] =
    useState<HealthResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;

    async function checkHealth() {
      try {
        const data = await getHealth();

        if (active) {
          setHealth(data);
          setError(false);
        }
      } catch {
        if (active) {
          setError(true);
          setHealth(null);
        }
      } finally {
        if (active) {
          setLoading(false);
          timer = setTimeout(checkHealth, 10000);
        }
      }
    }

    void checkHealth();

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  return { health, loading, error };
}
