
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Plus, Pencil, Trash2, Globe, X } from "lucide-react";

import {
  getMonitors,
  createMonitor,
  updateMonitor,
  deleteMonitor,
} from "../services/api";

import type { Monitor } from "../types/monitor";

const statusStyles = {
  operational: "text-emerald-400 bg-emerald-500/10",
  degraded: "text-amber-400 bg-amber-500/10",
  down: "text-red-400 bg-red-500/10",
  pending: "text-slate-300 bg-slate-700",
};

export default function Monitors() {
  const [monitors, setMonitors] = useState<Monitor[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [editingId, setEditingId] =
    useState<number | null>(null);

  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [interval, setIntervalValue] = useState(60);

  useEffect(() => {
    let active = true;

    getMonitors()
      .then((data) => {
        if (active) setMonitors(data);
      })
      .catch(() => {
        if (active) setError("Failed to load monitors.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function refreshMonitors() {
    setMonitors(await getMonitors());
  }

  function openCreateForm() {
    setEditingId(null);
    setName("");
    setUrl("");
    setIntervalValue(60);
    setError("");
    setShowForm(true);
  }

  function openEditForm(monitor: Monitor) {
    setEditingId(monitor.id);
    setName(monitor.name);
    setUrl(monitor.url);
    setIntervalValue(monitor.interval ?? 60);
    setError("");
    setShowForm(true);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");

    try {
      if (editingId !== null) {
        await updateMonitor(editingId, {
          name,
          interval,
        });
      } else {
        await createMonitor({
          name,
          url,
          interval,
        });
      }

      setShowForm(false);
      await refreshMonitors();

    } catch {
      setError(
        "Unable to save or refresh monitors. Please check the current records."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(monitor: Monitor) {
    const confirmed = window.confirm(
      `Delete ${monitor.name}? Its monitoring history will also be removed.`
    );

    if (!confirmed) return;

    setBusy(true);
    setError("");

    try {
      await deleteMonitor(monitor.id);
      await refreshMonitors();
    } catch {
      setError(
        "Unable to delete or refresh monitors. Please check the current records."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex-1 min-w-0 p-5 lg:p-8">

      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">

        <div>
          <h1 className="text-3xl font-bold">
            Monitors
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Manage your API endpoints and monitoring settings.
          </p>
        </div>

        <button
          onClick={openCreateForm}
          disabled={busy}
          className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-3 font-medium hover:bg-emerald-500 disabled:opacity-50"
        >
          <Plus size={19} />
          Add Monitor
        </button>

      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-6 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-red-400">
          {error}
        </div>
      )}

      {/* Create and Edit Form */}
      {showForm && (
        <section className="mb-8 rounded-xl border border-slate-800 bg-[#101827] p-6">

          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold">
              {editingId === null
                ? "Create Monitor"
                : "Edit Monitor"}
            </h2>

            <button
              onClick={() => setShowForm(false)}
              disabled={busy}
              aria-label="Close form"
              className="text-slate-400 hover:text-white"
            >
              <X size={22} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">

            <div>
              <label
                htmlFor="monitor-name"
                className="block mb-2 text-sm text-slate-400"
              >
                Monitor name
              </label>

              <input
                id="monitor-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="My Application API"
                required
                maxLength={100}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label
                htmlFor="monitor-url"
                className="block mb-2 text-sm text-slate-400"
              >
                Endpoint URL
              </label>

              <input
                id="monitor-url"
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com/health"
                required
                disabled={editingId !== null}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 outline-none focus:border-emerald-500 disabled:opacity-50"
              />
            </div>

            <div>
              <label
                htmlFor="monitor-interval"
                className="block mb-2 text-sm text-slate-400"
              >
                Check interval (seconds)
              </label>

              <input
                id="monitor-interval"
                type="number"
                value={interval}
                onChange={(e) =>
                  setIntervalValue(Number(e.target.value))
                }
                min={60}
                max={3600}
                required
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-emerald-600 px-5 py-3 font-medium hover:bg-emerald-500 disabled:opacity-50"
            >
              {busy
                ? "Saving..."
                : editingId === null
                ? "Create Monitor"
                : "Save Changes"}
            </button>

          </form>
        </section>
      )}

      {/* Monitor List */}
      <section className="rounded-xl border border-slate-800 bg-[#101827]">

        <div className="border-b border-slate-800 p-6">
          <h2 className="font-semibold text-lg">
            Your Monitors ({monitors.length})
          </h2>
        </div>

        {loading ? (
          <p className="p-10 text-center text-slate-400">
            Loading monitors...
          </p>
        ) : monitors.length === 0 ? (
          <p className="p-10 text-center text-slate-400">
            No monitors available.
          </p>
        ) : (
          monitors.map((monitor) => (
            <div
              key={monitor.id}
              className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 p-5 last:border-b-0"
            >

              <div className="flex min-w-0 items-center gap-4">

                <div className="rounded-lg bg-slate-800 p-3">
                  <Globe className="text-emerald-400" size={22} />
                </div>

                <div className="min-w-0">
                  <p className="font-medium">
                    {monitor.name}
                  </p>

                  <p className="text-xs text-slate-400 break-all">
                    {monitor.url}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    Interval: {monitor.interval ?? 60}s
                    {monitor.isActive === false
                      ? " · Inactive"
                      : ""}
                  </p>
                </div>

              </div>

              <div className="flex items-center gap-4">

                <span
                  className={`rounded-full px-3 py-1 text-xs capitalize ${statusStyles[monitor.status]}`}
                >
                  {monitor.status}
                </span>

                <button
                  onClick={() => openEditForm(monitor)}
                  disabled={busy}
                  aria-label={`Edit ${monitor.name}`}
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                  <Pencil size={18} />
                </button>

                <button
                  onClick={() => handleDelete(monitor)}
                  disabled={busy}
                  aria-label={`Delete ${monitor.name}`}
                  className="rounded-lg p-2 text-red-400 hover:bg-red-500/10"
                >
                  <Trash2 size={18} />
                </button>

              </div>
            </div>
          ))
        )}

      </section>
    </main>
  );
}
