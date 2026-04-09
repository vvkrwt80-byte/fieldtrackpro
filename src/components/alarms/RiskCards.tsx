"use client";

import { Summary } from "@/lib/alarms";

type Props = { summary: Summary; processedAt?: string };

export default function RiskCards({ summary, processedAt }: Props) {
  const { totals } = summary;

  const cards = [
    {
      label: "Total Alerts",
      value: totals.alerts,
      tone: "bg-gradient-to-br from-[#0a1a3f] to-[#142b59] text-white",
      icon: "stacked_line_chart",
      chip: processedAt ? `Updated ${new Date(processedAt).toLocaleTimeString()}` : "Live",
    },
    { label: "High Risk Alerts", value: totals.high, tone: "bg-[#fef2f2] text-[#b91c1c]", icon: "warning" },
    { label: "Medium Risk", value: totals.medium, tone: "bg-[#fff7ed] text-[#c2410c]", icon: "priority" },
    { label: "Low Risk", value: totals.low, tone: "bg-[#ecfdf3] text-[#166534]", icon: "verified" },
    { label: "Night Alerts", value: totals.night, tone: "bg-[#f3f4f6] text-[#111827]", icon: "dark_mode" },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
      {cards.map((card, idx) => (
        <div
          key={card.label}
          className={`rounded-2xl border border-[#e5e7eb] p-4 shadow-sm ${card.tone} ${idx === 0 ? "col-span-2 xl:col-span-2" : ""}`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-lg">{card.icon}</span>
              <p className="text-xs font-black uppercase tracking-[0.2em] opacity-70">{card.label}</p>
            </div>
            {idx === 0 && card.chip && (
              <span className="rounded-full bg-white/20 px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em]">
                {card.chip}
              </span>
            )}
          </div>
          <p className="font-headline mt-3 text-3xl font-extrabold leading-tight">{card.value}</p>
          {idx === 0 && (
            <p className="text-sm opacity-80">High {totals.high} · Medium {totals.medium} · Low {totals.low}</p>
          )}
        </div>
      ))}
    </div>
  );
}
