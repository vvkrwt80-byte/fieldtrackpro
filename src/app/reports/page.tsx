"use client";
"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from "react";

type Report = {
  id: string;
  guard: { name: string; mobile_number: string };
  location: { location_name: string; kpoint: number | null };
  comment: string | null;
  actual_lat: number;
  actual_lng: number;
  distance_from_target: number;
  submitted_at: string;
  images: { id: string; image_url: string }[];
};

export default function ReportsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/reports")
      .then((r) => r.json())
      .then((d) => { setReports(d); setLoading(false); });
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-3 text-[#45474d]">
          <span className="material-symbols-outlined animate-spin">progress_activity</span>
          Loading reports...
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="panel flex flex-col gap-6 rounded-2xl bg-gradient-to-r from-[#eef2f6] via-white to-[#eef2f6] p-6 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#45474d]">Patrol Records</p>
          <h1 className="font-headline text-3xl font-extrabold text-[#051125] tracking-tight">
            Patrol Reports &amp; Exports
          </h1>
          <p className="text-sm text-[#45474d] mt-1">
            {reports.length} patrol report{reports.length === 1 ? "" : "s"} - download as Excel or KMZ
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <a
            href="/api/export?format=excel"
            className="flex items-center gap-2 rounded-xl bg-[#166534] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#166534]/25 transition-transform hover:-translate-y-0.5 hover:bg-[#115027]"
          >
            <span className="material-symbols-outlined text-base">download</span>
            Export Excel
          </a>
          <a
            href="/api/export?format=kmz"
            className="flex items-center gap-2 rounded-xl bg-[#051125] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#051125]/25 transition-transform hover:-translate-y-0.5 hover:bg-[#020914]"
          >
            <span className="material-symbols-outlined text-base">map</span>
            Export KMZ
          </a>
        </div>
      </div>

      {reports.length === 0 && (
        <div className="panel relative overflow-hidden rounded-2xl p-14 text-center">
          <div className="absolute inset-0 bg-gradient-to-br from-white via-[#f3f4f5] to-white" />
          <div className="relative space-y-4">
            <span className="material-symbols-outlined text-6xl text-[#c5c6cd]">summarize</span>
            <p className="font-headline text-xl font-extrabold text-[#051125]">No reports submitted yet</p>
            <p className="mx-auto max-w-xl text-sm text-[#45474d]">
              Guard patrol reports will appear here once guards submit through the mobile app.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {reports.map((r) => (
          <div key={r.id} className="stat-card overflow-hidden">
            {/* Image */}
            {r.images.length > 0 ? (
              <div className="w-full h-44 relative bg-[#f3f4f5]">
                <img
                  src={r.images[0].image_url}
                  alt="Patrol photo"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute top-3 left-3">
                  <span className="px-2.5 py-1 text-[10px] font-black uppercase tracking-widest bg-[#051125]/80 text-white rounded backdrop-blur-sm">
                    {r.images.length} photo{r.images.length > 1 ? "s" : ""}
                  </span>
                </div>
              </div>
            ) : (
              <div className="w-full h-44 bg-[#f3f4f5] flex flex-col items-center justify-center gap-2">
                <span className="material-symbols-outlined text-3xl text-[#c5c6cd]">panorama</span>
                <p className="text-[11px] text-[#45474d] font-bold uppercase tracking-widest">No Photos</p>
              </div>
            )}

            <div className="p-5">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-headline font-extrabold text-[#051125] text-base">
                    {r.location.kpoint !== null ? `KP ${r.location.kpoint}` : r.location.location_name}
                  </h3>
                  <p className="text-[11px] text-[#45474d] mt-0.5">
                    {new Date(r.submitted_at).toLocaleString()}
                  </p>
                </div>
                <span className="badge-approved px-2 py-0.5 text-[9px] font-black uppercase tracking-widest rounded">
                  Verified
                </span>
              </div>

              <div className="space-y-1.5 text-sm">
                <div className="flex items-center gap-2 text-[#45474d]">
                  <span className="material-symbols-outlined text-[#1b263b]" style={{ fontSize: "16px" }}>person</span>
                  <span className="font-semibold text-[#051125]">{r.guard.name}</span>
                  <span className="text-[#45474d]">|</span>
                  <span>{r.guard.mobile_number}</span>
                </div>
                <div className="flex items-center gap-2 text-[#45474d]">
                  <span className="material-symbols-outlined text-[#1b263b]" style={{ fontSize: "16px" }}>straighten</span>
                  <span>{r.distance_from_target.toFixed(1)} m from target</span>
                </div>
              </div>

              {r.comment && (
                <div className="mt-4 px-3 py-2.5 bg-[#f3f4f5] rounded-lg">
                  <p className="text-[12px] italic text-[#45474d]">&quot;{r.comment}&quot;</p>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
