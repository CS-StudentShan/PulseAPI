
import type { Monitor } from "../../types/monitor";

interface MonitorTableProps {
  monitors: Monitor[];
}

const statusStyles = {
  operational: "bg-emerald-500/10 text-emerald-400",
  degraded: "bg-amber-500/10 text-amber-400",
  down: "bg-red-500/10 text-red-400",
  pending: "bg-slate-700 text-slate-300",
};

export default function MonitorTable({
  monitors,
}: MonitorTableProps) {
  return (
    <section className="rounded-xl border border-slate-800 bg-[#101827] overflow-hidden">

      <div className="flex items-center justify-between p-6">
        <div>
          <h2 className="text-lg font-semibold">
            Endpoint Status
          </h2>

          <p className="text-sm text-slate-400 mt-1">
            Overview of your monitored services
          </p>
        </div>

        <span className="rounded-lg border border-slate-700 px-3 py-1 text-xs text-slate-400">
          {monitors.length} endpoints
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">

          <thead className="bg-slate-900 text-slate-400">
            <tr>
              <th className="px-6 py-4">Endpoint</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4">Response</th>
              <th className="px-6 py-4">Uptime</th>
              <th className="px-6 py-4">Last Checked</th>
            </tr>
          </thead>

          <tbody>
            {monitors.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-6 py-12 text-center text-slate-400"
                >
                  No monitors available.
                </td>
              </tr>
            ) : (
              monitors.map((monitor) => (
                <tr
                  key={monitor.id}
                  className="border-t border-slate-800 hover:bg-slate-800/30"
                >

                  <td className="px-6 py-4">
                    <p className="font-medium text-white">
                      {monitor.name}
                    </p>

                    <p className="text-xs text-slate-500 mt-1">
                      {monitor.url}
                    </p>

                    {monitor.isActive === false && (
                      <p className="text-xs text-amber-400 mt-1">
                        Inactive
                      </p>
                    )}
                  </td>

                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs capitalize ${statusStyles[monitor.status]}`}
                    >
                      <span className="h-2 w-2 rounded-full bg-current" />
                      {monitor.freshness === "stale" ? "Stale" : monitor.status}
                    </span>
                  </td>

                  <td className="px-6 py-4">
                    {monitor.responseTime === null
                      ? monitor.status === "pending"
                        ? "Not checked"
                        : "Unavailable"
                      : `${monitor.responseTime} ms`}
                  </td>

                  <td className="px-6 py-4">
                    <span className={
                      monitor.uptime === null
                        ? "text-slate-400"
                        : monitor.uptime >= 99
                        ? "text-emerald-400"
                        : monitor.uptime >= 95
                        ? "text-amber-400"
                        : "text-red-400"
                    }>
                      {monitor.uptime === null
                        ? "N/A"
                        : `${monitor.uptime.toFixed(2)}%`}
                    </span>
                  </td>

                  <td className="px-6 py-4 text-slate-400">
                    {monitor.lastChecked}
                  </td>

                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="border-t border-slate-800 px-6 py-4 text-xs text-slate-500">
        Showing {monitors.length} monitored endpoints
      </div>

    </section>
  );
}
