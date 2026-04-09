"use client";

import { useEffect, useMemo, useState } from "react";
import AlarmUploadPanel from "@/components/alarms/AlarmUploadPanel";
import AlarmSettingsPanel, { type AlarmSettings } from "@/components/alarms/AlarmSettingsPanel";
import RiskCards from "@/components/alarms/RiskCards";
import RiskCharts from "@/components/alarms/RiskCharts";
import AlarmMap from "@/components/alarms/AlarmMap";
import AlarmTable from "@/components/alarms/AlarmTable";
import type { AlarmApiResponse } from "@/lib/alarms";
import { sampleSummary } from "@/lib/alarms";

export default function AlarmsPage() {
  const [data, setData] = useState<AlarmApiResponse | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<AlarmSettings | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [tab, setTab] = useState<"dashboard" | "settings">("dashboard");

  const focusKPoint = data?.summary.most_frequent?.kpoint ?? null;
  const cardsSummary = data?.summary ?? sampleSummary;
  const busy = uploading || syncing;

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const res = await fetch("/api/alarms/settings");
        if (res.ok) setSettings(await res.json());
      } catch {
        setError("Settings unavailable.");
      }
    };
    loadSettings();

    // Hydrate last processed dataset from localStorage so tab switches or nav back keep the dashboard populated
    if (typeof window !== "undefined") {
      const cached = localStorage.getItem("alarms:last");
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          setData(parsed);
        } catch {
          // ignore parse issues
        }
      }
    }
  }, []);

  const handleUpload = async (file: File) => {
    setUploading(true);
    setError(null);
    setSyncMessage(null);
    try {
      const body = new FormData();
      body.append("file", file);

      const res = await fetch("/api/alarms/process", { method: "POST", body });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Processing failed");
      setData(json);
      // persist lightweight cache (without file payload) to survive tab switches/page revisits
      if (typeof window !== "undefined") {
        const { summary, rows, processed_at } = json;
        localStorage.setItem("alarms:last", JSON.stringify({ summary, rows, processed_at }));
      }

      setSyncing(true);
      const syncRes = await fetch("/api/alarm-locations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: json.rows }),
      });
      const syncJson = await syncRes.json();
      if (!syncRes.ok) throw new Error(syncJson.error || "Failed to sync locations");
      setSyncMessage(`Locations updated (${syncJson.created} rows | High ${syncJson.spread.high}, Medium ${syncJson.spread.medium}, Low ${syncJson.spread.low})`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Upload failed";
      setError(message);
    } finally {
      setUploading(false);
      setSyncing(false);
    }
  };

  const handleDownload = () => {
    if (!data?.file) {
      alert("No processed file available. Upload an Excel first.");
      return;
    }
    const byteCharacters = atob(data.file.base64);
    const byteNumbers = new Array(byteCharacters.length)
      .fill(null)
      .map((_, i) => byteCharacters.charCodeAt(i));
    const blob = new Blob([new Uint8Array(byteNumbers)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = data.file.name;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveSettings = async (next: AlarmSettings) => {
    setSavingSettings(true);
    setError(null);
    try {
      const res = await fetch("/api/alarms/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      if (!res.ok) throw new Error("Unable to save settings");
      setSettings(next);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Save failed";
      setError(message);
    } finally {
      setSavingSettings(false);
    }
  };

  const callouts = useMemo(() => {
    if (!data) return [];
    return [
      { label: "Most frequent KPoint", value: data.summary.most_frequent?.kpoint ?? "—" },
      { label: "Alerts at night", value: data.summary.totals.night },
      { label: "Alerts near vulnerable corridor", value: `${data.summary.totals.high} high / ${data.summary.totals.medium} medium` },
    ];
  }, [data]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.2em] text-[#6b7280]">Admin web · Core feature</p>
          <h1 className="font-headline text-3xl font-extrabold tracking-tight text-[#0a1a3f]">Alarm Risk Dashboard</h1>
          <p className="text-sm text-[#45474d]">Upload alarm Excel, auto-classify risk, and visualize high-threat zones.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-full border border-[#e5e7eb] bg-white px-1.5 py-1 shadow-sm">
            {(["dashboard", "settings"] as const).map((key) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`rounded-full px-3 py-1.5 text-xs font-bold uppercase tracking-[0.18em] ${
                  tab === key ? "bg-[#0a1a3f] text-white shadow-sm" : "text-[#0a1a3f]"
                }`}
              >
                {key === "dashboard" ? "Dashboard" : "Settings"}
              </button>
            ))}
          </div>
          {tab === "dashboard" && (
            <button
              onClick={handleDownload}
              disabled={!data}
              className="flex items-center gap-2 rounded-lg bg-[#0a1a3f] px-4 py-2 text-sm font-bold text-white shadow-lg shadow-[rgba(10,26,63,0.2)] disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-base">download</span>
              Export processed Excel
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[#fecdd3] bg-[#fff1f2] px-4 py-3 text-sm text-[#b91c1c] shadow-sm">
          {error}
        </div>
      )}
      {syncMessage && (
        <div className="rounded-xl border border-[#bbf7d0] bg-[#ecfdf3] px-4 py-3 text-sm text-[#166534] shadow-sm">
          {syncMessage}
        </div>
      )}

      {tab === "dashboard" && (
        <>
          <RiskCards summary={cardsSummary} processedAt={data?.processed_at} />

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <AlarmUploadPanel onUpload={handleUpload} loading={busy} />
            </div>
            <div className="panel rounded-2xl border border-[#e5e7eb] bg-white p-5 shadow-sm space-y-3">
              <p className="text-xs font-black uppercase tracking-[0.2em] text-[#6b7280]">Search</p>
              <input
                type="text"
                placeholder="Search zone or KPoint"
                className="w-full rounded-lg border border-[#e5e7eb] px-3 py-2 text-sm text-[#0a1a3f] outline-none placeholder:text-[#9ca3af]"
              />
            </div>
          </div>

          <RiskCharts summary={cardsSummary} />

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              {data?.rows?.length ? (
                <AlarmMap rows={data.rows} focusKPoint={focusKPoint} />
              ) : (
                <div className="flex h-[380px] items-center justify-center rounded-2xl border border-dashed border-[#d1d5db] bg-white text-sm text-[#6b7280]">
                  Upload an Excel file to view geospatial alerts
                </div>
              )}
            </div>
            <div className="panel rounded-2xl border border-[#e5e7eb] bg-white p-5 shadow-sm space-y-4">
              <p className="text-xs font-black uppercase tracking-[0.2em] text-[#6b7280]">Insights</p>
              {callouts.length > 0 ? (
                callouts.map((c) => (
                  <div key={c.label} className="rounded-xl bg-[#f9fafb] p-3">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6b7280]">{c.label}</p>
                    <p className="font-headline text-xl font-extrabold text-[#0f172a]">{c.value}</p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-[#6b7280]">Upload data to populate insights.</p>
              )}
            </div>
          </div>

          {data?.rows?.length ? <AlarmTable rows={data.rows} /> : null}
        </>
      )}

      {tab === "settings" && (
        <div id="settings" className="grid gap-4">
          <AlarmSettingsPanel settings={settings} saving={savingSettings} onSave={handleSaveSettings} />
        </div>
      )}
    </div>
  );
}
