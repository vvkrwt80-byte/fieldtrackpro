"use client";

import { Summary } from "@/lib/alarms";

export default function RiskCharts({ summary }: { summary: Summary }) {
  const total = Math.max(summary.totals.alerts, 1);
  const gradient = summary.risk_distribution
    .map((band, idx) => {
      const start = summary.risk_distribution.slice(0, idx).reduce((acc, curr) => acc + curr.value, 0);
      const end = start + band.value;
      const startPct = (start / total) * 100;
      const endPct = (end / total) * 100;
      return `${band.color} ${startPct}% ${endPct}%`;
    })
    .join(", ") || "#e5e7eb 0% 100%";

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="panel rounded-2xl p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-[#45474d]">Risk distribution</p>
          <span className="material-symbols-outlined text-[#0a1a3f]">pie_chart</span>
        </div>
        <div className="mt-4 flex items-center gap-6">
          <div
            className="h-40 w-40 rounded-full border-8 border-white shadow-inner shadow-black/10"
            style={{ backgroundImage: `conic-gradient(${gradient})` }}
          />
          <div className="space-y-3">
            {summary.risk_distribution.map((band) => {
              const pct = Math.round((band.value / total) * 100);
              return (
                <div key={band.label} className="flex items-center gap-3">
                  <span className="h-3 w-3 rounded-full" style={{ backgroundColor: band.color }} />
                  <div>
                    <p className="text-sm font-semibold text-[#111827]">{band.label}</p>
                    <p className="text-xs text-[#45474d]">{band.value} alerts · {pct}%</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="panel rounded-2xl p-5 shadow-sm lg:col-span-2">
        <div className="flex items-center justify-between">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-[#45474d]">Day vs Night alarms</p>
          <span className="material-symbols-outlined text-[#0a1a3f]">bar_chart</span>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-4">
          {summary.day_night.map((entry) => {
            const pct = total === 0 ? 0 : Math.round((entry.value / total) * 100);
            return (
              <div key={entry.label} className="rounded-xl bg-[#f3f4f5] p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6b7280]">{entry.label}</p>
                <p className="font-headline mt-2 text-3xl font-extrabold text-[#0f172a]">{entry.value}</p>
                <div className="mt-3 h-2 rounded-full bg-white">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#0a1a3f] to-[#48617e]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-[#6b7280]">{pct}% of total</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
