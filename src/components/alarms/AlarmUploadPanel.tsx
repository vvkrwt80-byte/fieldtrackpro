"use client";

import { useRef, useState } from "react";

type Props = {
  onUpload: (file: File) => Promise<void>;
  loading: boolean;
};

export default function AlarmUploadPanel({ onUpload, loading }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFile = async (file?: File) => {
    if (!file) return;
    await onUpload(file);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className="panel rounded-2xl border border-[#e5e7eb] bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.2em] text-[#6b7280]">Upload Excel</p>
          <p className="font-headline text-xl font-extrabold text-[#0f172a]">Alarm ingestion</p>
        </div>
        <div className="flex gap-2">
          <a
            href="/samples/alarms_sample.xlsx"
            download
            className="rounded-lg border border-[#e5e7eb] px-4 py-2 text-sm font-semibold text-[#0a1a3f] hover:bg-[#f3f4f6]"
          >
            Download sample
          </a>
          <button
            onClick={() => inputRef.current?.click()}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg bg-[#0a1a3f] px-4 py-2 text-sm font-bold text-white shadow-lg shadow-[rgba(10,26,63,0.2)] disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-base">
              {loading ? "progress_activity" : "upload"}
            </span>
            {loading ? "Processing…" : "Import Data"}
          </button>
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
        </div>
      </div>

      <div
        className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#e5e7eb] px-6 py-8 text-center transition-colors ${dragOver ? "bg-[#f3f4f6]" : "bg-[#fafbfc]"}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleFile(e.dataTransfer.files?.[0]);
        }}
        onClick={() => inputRef.current?.click()}
      >
        <span className="material-symbols-outlined text-5xl text-[#828da7]">cloud_upload</span>
        <p className="mt-2 font-headline text-lg font-extrabold text-[#0f172a]">Drop Excel or browse</p>
        <p className="mt-1 text-sm text-[#6b7280]">
          Required columns: Start Date/Time, End Date/Time, Duration(HH:MM:SS), Classification, KPoint, Latitude, Longitude, Zone Name
        </p>
      </div>
    </div>
  );
}
