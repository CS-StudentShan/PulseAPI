
import {
  Activity,
  LayoutDashboard,
  Globe,
  ChartNoAxesCombined,
  AlertTriangle,
  Bell,
  Settings,
  Code,
} from "lucide-react";

const navigation = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Monitors", icon: Globe },
  { name: "Analytics", icon: ChartNoAxesCombined },
  { name: "Incidents", icon: AlertTriangle },
  { name: "Notifications", icon: Bell },
  { name: "Settings", icon: Settings },
];

export default function Sidebar() {
  return (
    <aside className="hidden md:flex w-64 shrink-0 flex-col border-r border-slate-800 bg-[#0b1120] min-h-screen p-5">

      {/* PulseAPI Branding */}
      <div className="flex items-center gap-3 mb-12">
        <div className="rounded-xl bg-emerald-500/10 p-2">
          <Activity className="text-emerald-400" size={26} />
        </div>

        <div>
          <h1 className="text-xl font-bold">
            Pulse<span className="text-emerald-400">API</span>
          </h1>

          <p className="text-xs text-slate-500">
            Developer Platform
          </p>
        </div>
      </div>

      {/* Workspace Navigation */}
      <p className="text-xs font-semibold tracking-widest text-slate-500 mb-4">
        WORKSPACE
      </p>

      <nav className="space-y-2">
        {navigation.map(({ name, icon: Icon }) => (
          <div
            key={name}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm transition-colors ${
              name === "Overview"
                ? "bg-emerald-500/10 text-emerald-400"
                : "text-slate-400 hover:bg-slate-800/50 hover:text-white"
            }`}
          >
            <Icon size={19} />
            <span>{name}</span>
          </div>
        ))}
      </nav>

      {/* Sidebar Footer */}
      <div className="mt-auto border-t border-slate-800 pt-5">
        <div className="flex items-center gap-3 text-slate-400">
          <Code size={19} />

          <div>
            <p className="text-sm font-medium">
              PulseAPI
            </p>
            <p className="text-xs text-slate-500">
              Version 0.1.0
            </p>
          </div>
        </div>
      </div>

    </aside>
  );
}
