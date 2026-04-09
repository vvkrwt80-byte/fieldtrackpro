"use client";

import { useEffect, useMemo, useState } from "react";

type Guard = {
  id: string;
  name: string;
  mobile_number: string;
  status: string;
  created_at: string;
  kp_start: number | null;
  kp_end: number | null;
};

const avatarColors = ["#051125", "#48617e", "#1b263b", "#8c6f3f", "#5f6b7c"];

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function GuardsPage() {
  const [guards, setGuards] = useState<Guard[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [search, setSearch] = useState("");
  const [newGuard, setNewGuard] = useState({
    name: "",
    mobile_number: "",
    kp_start: "",
    kp_end: "",
  });

  const fetchGuards = async () => {
    setLoading(true);
    const response = await fetch("/api/guards");
    const data = await response.json();
    setGuards(Array.isArray(data) ? data : []);
    setLoading(false);
  };

  useEffect(() => {
    let isMounted = true;

    const loadGuards = async () => {
      const response = await fetch("/api/guards");
      const data = await response.json();
      if (!isMounted) return;
      setGuards(Array.isArray(data) ? data : []);
      setLoading(false);
    };

    loadGuards();

    return () => {
      isMounted = false;
    };
  }, []);

  const filteredGuards = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return guards;

    return guards.filter((guard) => {
      const kpLabel = `${guard.kp_start ?? ""} ${guard.kp_end ?? ""}`;
      return (
        guard.name.toLowerCase().includes(term) ||
        guard.mobile_number.toLowerCase().includes(term) ||
        kpLabel.includes(term)
      );
    });
  }, [guards, search]);

  const counts = useMemo(
    () => ({
      total: guards.length,
      approved: guards.filter((guard) => guard.status === "approved").length,
      pending: guards.filter((guard) => guard.status === "pending").length,
      rejected: guards.filter((guard) => guard.status === "rejected").length,
    }),
    [guards],
  );

  const updateStatus = async (id: string, status: string) => {
    if (!confirm(`Set guard status to "${status}"?`)) return;

    await fetch("/api/guards", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });

    fetchGuards();
  };

  const updateKPRange = async (id: string, kpStart: number | null, kpEnd: number | null) => {
    await fetch("/api/guards", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, kp_start: kpStart, kp_end: kpEnd }),
    });

    fetchGuards();
  };

  const deleteGuard = async (id: string, name: string) => {
    if (!confirm(`Delete guard "${name}"? Assignments for this guard will be removed.`)) return;
    await fetch(`/api/guards?id=${id}`, { method: "DELETE" });
    fetchGuards();
  };

  const handleAddGuard = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const response = await fetch("/api/guards", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newGuard.name,
        mobile_number: newGuard.mobile_number,
        kp_start: newGuard.kp_start || undefined,
        kp_end: newGuard.kp_end || undefined,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      alert(error.error);
      return;
    }

    setShowAddModal(false);
    setNewGuard({ name: "", mobile_number: "", kp_start: "", kp_end: "" });
    fetchGuards();
  };

  const statusTone = (status: string) => {
    if (status === "approved") return "bg-[#0a1a3f] text-white";
    if (status === "pending") return "bg-[#f36f21] text-white";
    return "bg-[#93000a] text-white";
  };

  return (
    <div className="space-y-8 pt-4">
      <section className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <h1 className="font-headline mt-2 text-4xl font-extrabold tracking-tight text-[#051125]">
            DGR Guard Management
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-[#45474d]">
            Approve new guards, maintain KP ranges, and keep field coverage aligned with the
            imported checkpoint grid.
          </p>
        </div>

        <div className="flex flex-col gap-3 md:flex-row">
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#45474d]">
              search
            </span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name, mobile, or KP"
              className="w-full rounded-2xl border border-[#c5c6cd]/35 bg-white py-3 pl-10 pr-4 text-sm outline-none ring-0 transition-shadow focus:shadow-[0_0_0_4px_rgba(194,220,255,0.45)] md:w-72"
            />
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="font-headline flex items-center justify-center gap-2 rounded-2xl bg-[#051125] px-6 py-3 text-sm font-extrabold text-white shadow-xl shadow-[#051125]/15 transition-transform hover:-translate-y-0.5"
          >
            <span className="material-symbols-outlined text-lg">person_add</span>
            Add New Guard
          </button>
        </div>
      </section>

      <section className="grid gap-8 xl:grid-cols-[1.7fr_0.95fr]">
        <div className="panel overflow-hidden rounded-[1.5rem]">
          <div className="border-b border-[#c5c6cd]/20 bg-[#f3f4f5] px-6 py-4">
            <div className="grid grid-cols-[1.3fr_1fr_1fr_0.8fr_0.9fr] gap-4 text-[11px] font-bold uppercase tracking-[0.24em] text-[#45474d]">
              <span>Guard Identity</span>
              <span>Mobile Number</span>
              <span>KP Range</span>
              <span>Status</span>
              <span className="text-right">Actions</span>
            </div>
          </div>

          {loading ? (
            <div className="flex min-h-[300px] flex-col items-center justify-center gap-3 p-10 text-center text-[#45474d]">
              <span className="material-symbols-outlined text-5xl text-[#c5c6cd]">
                progress_activity
              </span>
              <p className="text-sm font-medium">Loading guard roster...</p>
            </div>
          ) : filteredGuards.length === 0 ? (
            <div className="flex min-h-[300px] flex-col items-center justify-center gap-3 p-10 text-center text-[#45474d]">
              <span className="material-symbols-outlined text-5xl text-[#c5c6cd]">group</span>
              <p className="text-sm font-medium">No guards matched your current filter.</p>
            </div>
          ) : (
            <div className="max-h-[640px] overflow-auto">
              <table className="data-table w-full text-left">
                <tbody>
                  {filteredGuards.map((guard, index) => {
                    const kpStart = guard.kp_start ?? 0;
                    const kpEnd = guard.kp_end ?? 0;
                    const percent = kpEnd > 0 ? Math.min((kpStart / kpEnd) * 100, 100) : 0;

                    return (
                      <tr key={guard.id}>
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-4">
                            <div
                              className="flex h-11 w-11 items-center justify-center rounded-full text-sm font-extrabold text-white"
                              style={{ backgroundColor: avatarColors[index % avatarColors.length] }}
                            >
                              {initials(guard.name)}
                            </div>
                            <div className="min-w-0">
                              <p className="font-headline truncate text-sm font-extrabold text-[#051125]">
                                {guard.name}
                              </p>
                              <p className="mt-1 text-xs text-[#45474d]">
                                Updated {new Date(guard.created_at).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-5 text-sm font-medium text-[#45474d]">
                          {guard.mobile_number}
                        </td>

                        <td className="px-6 py-5">
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              step="0.001"
                              defaultValue={guard.kp_start ?? ""}
                              onBlur={(event) =>
                                updateKPRange(
                                  guard.id,
                                  event.target.value ? parseFloat(event.target.value) : null,
                                  guard.kp_end,
                                )
                              }
                              className="w-18 rounded-lg bg-[#f3f4f5] px-2 py-1 text-xs font-bold text-[#051125] outline-none ring-0 focus:shadow-[0_0_0_3px_rgba(194,220,255,0.5)]"
                              placeholder="0"
                            />
                            <div className="w-24 overflow-hidden rounded-full bg-[#e7e8e9]">
                              <div
                                className="h-1.5 rounded-full bg-[#48617e]"
                                style={{ width: `${percent}%` }}
                              />
                            </div>
                            <input
                              type="number"
                              step="0.001"
                              defaultValue={guard.kp_end ?? ""}
                              onBlur={(event) =>
                                updateKPRange(
                                  guard.id,
                                  guard.kp_start,
                                  event.target.value ? parseFloat(event.target.value) : null,
                                )
                              }
                              className="w-18 rounded-lg bg-[#f3f4f5] px-2 py-1 text-xs font-bold text-[#051125] outline-none ring-0 focus:shadow-[0_0_0_3px_rgba(194,220,255,0.5)]"
                              placeholder="100"
                            />
                          </div>
                        </td>

                        <td className="px-6 py-5">
                          <span
                            className={`rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] ${statusTone(guard.status)}`}
                          >
                            {guard.status}
                          </span>
                        </td>

                        <td className="px-6 py-5">
                          <div className="flex items-center justify-end gap-2">
                            {guard.status !== "approved" && (
                              <button
                                onClick={() => updateStatus(guard.id, "approved")}
                                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0a1a3f] text-white transition-transform hover:scale-105"
                                title="Approve"
                              >
                                <span className="material-symbols-outlined text-base">check</span>
                              </button>
                            )}
                            {guard.status !== "rejected" && (
                              <button
                                onClick={() => updateStatus(guard.id, "rejected")}
                                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f36f21] text-white transition-transform hover:scale-105"
                                title="Reject"
                              >
                                <span className="material-symbols-outlined text-base">close</span>
                              </button>
                            )}
                            <button
                              onClick={() => deleteGuard(guard.id, guard.name)}
                              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#ba1a1a] text-white transition-transform hover:scale-105"
                              title="Delete"
                            >
                              <span className="material-symbols-outlined text-base">delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <aside className="space-y-6">
          <div className="panel-dark relative overflow-hidden rounded-[1.5rem] p-6 text-white">
            <div className="absolute -right-8 -top-10 h-40 w-40 rounded-full bg-white/5 blur-2xl" />
            <div className="relative z-10">
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-slate-400">
                Personnel Status
              </p>
              <div className="mt-5 flex items-end justify-between">
                <div>
                  <p className="font-headline text-5xl font-extrabold">{counts.total}</p>
                  <p className="mt-2 text-sm text-slate-300">Total guards in the command grid</p>
                </div>
                <span className="rounded-full bg-[#c2dcff] px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-[#48617e]">
                  Live
                </span>
              </div>
            </div>
          </div>

          <div className="panel rounded-[1.5rem] p-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#45474d]">
              Status Mix
            </p>
            <div className="mt-6 space-y-5">
              {[
                { label: "Approved", value: counts.approved, color: "#48617e" },
                { label: "Pending", value: counts.pending, color: "#feb956" },
                { label: "Rejected", value: counts.rejected, color: "#ba1a1a" },
              ].map((item) => (
                <div key={item.label}>
                  <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-[0.16em]">
                    <span className="text-[#45474d]">{item.label}</span>
                    <span className="text-[#051125]">{item.value}</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#e7e8e9]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: counts.total ? `${(item.value / counts.total) * 100}%` : "0%",
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="panel rounded-[1.5rem] p-6">
            <div className="mb-3 flex items-center gap-3">
              <span className="material-symbols-outlined text-[#bd8121]">info</span>
              <h2 className="font-headline text-sm font-extrabold uppercase tracking-[0.18em] text-[#051125]">
                KP Assignment Rule
              </h2>
            </div>
            <p className="text-sm leading-6 text-[#45474d]">
              Imported checkpoint ranges are used to auto-route patrol work. Edit KP start and
              end values inline, then approve the guard once the coverage band is correct.
            </p>
          </div>
        </aside>
      </section>

      {showAddModal && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#051125]/35 p-6 backdrop-blur-sm">
          <div className="panel w-full max-w-xl rounded-[1.5rem] p-0">
            <div className="border-b border-[#c5c6cd]/20 px-6 py-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#45474d]">
                    New Entry
                  </p>
                  <h2 className="font-headline mt-2 text-2xl font-extrabold text-[#051125]">
                    Add Guard Profile
                  </h2>
                </div>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f3f4f5] text-[#051125]"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>
            </div>

            <form onSubmit={handleAddGuard} className="space-y-5 px-6 py-6">
              <div>
                <label className="mb-2 block text-[11px] font-bold uppercase tracking-[0.24em] text-[#45474d]">
                  Guard Name
                </label>
                <input
                  value={newGuard.name}
                  onChange={(event) =>
                    setNewGuard((current) => ({ ...current, name: event.target.value }))
                  }
                  required
                  className="w-full rounded-2xl border border-[#c5c6cd]/35 bg-white px-4 py-3 text-sm outline-none focus:shadow-[0_0_0_4px_rgba(194,220,255,0.45)]"
                  placeholder="Enter full name"
                />
              </div>

              <div>
                <label className="mb-2 block text-[11px] font-bold uppercase tracking-[0.24em] text-[#45474d]">
                  Mobile Number
                </label>
                <input
                  value={newGuard.mobile_number}
                  onChange={(event) =>
                    setNewGuard((current) => ({
                      ...current,
                      mobile_number: event.target.value,
                    }))
                  }
                  required
                  className="w-full rounded-2xl border border-[#c5c6cd]/35 bg-white px-4 py-3 text-sm outline-none focus:shadow-[0_0_0_4px_rgba(194,220,255,0.45)]"
                  placeholder="Enter mobile number"
                />
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-[11px] font-bold uppercase tracking-[0.24em] text-[#45474d]">
                    KP Start
                  </label>
                  <input
                    type="number"
                    step="0.001"
                    value={newGuard.kp_start}
                    onChange={(event) =>
                      setNewGuard((current) => ({ ...current, kp_start: event.target.value }))
                    }
                    className="w-full rounded-2xl border border-[#c5c6cd]/35 bg-white px-4 py-3 text-sm outline-none focus:shadow-[0_0_0_4px_rgba(194,220,255,0.45)]"
                    placeholder="Optional"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-[11px] font-bold uppercase tracking-[0.24em] text-[#45474d]">
                    KP End
                  </label>
                  <input
                    type="number"
                    step="0.001"
                    value={newGuard.kp_end}
                    onChange={(event) =>
                      setNewGuard((current) => ({ ...current, kp_end: event.target.value }))
                    }
                    className="w-full rounded-2xl border border-[#c5c6cd]/35 bg-white px-4 py-3 text-sm outline-none focus:shadow-[0_0_0_4px_rgba(194,220,255,0.45)]"
                    placeholder="Optional"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-2xl bg-[#f3f4f5] px-5 py-3 text-sm font-bold text-[#45474d]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="font-headline rounded-2xl bg-[#051125] px-5 py-3 text-sm font-extrabold text-white"
                >
                  Save Guard
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
