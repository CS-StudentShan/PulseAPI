
import {
  Activity,
  LayoutDashboard,
  Globe,
  AlertTriangle,
  Code,
} from "lucide-react";

import { NavLink } from "react-router-dom";

const navigation = [
  {
    name: "Overview",
    icon: LayoutDashboard,
    path: "/",
  },
  {
    name: "Monitors",
    icon: Globe,
    path: "/monitors",
  },
  {
    name: "Incidents",
    icon: AlertTriangle,
    path: "/incidents",
  },
  {
    name: "Analytics",
    icon: Activity,
    path: "/analytics",
  },
];

export default function Sidebar() {
  return (
    <aside className="flex w-full md:w-64 shrink-0 flex-col border-b md:border-b-0 md:border-r border-slate-800 bg-[#0b1120] md:min-h-screen p-5">

      <div className="flex items-center gap-3 mb-6 md:mb-12">
        <div className="rounded-xl bg-emerald-500/10 p-2">
          <Activity
            className="text-emerald-400"
            size={26}
          />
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

      <nav className="flex flex-wrap md:flex-col gap-2">
        {navigation.map(({ name, icon: Icon, path }) => (
          <NavLink
            key={name}
            to={path}
            end={path === "/"}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-lg text-sm transition-colors ${
                isActive
                  ? "bg-emerald-500/10 text-emerald-400"
                  : "text-slate-400 hover:bg-slate-800 hover:text-white"
              }`
            }
          >
            <Icon size={19} />
            {name}
          </NavLink>
        ))}
      </nav>

      <div className="hidden md:block mt-auto border-t border-slate-800 pt-5">
        <div className="flex items-center gap-3 text-slate-400">
          <Code size={19} />

          <span className="text-sm">
            PulseAPI v0.1.0
          </span>
        </div>
      </div>

    </aside>
  );
}
