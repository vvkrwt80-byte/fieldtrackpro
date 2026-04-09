"use client";

import { useEffect, useState, useRef } from "react";

type Location = { id: string; location_name: string; kpoint: number | null; latitude: number; longitude: number; remark: string | null };
type Guard = { id: string; name: string };
type Assignment = { id: string; location_id: string; guard_id: string; status: string; guard: { name: string } };

export default function LocationsPage() {
  const [locations, setLocations] = useState<Location[]>([]);
  const [guards, setGuards] = useState<Guard[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchData = async () => {
    const [resLoc, resGuards, resAssign] = await Promise.all([
      fetch("/api/locations"),
      fetch("/api/guards"),
      fetch("/api/assignments"),
    ]);
    const [dataLoc, dataGuards, dataAssign] = await Promise.all([
      resLoc.json(), resGuards.json(), resAssign.json(),
    ]);
    setLocations(dataLoc);
    setGuards(dataGuards.filter((g: any) => g.status === "approved"));
    setAssignments(dataAssign);
  };

  useEffect(() => { fetchData(); }, []);

  const handleFileUpload = async (file: File) => {
    if (!file) return;
    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("adminId", "auto");
    try {
      const res = await fetch("/api/locations", { method: "POST", body: formData });
      const json = await res.json();
      if (res.ok) {
        alert(`✅ ${json.message} (${json.count} KPoints added)`);
        fetchData();
      } else {
        alert(`❌ ${json.error}`);
      }
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleAssign = async (location_id: string, guard_id: string) => {
    if (!guard_id) return;
    const res = await fetch("/api/assignments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ location_id, guard_id }),
    });
    if (res.ok) fetchData();
    else { const err = await res.json(); alert(err.error); }
  };

  const renderRemark = (remark: string | null) => {
    if (!remark) return "—";
    if (remark === "High Risk") return <span className="rounded-full bg-[#fef2f2] px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-[#b91c1c]">High Risk</span>;
    if (remark === "Medium Risk") return <span className="rounded-full bg-[#fff7ed] px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-[#c2410c]">Medium Risk</span>;
    if (remark === "Low Risk") return <span className="rounded-full bg-[#ecfdf3] px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-[#166534]">Low Risk</span>;
    return remark;
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="font-headline text-3xl font-extrabold text-[#051125] tracking-tight">
            Locations &amp; Assignments
          </h1>
          <p className="text-sm text-[#45474d] mt-1">Upload KPoint data from Excel and manage guard assignments</p>
        </div>
        <div className="flex gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="flex items-center gap-2 px-5 py-2.5 bg-[#051125] text-white text-sm font-bold rounded-lg hover:bg-[#1b263b] transition-colors shadow-lg shadow-[rgba(5,17,37,0.2)] disabled:opacity-50"
          >
            <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>
              {uploading ? "progress_activity" : "upload_file"}
            </span>
            {uploading ? "Uploading..." : "Upload Excel / CSV"}
          </button>
        </div>
      </div>

      {locations.length === 0 && (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) handleFileUpload(f); }}
          onClick={() => fileInputRef.current?.click()}
          className={`stat-card border-2 border-dashed border-[#c5c6cd]/50 rounded-xl p-16 text-center cursor-pointer transition-colors ${dragOver ? "bg-[#f3f4f5]" : ""}`}
        >
          <span className="material-symbols-outlined text-5xl text-[#828da7] block mb-3">cloud_upload</span>
          <p className="font-headline font-bold text-[#051125] text-lg">Drop your Excel file here</p>
          <p className="text-sm text-[#45474d] mt-1">or click to browse — columns required: <code className="bg-[#f3f4f5] px-1.5 py-0.5 rounded text-[#051125]">KPoint</code>, <code className="bg-[#f3f4f5] px-1.5 py-0.5 rounded text-[#051125]">Latitude</code>, <code className="bg-[#f3f4f5] px-1.5 py-0.5 rounded text-[#051125]">Longitude</code></p>
        </div>
      )}

      {locations.length > 0 && (
        <div className="stat-card overflow-x-auto">
          <div className="px-6 py-4 border-b border-[#f3f4f5] flex items-center justify-between">
            <p className="font-headline font-extrabold text-[#051125]">{locations.length} KPoints</p>
            <span className="text-[10px] font-black uppercase tracking-widest text-[#45474d] opacity-60">Live Data</span>
          </div>
          <table className="w-full data-table min-w-[750px]">
            <thead>
              <tr>
                {["KPoint", "Location Name", "Coordinates", "Remark", "Assignment"].map((h) => (
                  <th key={h} className="p-4 text-left text-[10px] font-black uppercase tracking-widest text-[#45474d]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {locations.map((loc) => {
                const assignment = assignments.find((a) => a.location_id === loc.id);
                return (
                  <tr key={loc.id}>
                    <td className="p-4 font-black text-[#051125] font-headline">
                      {loc.kpoint !== null ? loc.kpoint.toFixed(3) : "—"}
                    </td>
                    <td className="p-4 font-semibold text-[#051125] text-sm">{loc.location_name}</td>
                    <td className="p-4 text-xs text-[#45474d] font-mono">
                      {loc.latitude.toFixed(5)}, {loc.longitude.toFixed(5)}
                    </td>
                    <td className="p-4 text-sm text-[#45474d] max-w-xs truncate">{renderRemark(loc.remark)}</td>
                    <td className="p-4">
                      {assignment ? (
                        <div className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-[#166534]" style={{ fontSize: "16px" }}>verified</span>
                          <span className="text-sm font-bold text-[#166534]">{assignment.guard.name}</span>
                          <span className="px-2 py-0.5 text-[9px] font-black uppercase tracking-widest bg-[#dcfce7] text-[#166534] rounded ml-1">
                            {assignment.status}
                          </span>
                        </div>
                      ) : (
                        <select
                          onChange={(e) => handleAssign(loc.id, e.target.value)}
                          defaultValue=""
                          className="text-sm text-[#051125] font-semibold bg-[#f3f4f5] rounded-lg px-3 py-1.5 outline-none focus:ring-2 focus:ring-[#1b263b]/20"
                        >
                          <option value="" disabled>Assign guard…</option>
                          {guards.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                        </select>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
