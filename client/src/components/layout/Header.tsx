
import { Activity } from "lucide-react";
import { useHealth } from "../../hooks/useHealth";

export default function Header() {
  const { health, loading, error } = useHealth();

  const online =
    !error && health?.status === "operational";

  return (
    <header className="flex flex-wrap items-center justify-between gap-4 mb-8">

      <div>
        <p className="text-sm text-emerald-400 mb-2">
          WORKSPACE / OVERVIEW
        </p>

        <h1 className="text-3xl font-bold">
          Overview
        </h1>

        <p className="text-slate-400 mt-2 text-sm">
          Monitor your API infrastructure in one place.
        </p>
      </div>

      <div className="flex flex-col items-end gap-2">

        <div
          className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-sm ${
            loading
              ? "border-slate-700 text-slate-400"
              : online
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
              : "border-red-500/30 bg-red-500/10 text-red-400"
          }`}
        >
          <Activity size={17} />

          <span
            className={`h-2 w-2 rounded-full ${
              loading
                ? "bg-slate-400"
                : online
                ? "bg-emerald-400 animate-pulse"
                : "bg-red-400"
            }`}
          />

          {loading
            ? "Connecting..."
            : online
            ? "Backend Online"
            : "Backend Offline"}
        </div>

        {online && health && (
          <p className="text-xs text-slate-500">
            Server uptime: {Math.floor(health.uptime)}s
          </p>
        )}

      </div>

    </header>
  );
}
