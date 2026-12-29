
import { useEffect, useState } from "react";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import api from "../../services/api";

interface HistoryPoint {
  time: string;
  latency: number | null;
  status: string;
}

interface HistoryResponse {
  monitorName: string | null;
  points: HistoryPoint[];
}

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function LatencyChart() {
  const [points, setPoints] = useState<HistoryPoint[]>([]);
  const [monitorName, setMonitorName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;

    async function fetchHistory() {
      try {
        const response = await api.get<HistoryResponse>(
          "/monitors/live/history"
        );

        if (active) {
          setPoints(response.data.points);
          setMonitorName(
            response.data.monitorName ?? "Live Monitor"
          );
          setError(false);
        }
      } catch {
        if (active) {
          setError(true);
        }
      } finally {
        if (active) {
          setLoading(false);
          timer = setTimeout(fetchHistory, 10000);
        }
      }
    }

    void fetchHistory();

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  return (
    <section className="rounded-xl border border-slate-800 bg-[#101827] p-6">

      {/* Chart Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">

        <div>
          <h2 className="text-lg font-semibold">
            Live API Response Time
          </h2>

          <p className="text-sm text-slate-400 mt-1">
            {monitorName || "PulseAPI"} · Last 24 hours
          </p>
        </div>

        {!error && !loading && points.length > 0 && (
          <span className="flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1 text-xs text-emerald-400">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            Auto-refresh
          </span>
        )}

      </div>

      {/* Chart States */}
      {loading ? (
        <p className="py-24 text-center text-slate-400">
          Loading monitoring history...
        </p>

      ) : error ? (

        <p className="py-24 text-center text-red-400">
          Unable to load monitoring history.
        </p>

      ) : points.length === 0 ? (

        <p className="py-24 text-center text-slate-400">
          Waiting for monitoring data...
        </p>

      ) : (

        <div className="h-[300px] min-w-0">

          <ResponsiveContainer width="100%" height="100%">

            <AreaChart data={points}>

              <defs>
                <linearGradient
                  id="liveLatencyGradient"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="5%"
                    stopColor="#10b981"
                    stopOpacity={0.35}
                  />

                  <stop
                    offset="95%"
                    stopColor="#10b981"
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>

              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#243044"
                vertical={false}
              />

              <XAxis
                dataKey="time"
                tickFormatter={formatTime}
                stroke="#64748b"
                fontSize={12}
              />

              <YAxis
                stroke="#64748b"
                fontSize={12}
                unit=" ms"
              />

              <Tooltip
                labelFormatter={(value) =>
                  new Date(String(value)).toLocaleString()
                }
                contentStyle={{
                  backgroundColor: "#101827",
                  border: "1px solid #334155",
                  borderRadius: "10px",
                  color: "#ffffff",
                }}
              />

              <Area
                type="monotone"
                dataKey="latency"
                name="Response time"
                stroke="#10b981"
                strokeWidth={2}
                fill="url(#liveLatencyGradient)"
                connectNulls={false}
                dot={{ r: 3 }}
              />

            </AreaChart>

          </ResponsiveContainer>

        </div>
      )}

      {/* Chart Footer */}
      <div className="mt-4 flex flex-wrap justify-between gap-2 text-xs text-slate-500">
        <span>
          {points.length} recorded checks
        </span>

        <span>
          PostgreSQL · Refresh every 10s
        </span>
      </div>

    </section>
  );
}
