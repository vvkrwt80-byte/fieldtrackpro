"use client";

import { useEffect, useState } from "react";
import * as XLSX from "xlsx";

export type AlarmSettings = {
  duration_breaks: { label: string; max_seconds: number; score: number }[];
  digging_scores: Record<string, { label: string; score: number }>;
  time_bands: { label: string; start: string; end: string; score: number }[];
  kpoint_thresholds: { label: string; delta: number | null; score: number }[];
  vulnerable_kpoints: number[];
  risk_thresholds: { high: number; medium: number };
};

type Props = {
  settings: AlarmSettings | null;
  saving: boolean;
  onSave: (settings: AlarmSettings) => Promise<void>;
};

export default function AlarmSettingsPanel({ settings, saving, onSave }: Props) {
  const [local, setLocal] = useState<AlarmSettings | null>(settings);
  const [message, setMessage] = useState<string | null>(null);
  const [uploadHint, setUploadHint] = useState<string | null>(null);

  useEffect(() => setLocal(settings), [settings]);

  if (!local) {
    return (
      <div className="panel rounded-2xl border border-[#e5e7eb] bg-white p-5 shadow-sm">
        <p className="text-sm text-[#6b7280]">Loading settings…</p>
      </div>
    );
  }

  const updateThreshold = (key: "high" | "medium", value: number) => {
    setLocal({ ...local, risk_thresholds: { ...local.risk_thresholds, [key]: value } });
  };

  const updateVulnerable = (value: string) => {
    const list = value
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean)
      .map((v) => Number(v));
    setLocal({ ...local, vulnerable_kpoints: list });
  };

  const handleSave = async () => {
    if (!local) return;
    await onSave(local);
    setMessage("Saved");
    setTimeout(() => setMessage(null), 1500);
  };

  const ingestVulnerableFile = async (file: File) => {
    try {
      const data = await file.arrayBuffer();
      const wb = XLSX.read(data, { type: "array" });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const rows: any[] = XLSX.utils.sheet_to_json(sheet, { defval: "" });
      const numbers: number[] = [];
      rows.forEach((row) => {
        const firstKey = Object.keys(row)[0];
        const val = row[firstKey];
        const num = Number(String(val).replace(/[^0-9.\-]/g, ""));
        if (!Number.isNaN(num)) numbers.push(num);
      });
      if (numbers.length === 0) {
        setUploadHint("No numeric chainages found in file");
        return;
      }
      const uniq = Array.from(new Set(numbers.map((n) => Number(n.toFixed(3))))).sort((a, b) => a - b);
      setLocal({ ...local, vulnerable_kpoints: uniq });
      setUploadHint(`Loaded ${uniq.length} chainages from ${file.name}`);
    } catch (err) {
      setUploadHint("Failed to read file");
    }
  };

  return (
    <div className="panel rounded-2xl border border-[#e5e7eb] bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.2em] text-[#6b7280]">Admin Settings</p>
          <p className="font-headline text-xl font-extrabold text-[#0f172a]">Risk criteria</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 rounded-lg bg-[#0a1a3f] px-4 py-2 text-sm font-bold text-white shadow-lg shadow-[rgba(10,26,63,0.2)] disabled:opacity-60"
        >
          <span className="material-symbols-outlined text-base">{saving ? "progress_activity" : "save"}</span>
          {saving ? "Saving…" : "Save changes"}
        </button>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-[#e5e7eb] bg-[#f9fafb] p-4 lg:col-span-3">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6b7280]">Scoring logic</p>
          <div className="mt-2 grid gap-2 text-sm text-[#111827] md:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="font-bold">Duration</p>
              <ul className="mt-1 space-y-0.5 text-xs text-[#4b5563]">
                <li>&lt; 00:20:00 → 4</li>
                <li>00:20:01–03:00:00 → 5</li>
                <li>03:00:01–06:00:00 → 3</li>
                <li>06:00:01–24:00:00 → 2</li>
              </ul>
            </div>
            <div>
              <p className="font-bold">Digging</p>
              <ul className="mt-1 space-y-0.5 text-xs text-[#4b5563]">
                <li>Manual → 4</li>
                <li>Mechanical → 5</li>
                <li>Other → 1</li>
              </ul>
            </div>
            <div>
              <p className="font-bold">Time</p>
              <ul className="mt-1 space-y-0.5 text-xs text-[#4b5563]">
                <li>05:00–18:00 → 3</li>
                <li>18:00–22:00 → 4</li>
                <li>22:00–05:00 → 5</li>
              </ul>
            </div>
            <div>
              <p className="font-bold">Location</p>
              <ul className="mt-1 space-y-0.5 text-xs text-[#4b5563]">
                <li>KPoint within ±0.100 → 5</li>
                <li>KPoint within ±0.200 → 3</li>
                <li>Else → 1</li>
              </ul>
              <p className="mt-1 text-xs text-[#6b7280]">Remarks: High ≥300 · Medium ≥100 · Low &lt;100</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#e5e7eb] bg-[#f9fafb] p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6b7280]">Risk thresholds</p>
          <div className="mt-3 space-y-3">
            <label className="flex items-center justify-between text-sm text-[#111827]">
              <span>High if score &gt;</span>
              <input
                type="number"
                value={local.risk_thresholds.high}
                onChange={(e) => updateThreshold("high", Number(e.target.value))}
                className="w-24 rounded-lg border border-[#d1d5db] px-3 py-1 text-sm outline-none focus:ring-2 focus:ring-[#0a1a3f]/20"
              />
            </label>
            <label className="flex items-center justify-between text-sm text-[#111827]">
              <span>Medium if score ≥</span>
              <input
                type="number"
                value={local.risk_thresholds.medium}
                onChange={(e) => updateThreshold("medium", Number(e.target.value))}
                className="w-24 rounded-lg border border-[#d1d5db] px-3 py-1 text-sm outline-none focus:ring-2 focus:ring-[#0a1a3f]/20"
              />
            </label>
          </div>
        </div>

        <div className="rounded-xl border border-[#e5e7eb] bg-[#f9fafb] p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6b7280]">Fourth criteria · Vulnerable KPoints</p>
              <p className="mt-1 text-xs text-[#6b7280]">Chainages (km) used for the ±0.100 / ±0.200 location score.</p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-white px-3 py-2 text-xs font-bold text-[#0a1a3f] shadow-sm border border-[#d1d5db] hover:bg-[#f3f4f6]">
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) ingestVulnerableFile(file);
                }}
              />
              <span className="material-symbols-outlined text-base">upload_file</span>
              Import list
            </label>
          </div>
          <textarea
            value={local.vulnerable_kpoints.join(", ")}
            onChange={(e) => updateVulnerable(e.target.value)}
            rows={3}
            className="mt-2 w-full rounded-lg border border-[#d1d5db] bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#0a1a3f]/20"
          />
          <p className="mt-1 text-xs text-[#6b7280]">
            {uploadHint
              ? uploadHint
              : `Currently ${local.vulnerable_kpoints.length} chainages loaded. Examples: ${local.vulnerable_kpoints.slice(0, 5).join(", ")}${local.vulnerable_kpoints.length > 5 ? "…" : ""}`}
          </p>
        </div>

        <div className="rounded-xl border border-[#e5e7eb] bg-[#f9fafb] p-4 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6b7280]">Time bands</p>
          {local.time_bands.map((band, idx) => (
            <div key={band.label} className="grid grid-cols-3 items-center gap-2 text-sm text-[#111827]">
              <span className="truncate font-semibold">{band.label}</span>
              <input
                type="time"
                value={band.start}
                onChange={(e) => {
                  const next = [...local.time_bands];
                  next[idx] = { ...band, start: e.target.value };
                  setLocal({ ...local, time_bands: next });
                }}
                className="rounded-lg border border-[#d1d5db] px-2 py-1 outline-none focus:ring-2 focus:ring-[#0a1a3f]/20"
              />
              <input
                type="time"
                value={band.end}
                onChange={(e) => {
                  const next = [...local.time_bands];
                  next[idx] = { ...band, end: e.target.value };
                  setLocal({ ...local, time_bands: next });
                }}
                className="rounded-lg border border-[#d1d5db] px-2 py-1 outline-none focus:ring-2 focus:ring-[#0a1a3f]/20"
              />
            </div>
          ))}
        </div>
      </div>

      {message && <p className="mt-3 text-xs font-semibold text-emerald-600">{message}</p>}
    </div>
  );
}
