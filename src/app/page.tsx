import Link from "next/link";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const [totalGuards, totalLocations, completedAssignments, pendingAssignments, guards] =
    await Promise.all([
      prisma.user.count({ where: { role: "guard" } }),
      prisma.location.count(),
      prisma.assignment.count({ where: { status: "completed" } }),
      prisma.assignment.count({ where: { status: "pending" } }),
      prisma.user.findMany({
        where: { role: "guard" },
        orderBy: { created_at: "desc" },
        take: 4,
        select: {
          id: true,
          name: true,
          status: true,
          kp_start: true,
          kp_end: true,
        },
      }),
    ]);

  const stats = [
    {
      label: "Active DGR",
      value: totalGuards,
      detail: "Registered field personnel",
      icon: "shield_person",
      tone: "bg-[#c2dcff] text-[#48617e]",
    },
    {
      label: "Imported KPoints",
      value: totalLocations,
      detail: "Mapped checkpoints in system",
      icon: "pin_drop",
      tone: "bg-[#f3f4f5] text-[#051125]",
    },
    {
      label: "Completed Patrols",
      value: completedAssignments,
      detail: "Verified checkpoint visits",
      icon: "verified",
      tone: "bg-[#dcfce7] text-[#166534]",
    },
    {
      label: "Pending Patrols",
      value: pendingAssignments,
      detail: "Awaiting field completion",
      icon: "schedule",
      tone: "bg-[#ffddb4] text-[#633f00]",
    },
  ];

  const readiness = totalGuards === 0 ? 0 : Math.round((completedAssignments / Math.max(totalGuards, 1)) * 100);

  return (
    <div className="space-y-10">
      <section className="grid gap-6 lg:grid-cols-3">
        <div className="relative overflow-hidden rounded-2xl border border-[#e8ebef] bg-white p-8 shadow-md lg:col-span-2">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_20%,rgba(21,130,74,0.08),transparent_30%),radial-gradient(circle_at_80%_40%,rgba(21,130,74,0.05),transparent_32%)]" />

          <div className="relative z-10">
            <div className="mb-6 flex items-start justify-between gap-6">
              <div>
                <p className="text-sm text-[#4b5563]">Plan, track, and monitor operations.</p>
                <h1 className="font-headline max-w-2xl text-4xl font-extrabold tracking-tight text-[#0f172a]">
                  Dashboard
                </h1>
              </div>
              <div className="hidden items-center gap-2 rounded-full border border-[#e8ebef] bg-white px-4 py-2 shadow-sm lg:flex">
                <span className="material-symbols-outlined text-sm text-[#6b7280]">search</span>
                <input
                  type="text"
                  placeholder="Search guard or KPoint"
                  className="w-52 bg-transparent text-xs text-[#0f172a] outline-none placeholder:text-[#9ca3af]"
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {stats.map((stat, idx) => (
                <div
                  key={stat.label}
                  className={`rounded-xl border border-[#e8ebef] p-5 shadow-sm ${
                    idx === 0 ? "bg-gradient-to-br from-[#0f5132] to-[#147a45] text-white" : "bg-white text-[#0f172a]"
                  }`}
                >
                  <div className="mb-4 flex items-center justify-between">
                    <span className={`rounded-xl px-3 py-2 ${idx === 0 ? "bg-white/20" : "bg-[#f0f2f5]"}`}>
                      <span className={`material-symbols-filled text-xl ${idx === 0 ? "text-white" : "text-[#0f5132]"}`}>
                        {stat.icon}
                      </span>
                    </span>
                    <span className={`text-[10px] font-bold uppercase tracking-[0.24em] ${idx === 0 ? "text-white/80" : "text-[#6b7280]"}`}>
                      Live
                    </span>
                  </div>
                  <p className={`font-headline text-4xl font-extrabold ${idx === 0 ? "text-white" : "text-[#0f172a]"}`}>{stat.value}</p>
                  <p className={`mt-2 text-sm font-semibold ${idx === 0 ? "text-white/90" : "text-[#111827]"}`}>{stat.label}</p>
                  <p className={`mt-1 text-xs ${idx === 0 ? "text-white/80" : "text-[#6b7280]"}`}>{stat.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="panel flex flex-col justify-between rounded-2xl border border-[#e8ebef] bg-white p-7 shadow-sm">
          <div>
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="font-headline mt-2 text-2xl font-extrabold text-[#0f5132]">
                  Deployment Snapshot
                </h2>
              </div>
              <div className="rounded-full bg-[#e5f4ec] px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-[#0f5132]">
                Live
              </div>
            </div>

            <div className="rounded-2xl bg-[#f4f8f5] p-5">
              <div className="mb-3 flex items-end justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#45474d]">
                    Patrol Readiness
                  </p>
                  <p className="font-headline mt-2 text-4xl font-extrabold text-[#051125]">
                    {readiness}%
                  </p>
                </div>
                <span className="rounded-full bg-white px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-[#051125] shadow-sm">
                  Updated
                </span>
              </div>
              <div className="h-2 rounded-full bg-white">
                <div
                  className="h-full rounded-full bg-[#48617e]"
                  style={{ width: `${Math.min(readiness, 100)}%` }}
                />
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            <Link
              href="/guards"
              className="flex items-center justify-between rounded-2xl bg-white px-5 py-4 text-[#0f5132] shadow-sm shadow-black/10 transition-transform hover:-translate-y-0.5"
            >
              <div>
                <p className="font-headline text-sm font-extrabold uppercase tracking-[0.18em]">
                  Team Management
                </p>
                <p className="mt-1 text-xs text-slate-600">Review approvals and KP ranges</p>
              </div>
              <span className="material-symbols-outlined text-[#0a1a3f]">arrow_forward</span>
            </Link>

            <Link
              href="/locations"
              className="flex items-center justify-between rounded-2xl bg-[#f4f8f5] px-5 py-4 text-[#051125] transition-colors hover:bg-[#e9f1ec]"
            >
              <div>
                <p className="font-headline text-sm font-extrabold uppercase tracking-[0.18em]">
                  Import Operations
                </p>
                <p className="mt-1 text-xs text-[#45474d]">Upload checkpoint spreadsheets</p>
              </div>
              <span className="material-symbols-outlined">upload_file</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-6">
        <aside className="panel rounded-[1.5rem] border border-[#e8ebef] bg-white p-7 shadow-sm lg:col-span-3">
          <div className="mb-6 flex items-end justify-between">
            <div>
              <h2 className="font-headline text-2xl font-extrabold text-[#0f5132]">
                Active Guards
              </h2>
              <p className="mt-1 text-sm text-[#45474d]">Recent team records from the system</p>
            </div>
            <Link
              href="/guards"
              className="text-[11px] font-black uppercase tracking-[0.22em] text-[#0f5132]"
            >
              Open Team
            </Link>
          </div>

          <div className="mb-6 grid grid-cols-2 gap-4">
            <div className="rounded-2xl bg-[#f3f4f5] p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#45474d]">
                Approved
              </p>
              <p className="font-headline mt-2 text-2xl font-extrabold text-[#051125]">
                {guards.filter((guard) => guard.status === "approved").length}
              </p>
            </div>
            <div className="rounded-2xl bg-[#f3f4f5] p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#45474d]">
                Pending
              </p>
              <p className="font-headline mt-2 text-2xl font-extrabold text-[#051125]">
                {guards.filter((guard) => guard.status === "pending").length}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {guards.length === 0 ? (
              <div className="rounded-2xl bg-[#f3f4f5] p-6 text-center text-sm text-[#45474d]">
                No guards registered yet.
              </div>
            ) : (
              guards.map((guard, index) => {
                const initials = guard.name
                  .split(" ")
                  .map((part) => part[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase();

                const kpStart = guard.kp_start ?? 0;
                const kpEnd = guard.kp_end ?? 0;
                const statusTone =
                  guard.status === "approved"
                    ? "bg-[#dcfce7] text-[#166534]"
                    : guard.status === "pending"
                      ? "bg-[#ffddb4] text-[#633f00]"
                      : "bg-[#ffdad6] text-[#93000a]";

                return (
                  <div
                    key={guard.id}
                    className="rounded-2xl border border-[#c5c6cd]/20 bg-white p-4 shadow-sm"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1b263b] text-sm font-extrabold text-white">
                        {initials}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-headline truncate text-sm font-extrabold text-[#051125]">
                              {guard.name}
                            </p>
                            <p className="mt-1 text-xs text-[#48617e]">
                              KP {kpStart} to {kpEnd}
                            </p>
                          </div>
                          <span
                            className={`rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] ${statusTone}`}
                          >
                            {guard.status}
                          </span>
                        </div>
                        <div className="mt-4 h-1.5 rounded-full bg-[#e7e8e9]">
                          <div
                            className="h-full rounded-full bg-[#48617e]"
                            style={{ width: `${Math.min(35 + index * 18, 100)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>
      </section>
    </div>
  );
}
