import { useEffect, useState } from "react";
import { Activity, Clock, ShieldCheck, AlertCircle } from "lucide-react";
import api from "../../services/api";

interface ReadyResponse {
  status: "ready" | "not_ready";
  database: "reachable" | "unavailable";
  checkedAt: string;
  responseTimeMs: number | null;
}

export default function DependencyStatus() {
  const [data, setData] = useState<ReadyResponse | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "unknown">("loading");

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const controller = new AbortController();
    async function poll() {
      try {
        const response = await api.get<ReadyResponse>("/ready", {
          signal: controller.signal,
          validateStatus: code => code === 200 || code === 503,
        });
        if (response.data.status !== "ready" && response.data.status !== "not_ready") {
          throw new Error("Invalid readiness response");
        }
        if (active) {
          setData(response.data);
          setState("ok");
        }
      } catch {
        if (active) {
          setData(null);
          setState("unknown");
        }
      } finally {
        if (active) timer = setTimeout(poll, 15000);
      }
    }
    void poll();
    return () => {
      active = false;
      controller.abort();
      if (timer !== undefined) clearTimeout(timer);
    };
  }, []);

  const healthy = state === "ok" && data?.status === "ready";
  const failed = state === "ok" && data?.status === "not_ready";
  const label = state === "loading" ? "Checking…" : healthy ? "Reachable" : failed ? "Unavailable" : "Unknown";
  const tone = healthy ? "text-emerald-400" : failed ? "text-red-400" : "text-slate-400";
  const Icon = healthy ? ShieldCheck : failed ? AlertCircle : Activity;

  return (
    <section className="mb-6 rounded-xl border border-slate-800 bg-[#111927] p-5" aria-live="polite">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Icon size={20} className={tone}/>
            <h2 className="font-semibold">Database readiness</h2>
            <span className={`rounded-md border border-slate-700 px-2 py-0.5 text-xs ${tone}`}>{label}</span>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            {healthy ? "The API successfully executed a lightweight PostgreSQL query."
              : failed ? "The API responded, but the database check failed or timed out."
                : state === "loading" ? "Checking the API's database dependency."
                  : "Readiness endpoint could not be reached; database state is unknown."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-5 text-xs text-slate-400">
          <div>
            <span className="flex items-center gap-1"><Clock size={14}/> Query response</span>
            <p className="mt-1 font-semibold text-white">{data?.responseTimeMs == null ? "—" : `${data.responseTimeMs} ms`}</p>
          </div>
          <div>
            <span>Last observation</span>
            <p className="mt-1 font-semibold text-white">{data ? new Date(data.checkedAt).toLocaleTimeString() : "—"}</p>
          </div>
        </div>
      </div>
      <p className="mt-4 text-xs text-slate-500">Refreshes every 15 seconds. A failed dependency check is distinct from an unreachable API.</p>
    </section>
  );
}
