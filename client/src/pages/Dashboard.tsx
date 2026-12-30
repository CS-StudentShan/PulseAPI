
import {
  Globe,
  Activity,
  Clock,
  AlertTriangle,
  LoaderCircle,
} from "lucide-react";

import Header from "../components/layout/Header";
import StatCard from "../components/dashboard/StatCard";
import LatencyChart from "../components/dashboard/LatencyChart";
import MonitorTable from "../components/dashboard/MonitorTable";
import DependencyStatus from "../components/dashboard/DependencyStatus";
import { useDashboard } from "../hooks/useDashboard";

export default function Dashboard() {
  const { monitors, stats, loading, error } = useDashboard();

  return (
    <main className="flex-1 min-w-0 p-5 lg:p-8">

      {/* Dashboard Header */}
      <Header />

      <DependencyStatus />

      {/* Loading State */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4">
          <LoaderCircle
            size={36}
            className="animate-spin text-emerald-400"
          />

          <p className="text-sm text-slate-400">
            Loading monitoring data...
          </p>
        </div>

      ) : error || !stats ? (

        /* Error State */
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-6">

          <div className="flex items-center gap-3">
            <AlertTriangle
              size={24}
              className="text-red-400"
            />

            <h2 className="text-lg font-semibold text-red-400">
              Connection Error
            </h2>
          </div>

          <p className="mt-3 text-sm text-slate-400">
            {error || "Monitoring data unavailable."}
          </p>

          <p className="mt-2 text-xs text-slate-500">
            Make sure the PulseAPI backend is running on port 5000.
          </p>

          <p className="mt-4 text-xs text-emerald-400 animate-pulse">
            Automatically retrying connection...
          </p>

        </div>

      ) : (
        <>

          {/* Dashboard Statistics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">

            <StatCard
              title="Live Targets"
              value={String(stats.total)}
              description={`${stats.operational} operational`}
              icon={Globe}
              color="text-blue-400"
            />

            <StatCard
              title="Observed Uptime"
              value={stats.averageUptime === null ? "—" : `${stats.averageUptime.toFixed(2)}%`}
              description={`${stats.checks} recorded checks · 24h`}
              icon={Activity}
              color="text-emerald-400"
            />

            <StatCard
              title="Average Response"
              value={stats.averageLatency === null ? "—" : `${stats.averageLatency} ms`}
              description="Successful checks · 24h"
              icon={Clock}
              color="text-purple-400"
            />

            <StatCard
              title="Endpoints Down"
              value={String(stats.down)}
              description={
                stats.freshness !== "fresh" ? "No current observation" : stats.down > 0
                  ? "Requires attention"
                  : "Latest check succeeded"
              }
              icon={AlertTriangle}
              color={
                stats.down > 0
                  ? "text-amber-400"
                  : "text-emerald-400"
              }
            />

          </div>

          {stats.freshness !== "fresh" && (
            <div className="mb-5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-300">
              {stats.freshness === "stale" ? "Monitoring data is stale. The latest service status is unknown." : "Waiting for the first recorded health check."}
            </div>
          )}

          {/* Monitoring Summary */}
          <div className="flex flex-wrap items-center gap-5 rounded-xl border border-slate-800 bg-[#101827] px-6 py-4 mb-8">

            <div className="flex items-center gap-2 text-sm text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              {stats.operational} Operational
            </div>

            <div className="flex items-center gap-2 text-sm text-amber-400">
              <span className="h-2 w-2 rounded-full bg-amber-400" />
              {stats.degraded} Degraded
            </div>

            <div className="flex items-center gap-2 text-sm text-red-400">
              <span className="h-2 w-2 rounded-full bg-red-400" />
              {stats.down} Down
            </div>

            <div className="ml-auto text-xs text-slate-500">
              Auto-refresh enabled · 10s
            </div>

          </div>

          {/* Dashboard Charts and Table */}
          <div className="space-y-8">

            <LatencyChart />

            <MonitorTable monitors={monitors} />

          </div>

          {/* Dashboard Footer */}
          <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-5 text-xs text-slate-500">

            <p>PulseAPI · Developer Intelligence Platform</p>

            <p>Recorded health checks · PostgreSQL · Local test history may contain simulated outages</p>

          </footer>

        </>
      )}

    </main>
  );
}
