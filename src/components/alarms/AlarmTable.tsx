"use client";

import { AlarmRow } from "@/lib/alarms";

export default function AlarmTable({ rows }: { rows: AlarmRow[] }) {
  const headers = ["KPoint", "Risk", "Duration", "Type", "Location", "Zone", "Score", "Start"];

  return (
    <div className="panel rounded-2xl border border-[#e5e7eb] bg-white p-0 shadow-sm overflow-hidden">
      <div className="flex items-center justify-between border-b border-[#e5e7eb] px-6 py-4">
        <div>
          <p className="font-headline text-lg font-extrabold text-[#0f172a]">Processed Alarms</p>
          <p className="text-xs text-[#6b7280]">Risk classification and location detail</p>
        </div>
        <span className="rounded-full bg-[#f3f4f6] px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-[#111827]">
          {rows.length} rows
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="bg-[#f8fafc] text-left text-xs uppercase tracking-[0.18em] text-[#6b7280]">
            <tr>
              {headers.map((h) => (
                <th key={h} className="px-4 py-3 font-black">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <tr key={`${row.KPoint}-${idx}`} className="border-t border-[#f1f5f9] hover:bg-[#f9fafb]">
                <td className="px-4 py-3 font-headline font-extrabold text-[#0f172a]">
                  {row.KPoint ?? "—"}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-black uppercase tracking-[0.18em] ${
                      row.Remarks === "High Risk"
                        ? "bg-[#fef2f2] text-[#b91c1c]"
                        : row.Remarks === "Medium Risk"
                          ? "bg-[#fff7ed] text-[#c2410c]"
                          : "bg-[#ecfdf3] text-[#166534]"
                    }`}
                  >
                    {row.Remarks}
                  </span>
                </td>
                <td className="px-4 py-3 text-[#111827]">{row["Duration(HH:MM:SS)"]}</td>
                <td className="px-4 py-3 text-[#111827]">{row.digging_label}</td>
                <td className="px-4 py-3 text-[#0a1a3f] font-semibold">
                  {row.Latitude.toFixed(5)}, {row.Longitude.toFixed(5)}
                </td>
                <td className="px-4 py-3 text-[#111827]">{row["Zone Name"]}</td>
                <td className="px-4 py-3 text-[#111827]">{row["Total Score"]}</td>
                <td className="px-4 py-3 text-[#6b7280]">{row["Start Date/Time"]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
