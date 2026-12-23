import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import { latencyData } from "../../data/mockData";

export default function LatencyChart() {
  return (
    <section className="rounded-xl border border-slate-800
      bg-[#101827] p-6">

      <div className="mb-6">
        <h2 className="text-lg font-semibold">
          API Response Time
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          Simulated latency over the last 24 hours
        </p>
      </div>

      <div className="h-[300px] min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={latencyData}>
            <defs>
              <linearGradient
                id="latencyGradient"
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
              stroke="#64748b"
              fontSize={12}
            />

            <YAxis
              stroke="#64748b"
              fontSize={12}
              unit=" ms"
            />

            <Tooltip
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
              stroke="#10b981"
              strokeWidth={3}
              fill="url(#latencyGradient)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}