import { useEffect, useState } from "react";
import { Activity, Clock, ShieldCheck, CheckCircle2 } from "lucide-react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { analyticsCsv } from "../utils/analyticsCsv";

type Range = "24h" | "7d" | "30d";
type Metrics = {
  checks: number; successful: number; failed: number;
  uptime: number | null; averageLatency: number | null; p95Latency: number | null; maxLatency: number | null;
};
interface Report {
  range: Range;
  start: string;
  end: string;
  summary: Metrics & { incidentsStarted: number; incidentsResolved: number; mttrSeconds: number | null };
  points: (Metrics & { time: string })[];
}
interface Snapshot {
  schemaVersion: 1;
  capturedAt: string;
  reports: Record<Range, Report>;
}
const ranges: Range[] = ["24h","7d","30d"];
function format(value: number | null | undefined, suffix = "") {
  return value == null ? "—" : value.toLocaleString(undefined,{maximumFractionDigits:2}) + suffix;
}

export default function PublicStatus() {
  const [snapshot,setSnapshot] = useState<Snapshot | null>(null);
  const [range,setRange] = useState<Range>("24h");
  const [error,setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    fetch(`${import.meta.env.BASE_URL}status-snapshot.json`, {
      signal: controller.signal, cache: "no-store",
    })
      .then(response => {
        if (!response.ok) throw new Error("Snapshot missing");
        return response.json() as Promise<Snapshot>;
      })
      .then(data => {
        if (data.schemaVersion !== 1 || !data.reports?.["24h"] || !data.reports?.["7d"] || !data.reports?.["30d"]) throw new Error("Invalid snapshot");
        if (active) setSnapshot(data);
      })
      .catch(() => { if (active) setError(true); });
    return () => { active = false; controller.abort(); };
  }, []);

  const report = snapshot?.reports[range];
  const summary = report?.summary;
  const observed = summary && summary.checks ? summary.successful/summary.checks*100 : null;

  function download() {
    if (!report) return;
    const url = URL.createObjectURL(new Blob([analyticsCsv(report.points)], {type:"text/csv;charset=utf-8"}));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `pulseapi-observations-${range}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url),1000);
  }

  const tiles = [
    {label:"Observed uptime", value:format(summary?.uptime,"%"), color:"text-emerald-400", icon:ShieldCheck},
    {label:"Average latency", value:format(summary?.averageLatency," ms"), color:"text-sky-400", icon:Activity},
    {label:"P95 latency", value:format(summary?.p95Latency," ms"), color:"text-violet-400", icon:Clock},
    {label:"Recorded checks", value:format(summary?.checks), color:"text-amber-300", icon:CheckCircle2},
  ];
  const tooltipStyle = {backgroundColor:"#111927",border:"1px solid #334155",borderRadius:"10px",color:"#fff"};
  const timeLabel = (value: string) => range === "24h"
    ? new Date(value).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})
    : new Date(value).toLocaleDateString([], {month:"short",day:"numeric"});

  return (
    <div className="min-h-screen bg-[#080d17] text-white">
      <header className="border-b border-slate-800 bg-[#0b1120]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-500/10 p-2"><Activity size={26} className="text-emerald-400"/></div>
            <div><p className="text-xl font-bold">Pulse<span className="text-emerald-400">API</span></p><p className="text-xs text-slate-400">Public status report</p></div>
          </div>
          <span className="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-300">Read-only · published snapshot</span>
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-6 px-6 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Service reliability</h1>
            <p className="mt-2 text-sm text-slate-400">Measured health checks from the independent PulseAPI probe.</p>
          </div>
          <div className="flex gap-1 rounded-lg border border-slate-800 bg-[#111927] p-1">
            {ranges.map(value => <button key={value} type="button"
              aria-pressed={range===value} onClick={()=>setRange(value)}
              className={`rounded-md px-4 py-2 text-sm ${range===value?"bg-emerald-500/15 text-emerald-400":"text-slate-400 hover:text-white"}`}>{value}</button>)}
          </div>
        </div>
        <section className="rounded-xl border border-slate-800 bg-[#111927] p-4 text-sm text-slate-300">
          {snapshot ? <>Captured: <span className="font-medium text-white">{new Date(snapshot.capturedAt).toLocaleString()}</span>. This is historical data, not current service status. Local controlled outage tests may be included.</>
            : error ? "No published measurements are available yet." : "Loading published measurements…"}
        </section>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {tiles.map(({label,value,color,icon:Icon}) => <section key={label} className="min-w-0 rounded-xl border border-slate-800 bg-[#111927] p-5">
            <div className="flex items-center justify-between gap-2 text-xs text-slate-400 sm:text-sm">{label}<Icon size={18} className={color}/></div>
            <p className={`mt-4 text-2xl font-bold sm:text-3xl ${color}`}>{value}</p>
          </section>)}
        </div>
        {report && summary && <>
          <div className="grid gap-4 lg:grid-cols-2">
            {[{key:"uptime",label:"Availability trend",unit:"%",color:"#34d399"},{key:"averageLatency",label:"Response time trend",unit:" ms",color:"#38bdf8"}].map(item => (
              <section key={item.key} className="min-w-0 rounded-xl border border-slate-800 bg-[#111927] p-5">
                <h2 className="font-semibold">{item.label}</h2>
                <div className="mt-5 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={report.points}>
                      <CartesianGrid stroke="#243044" strokeDasharray="3 3" vertical={false}/>
                      <XAxis dataKey="time" tickFormatter={timeLabel} stroke="#64748b" fontSize={11} minTickGap={25}/>
                      <YAxis domain={item.key==="uptime"?[0,100]:[0,"auto"]} unit={item.unit} stroke="#64748b" fontSize={11} width={55}/>
                      <Tooltip contentStyle={tooltipStyle} labelFormatter={value=>new Date(String(value)).toLocaleString()}/>
                      <Area type="linear" dataKey={item.key} name={item.label} stroke={item.color} fill={item.color} fillOpacity={0.12} connectNulls={false} dot={{r:2}} isAnimationActive={false}/>
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </section>
            ))}
          </div>
          <section className="rounded-xl border border-slate-800 bg-[#111927] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><h2 className="font-semibold">Incident & reliability summary</h2>
                <p className="mt-1 text-xs text-slate-400">Observed 99.9% objective · {observed===null?"no observations":observed>=99.9?"met in recorded checks":"below objective in recorded checks"}</p></div>
              <button onClick={download} type="button" className="rounded-lg border border-slate-700 px-4 py-2 text-sm hover:bg-slate-800">Export CSV</button>
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[["Successful",format(summary.successful)],["Failed",format(summary.failed)],["Incidents started",format(summary.incidentsStarted)],["Mean recovery",format(summary.mttrSeconds," s")]].map(([label,value])=><div key={label}><dt className="text-xs text-slate-400">{label}</dt><dd className="mt-1 text-xl font-semibold">{value}</dd></div>)}
            </dl>
          </section>
        </>}
        <footer className="border-t border-slate-800 pt-5 text-xs leading-relaxed text-slate-500">
          Educational portfolio project · availability is calculated from observed checks, not continuous uptime. Missing measurements remain unknown. The public report is exported from PostgreSQL-backed API analytics; it contains no private endpoint URLs or credentials.
        </footer>
      </main>
    </div>
  );
}
