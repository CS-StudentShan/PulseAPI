import { useEffect, useState } from "react";
import { Activity, CheckCircle2, Clock, ShieldCheck } from "lucide-react";
import {
  Area, AreaChart, CartesianGrid, Line, LineChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import api from "../services/api";
import { analyticsCsv } from "../utils/analyticsCsv";

type Range = "24h" | "7d" | "30d";

interface Metrics {
  checks: number;
  successful: number;
  failed: number;
  uptime: number | null;
  averageLatency: number | null;
  p95Latency: number | null;
  maxLatency: number | null;
}
interface AnalyticsResponse {
  monitorName: string | null;
  range: Range;
  start: string;
  end: string;
  bucketHours: number;
  summary: Metrics & {
    incidentsStarted: number;
    incidentsResolved: number;
    mttrSeconds: number | null;
  };
  points: (Metrics & { time: string })[];
}

const ranges: { value: Range; label: string }[] = [
  { value: "24h", label: "24 hours" },
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
];

const tooltipStyle = {
  backgroundColor: "#101827",
  border: "1px solid #334155",
  borderRadius: "10px",
  color: "#ffffff",
};

function numberLabel(value: number | null | undefined, unit: string) {
  return value == null ? "—" : `${value.toLocaleString(undefined, { maximumFractionDigits: 2 })}${unit}`;
}

function durationLabel(seconds: number | null | undefined) {
  if (seconds == null) return "—";
  if (seconds < 60) return numberLabel(seconds, " s");
  if (seconds < 3600) return numberLabel(seconds / 60, " min");
  return numberLabel(seconds / 3600, " h");
}

export default function Analytics() {
  const [range, setRange] = useState<Range>("24h");
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const controller = new AbortController();

    async function load() {
      try {
        const response = await api.get<AnalyticsResponse>("/analytics", {
          params: { range },
          signal: controller.signal,
        });
        if (active) {
          setData(response.data);
          setError(false);
        }
      } catch {
        if (active) setError(true);
      } finally {
        if (active) timer = setTimeout(load, 30000);
      }
    }
    void load();
    return () => {
      active = false;
      controller.abort();
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [range]);

  const report = data?.range === range ? data : null;
  const summary = report?.summary;
  const cards = [
    { label: "Observed uptime", value: numberLabel(summary?.uptime, "%"), icon: ShieldCheck, color: "text-emerald-400", detail: "Successful / recorded checks" },
    { label: "Average latency", value: numberLabel(summary?.averageLatency, " ms"), icon: Activity, color: "text-sky-400", detail: "Successful requests" },
    { label: "P95 latency", value: numberLabel(summary?.p95Latency, " ms"), icon: Clock, color: "text-violet-400", detail: "95th percentile" },
    { label: "Mean recovery time", value: durationLabel(summary?.mttrSeconds), icon: CheckCircle2, color: "text-amber-400", detail: "Incidents resolved in period" },
  ];

  const tick = (value: string) =>
    range === "24h"
      ? new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      : new Date(value).toLocaleDateString([], { month: "short", day: "numeric" });
  const tooltipLabel = (value: unknown) => new Date(String(value)).toLocaleString();
  const hasChecks = !!summary?.checks;

  function downloadCsv() {
    if (!report) return;
    const blob = new Blob([analyticsCsv(report.points)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `pulseapi-analytics-${range}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const targetUptime = 99.9;
  const observed = summary && summary.checks > 0
    ? summary.successful / summary.checks * 100 : null;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-sm font-medium text-emerald-400">WORKSPACE / ANALYTICS</p>
          <h1 className="text-3xl font-bold">Reliability Analytics</h1>
          <p className="mt-2 text-sm text-slate-400">Historical performance of the configured PulseAPI monitor.</p>
        </div>
        <div className="flex flex-wrap gap-1 rounded-lg border border-slate-800 bg-[#111927] p-1" aria-label="Reporting period">
          {ranges.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={range === option.value}
              onClick={() => { setError(false); setRange(option.value); }}
              className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${range === option.value ? "bg-emerald-500/15 text-emerald-400" : "text-slate-400 hover:text-white"}`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#111927] p-4">
        <div>
          <p className="text-sm font-medium">Observed reliability objective · {targetUptime}%</p>
          <p className="mt-1 text-xs text-slate-400">
            {observed === null ? "No observations yet" : observed >= targetUptime
              ? "Recorded checks meet the objective" : "Recorded checks are below the objective"}
            {" · "}sample-based comparison, not a continuous uptime guarantee.
          </p>
        </div>
        <button type="button" onClick={downloadCsv} disabled={!report}
          className="rounded-lg border border-slate-700 px-4 py-2 text-sm hover:bg-slate-800 disabled:opacity-50">
          Export CSV
        </button>
      </div>

      <div className="flex flex-wrap justify-between gap-3 text-xs text-slate-400">
        <span>{report?.monitorName ?? "PulseAPI Health (Live)"} · {summary?.checks ?? "—"} recorded checks</span>
        <span className={error ? "text-red-400" : "text-emerald-400"}>
          {error ? "Refresh failed · retrying" : report ? "Auto-refresh · 30 seconds" : "Loading report…"}
        </span>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          Unable to load current analytics. {report ? "Showing the previous report." : "Automatically retrying."}
        </div>
      )}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, color, detail }) => (
          <div key={label} className="min-w-0 rounded-xl border border-slate-800 bg-[#111927] p-5">
            <div className="flex items-center justify-between gap-2 text-sm text-slate-400">
              {label}<Icon size={21} className={color} />
            </div>
            <p className={`mt-4 text-3xl font-bold tracking-tight ${color}`}>{value}</p>
            <p className="mt-2 text-xs text-slate-500">{detail}</p>
          </div>
        ))}
      </section>

      {!report || !hasChecks ? (
        <section className="flex min-h-60 flex-col items-center justify-center gap-3 rounded-xl border border-slate-800 bg-[#111927] p-6 text-center">
          <Activity className="text-slate-500" size={40} />
          <h2 className="font-semibold">{!report ? "Waiting for analytics" : "No checks in this period"}</h2>
          <p className="text-sm text-slate-400">{!report ? "The report will appear when the API responds." : "Keep the local monitoring worker running to collect history."}</p>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <section className="min-w-0 rounded-xl border border-slate-800 bg-[#111927] p-5">
            <h2 className="font-semibold">Availability trend</h2>
            <p className="mt-1 text-xs text-slate-400">Successful checks per {report.bucketHours === 1 ? "hour" : "24-hour interval"}</p>
            <div className="mt-5 h-64 min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={report.points}>
                  <CartesianGrid stroke="#243044" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="time" tickFormatter={tick} stroke="#64748b" fontSize={11} minTickGap={24} />
                  <YAxis domain={[0, 100]} unit="%" stroke="#64748b" fontSize={11} width={46} />
                  <Tooltip contentStyle={tooltipStyle} labelFormatter={tooltipLabel} />
                  <Area type="linear" dataKey="uptime" name="Observed uptime (%)" stroke="#34d399" fill="#10b981" fillOpacity={0.13} connectNulls={false} dot={{ r: 2 }} isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>
          <section className="min-w-0 rounded-xl border border-slate-800 bg-[#111927] p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-semibold">Response time trend</h2>
                <p className="mt-1 text-xs text-slate-400">Successful requests · milliseconds</p>
              </div>
              <div className="flex gap-3 text-xs">
                <span className="text-sky-400">Average</span>
                <span className="text-violet-400">P95</span>
              </div>
            </div>
            <div className="mt-5 h-64 min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={report.points}>
                  <CartesianGrid stroke="#243044" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="time" tickFormatter={tick} stroke="#64748b" fontSize={11} minTickGap={24} />
                  <YAxis domain={[0, "auto"]} unit=" ms" stroke="#64748b" fontSize={11} width={58} />
                  <Tooltip contentStyle={tooltipStyle} labelFormatter={tooltipLabel} />
                  <Line type="linear" dataKey="averageLatency" name="Average latency (ms)" stroke="#38bdf8" strokeWidth={2} connectNulls={false} dot={{ r: 2 }} isAnimationActive={false} />
                  <Line type="linear" dataKey="p95Latency" name="P95 latency (ms)" stroke="#a78bfa" strokeWidth={2} connectNulls={false} dot={{ r: 2 }} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      )}

      <section className="rounded-xl border border-slate-800 bg-[#111927] p-5">
        <h2 className="font-semibold">Period summary</h2>
        <dl className="mt-4 grid grid-cols-2 gap-5 text-sm sm:grid-cols-3 xl:grid-cols-5">
          {[
            ["Successful checks", numberLabel(summary?.successful, "")],
            ["Failed checks", numberLabel(summary?.failed, "")],
            ["Maximum latency", numberLabel(summary?.maxLatency, " ms")],
            ["Incidents started", numberLabel(summary?.incidentsStarted, "")],
            ["Incidents resolved", numberLabel(summary?.incidentsResolved, "")],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-slate-400">{label}</dt>
              <dd className="mt-1 text-xl font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <p className="text-xs leading-relaxed text-slate-500">
        Excludes inactive sample monitors. Local history may contain controlled outage simulations; use a fresh independent target for production measurements. Uptime reflects observed checks, not continuous availability. Empty intervals are gaps, not failures. MTTR measures full duration of incidents resolved within the selected period.
      </p>
    </div>
  );
}
