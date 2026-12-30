
import { useEffect, useState } from "react";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  Clock,
  RefreshCw,
} from "lucide-react";

import api from "../services/api";

interface Incident {
  id: number;
  reason: string;
  startedAt: string;
  resolvedAt: string | null;
  status: "ongoing" | "resolved";
  duration: number;
  monitor: {
    id: number;
    name: string;
  };
}

interface IncidentStats {
  total: number;
  ongoing: number;
  resolved: number;
}

function formatDuration(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;

  return `${hours}h ${minutes}m ${remainingSeconds}s`;
}

export default function Incidents() {
  const [incidents, setIncidents] = useState<Incident[]>([]);

  const [stats, setStats] = useState<IncidentStats>({
    total: 0,
    ongoing: 0,
    resolved: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function fetchIncidents() {
      try {
        const [historyResponse, statsResponse] =
          await Promise.all([
            api.get<Incident[]>("/incidents"),
            api.get<IncidentStats>("/incidents/stats"),
          ]);

        if (!active) return;

        setIncidents(historyResponse.data);
        setStats(statsResponse.data);
        setError(false);
      } catch {
        if (active) {
          setError(true);
        }
      } finally {
        if (active) {
          setLoading(false);
          timer = setTimeout(fetchIncidents, 10000);
        }
      }
    }

    void fetchIncidents();

    return () => {
      active = false;

      if (timer !== undefined) {
        clearTimeout(timer);
      }
    };
  }, []);

  const cards = [
    {
      title: "Total Incidents",
      value: stats.total,
      icon: Activity,
      color: "text-blue-400",
      background: "bg-blue-500/10",
    },
    {
      title: "Ongoing Incidents",
      value: stats.ongoing,
      icon: AlertCircle,
      color: "text-red-400",
      background: "bg-red-500/10",
    },
    {
      title: "Resolved Incidents",
      value: stats.resolved,
      icon: CheckCircle2,
      color: "text-emerald-400",
      background: "bg-emerald-500/10",
    },
  ];

  return (
    <div className="space-y-8">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-sm font-medium text-emerald-400">
            WORKSPACE / INCIDENTS
          </p>

          <h1 className="text-3xl font-bold text-white">
            Incident Management
          </h1>

          <p className="mt-2 text-slate-400">
            Track API outages, recovery times and service reliability.
          </p>
        </div>

        <div
          className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-sm ${
            error
              ? "border-red-500/20 bg-red-500/10 text-red-400"
              : "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
          }`}
        >
          <RefreshCw size={15} />

          {loading
            ? "Connecting..."
            : error
              ? "Connection Error"
              : "Live Updates"}
        </div>
      </div>

      {/* Connection error */}
      {error && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-5 text-red-400">
          Unable to retrieve incident data. Automatically retrying...
        </div>
      )}

      {/* Statistics cards */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {cards.map((card) => (
          <div
            key={card.title}
            className="rounded-xl border border-slate-800 bg-[#111927] p-6"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-400">
                {card.title}
              </p>

              <div
                className={`rounded-lg p-3 ${card.background}`}
              >
                <card.icon
                  size={22}
                  className={card.color}
                />
              </div>
            </div>

            <p
              className={`mt-4 text-3xl font-bold ${card.color}`}
            >
              {loading || error ? "—" : card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Incident history */}
      <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#111927]">

        <div className="flex items-center justify-between border-b border-slate-800 p-6">
          <h2 className="text-lg font-semibold text-white">
            Incident History
          </h2>

          <span className="text-sm text-slate-400">
            Latest 100 incidents
          </span>
        </div>

        {loading ? (
          <div className="p-16 text-center text-slate-400">
            Loading incidents...
          </div>
        ) : error ? (
          <div className="p-16 text-center text-slate-400">
            Incident history is currently unavailable.
          </div>
        ) : incidents.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-16">

            <ShieldCheck
              size={56}
              className="mb-4 text-emerald-400"
            />

            <h3 className="text-lg font-semibold text-white">
              No incidents recorded
            </h3>

            <p className="mt-2 text-center text-sm text-slate-400">
              Detected API outages will automatically appear here.
            </p>

          </div>
        ) : (
          <div className="overflow-x-auto">

            <table className="w-full text-left text-sm">

              <thead className="bg-slate-900/50 text-slate-400">
                <tr>
                  <th className="p-4">Monitor</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Reason</th>
                  <th className="p-4">Started</th>
                  <th className="p-4">Resolved</th>
                  <th className="p-4">Duration</th>
                </tr>
              </thead>

              <tbody>
                {incidents.map((incident) => (
                  <tr
                    key={incident.id}
                    className="border-t border-slate-800 transition hover:bg-slate-800/30"
                  >
                    <td className="p-4 font-medium text-white">
                      {incident.monitor.name}
                    </td>

                    <td className="p-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs ${
                          incident.status === "ongoing"
                            ? "bg-red-500/10 text-red-400"
                            : "bg-emerald-500/10 text-emerald-400"
                        }`}
                      >
                        {incident.status === "ongoing"
                          ? "Ongoing"
                          : "Resolved"}
                      </span>
                    </td>

                    <td className="max-w-xs break-words p-4 text-slate-400">
                      {incident.reason}
                    </td>

                    <td className="whitespace-nowrap p-4 text-slate-400">
                      {new Date(
                        incident.startedAt
                      ).toLocaleString()}
                    </td>

                    <td className="whitespace-nowrap p-4 text-slate-400">
                      {incident.resolvedAt
                        ? new Date(
                            incident.resolvedAt
                          ).toLocaleString()
                        : "Pending"}
                    </td>

                    <td className="p-4 text-slate-300">
                      <div className="flex items-center gap-2 whitespace-nowrap">
                        <Clock size={14} />

                        {formatDuration(incident.duration)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        )}
      </div>

      {/* Footer */}
      <p className="text-center text-xs text-slate-500">
        Incident data refreshes automatically every 10 seconds.
      </p>

    </div>
  );
}
