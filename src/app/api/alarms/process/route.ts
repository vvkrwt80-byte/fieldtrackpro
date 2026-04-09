import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { promises as fs } from "node:fs";
import path from "node:path";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Settings = {
  duration_breaks: { label: string; max_seconds: number; score: number }[];
  digging_scores: Record<string, { label: string; score: number }>;
  time_bands: { label: string; start: string; end: string; score: number }[];
  kpoint_thresholds: { label: string; delta: number | null; score: number }[];
  vulnerable_kpoints: number[];
  risk_thresholds: { high: number; medium: number };
};

const SETTINGS_PATH = path.join(process.cwd(), "data", "alarm-settings.json");

async function readSettings(): Promise<Settings> {
  try {
    const buf = await fs.readFile(SETTINGS_PATH, "utf8");
    return JSON.parse(buf);
  } catch {
    // fallback to defaults matching business rules
    return {
      duration_breaks: [
        { label: "< 00:20:00", max_seconds: 20 * 60, score: 4 },
        { label: "00:20:01–03:00:00", max_seconds: 3 * 60 * 60, score: 5 },
        { label: "03:00:01–06:00:00", max_seconds: 6 * 60 * 60, score: 3 },
        { label: "06:00:01–24:00:00", max_seconds: 24 * 60 * 60, score: 2 },
      ],
      digging_scores: {
        manual: { label: "Manual digging", score: 4 },
        mechanical: { label: "Mechanical digging", score: 5 },
        other: { label: "Other / unknown", score: 1 },
      },
      time_bands: [
        { label: "05:00–18:00", start: "05:00", end: "18:00", score: 3 },
        { label: "18:00–22:00", start: "18:00", end: "22:00", score: 4 },
        { label: "22:00–05:00", start: "22:00", end: "05:00", score: 5 },
      ],
      kpoint_thresholds: [
        { label: "±0.100", delta: 0.1, score: 5 },
        { label: "±0.200", delta: 0.2, score: 3 },
        { label: "Outside", delta: null, score: 1 },
      ],
      vulnerable_kpoints: [12.5, 18.7, 25.2],
      risk_thresholds: { high: 300, medium: 100 },
    };
  }
}

function parseTime(str: string | number | Date): Date {
  if (str instanceof Date) return str;
  if (typeof str === "number") {
    // Excel serial date
    const epoch = new Date(Date.UTC(1899, 11, 30));
    return new Date(epoch.getTime() + str * 24 * 60 * 60 * 1000);
  }
  const clean = String(str).trim();
  const iso = new Date(clean);
  if (!Number.isNaN(iso.getTime())) return iso;
  const match = clean.match(/(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})\s+(\d{2}):(\d{2}):(\d{2})/);
  if (match) {
    const [, d, m, y, hh, mm, ss] = match;
    let year = Number(y);
    if (year < 100) year += 2000;
    return new Date(year, Number(m) - 1, Number(d), Number(hh), Number(mm), Number(ss));
  }
  return new Date();
}

function parseDurationSeconds(value: unknown): number {
  if (typeof value === "number" && !Number.isNaN(value)) {
    // Excel duration as fraction of a day
    if (value < 10) return Math.round(value * 24 * 60 * 60);
  }
  const str = String(value ?? "").trim();
  if (!str) return 0;
  const match = str.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (!match) return 0;
  const [, h, m, s] = match;
  return Number(h) * 3600 + Number(m) * 60 + Number(s ?? 0);
}

function timeFromString(text: string): { h: number; m: number } {
  const [h, m] = text.split(":").map(Number);
  return { h, m };
}

function pickDuration(seconds: number, breaks: Settings["duration_breaks"]) {
  for (const b of breaks) if (seconds <= b.max_seconds) return b;
  return breaks[breaks.length - 1];
}

function pickTimeBand(date: Date, bands: Settings["time_bands"]) {
  const h = date.getHours();
  const m = date.getMinutes();
  for (const band of bands) {
    const start = timeFromString(band.start);
    const end = timeFromString(band.end);
    const afterStart = h > start.h || (h === start.h && m >= start.m);
    const beforeEnd = h < end.h || (h === end.h && m < end.m);
    if (start.h <= end.h) {
      if (afterStart && beforeEnd) return band;
    } else {
      // overnight window
      if (afterStart || beforeEnd) return band;
    }
  }
  return bands[0];
}

function pickDigging(label: string, map: Settings["digging_scores"]) {
  const lower = (label || "").toLowerCase();
  if (lower.includes("manual")) return map.manual;
  if (lower.includes("mech") || lower.includes("excavator")) return map.mechanical;
  return map.other;
}

function pickLocationScore(kp: unknown, vulnerable: number[], thresholds: Settings["kpoint_thresholds"]) {
  const val = Number(kp);
  if (Number.isNaN(val)) return thresholds[thresholds.length - 1];
  const delta = vulnerable.length ? Math.min(...vulnerable.map((v) => Math.abs(v - val))) : Infinity;
  for (const t of thresholds) {
    if (t.delta === null) return t;
    if (delta <= t.delta) return t;
  }
  return thresholds[thresholds.length - 1];
}

function classify(total: number, thresholds: Settings["risk_thresholds"]) {
  if (total >= thresholds.high) return "High Risk";
  if (total >= thresholds.medium) return "Medium Risk";
  return "Low Risk";
}

function cleanKPoint(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const str = String(value).trim();
  const plusMatch = str.match(/^(\d+)\+(\d{1,6})$/);
  if (plusMatch) {
    const [, left, right] = plusMatch;
    const padded = right.padStart(3, "0");
    return Number(`${left}.${padded}`);
  }
  const cleaned = str.replace(/[^0-9.\-]/g, "");
  const num = Number(cleaned);
  return Number.isNaN(num) ? null : num;
}

function cleanCoordinate(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const str = String(value).trim();
  const dir = str.match(/([NSEW])/i)?.[1]?.toUpperCase();
  const cleaned = str.replace(/[^0-9.\-]/g, "");
  const num = Number(cleaned);
  if (Number.isNaN(num)) return null;
  if (dir === "S" || dir === "W") return -num;
  return num;
}

function summary(rows: any[]) {
  const total = rows.length;
  const high = rows.filter((r) => r.Remarks === "High Risk").length;
  const med = rows.filter((r) => r.Remarks === "Medium Risk").length;
  const low = rows.filter((r) => r.Remarks === "Low Risk").length;
  const night = rows.filter((r) => r.time_band === "22:00–05:00").length;
  const counts: Record<string, number> = {};
  rows.forEach((r) => {
    if (r.KPoint === null || r.KPoint === undefined) return;
    counts[r.KPoint] = (counts[r.KPoint] || 0) + 1;
  });
  const most = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return {
    totals: { alerts: total, high, medium: med, low, night, day: total - night },
    risk_distribution: [
      { label: "High", value: high, color: "#ef4444" },
      { label: "Medium", value: med, color: "#f97316" },
      { label: "Low", value: low, color: "#22c55e" },
    ],
    day_night: [
      { label: "Day (05:00–22:00)", value: total - night },
      { label: "Night (22:00–05:00)", value: night },
    ],
    most_frequent: most ? { kpoint: Number(most[0]), count: most[1] } : null,
  };
}

function bufferFromRows(rows: any[]) {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, "alarms");
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
  return buf;
}

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("file") as File | null;
    if (!file) return NextResponse.json({ error: "file is required" }, { status: 400 });

    const required = [
      "Start Date/Time",
      "End Date/Time",
      "Duration(HH:MM:SS)",
      "Classification",
      "KPoint",
      "Latitude",
      "Longitude",
      "Zone Name",
    ];

    const cfg = await readSettings();

    const buffer = Buffer.from(await file.arrayBuffer());
    const workbook = XLSX.read(buffer, { type: "buffer" });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows: any[] = XLSX.utils.sheet_to_json(sheet, { defval: "" });
    if (!rows.length) return NextResponse.json({ error: "Sheet is empty" }, { status: 400 });

    const headers = Object.keys(rows[0]);
    const normalize = (s: string) => s.toLowerCase().replace(/[\s_():.,/-]/g, "");
    const alias: Record<string, string[]> = {
      "Start Date/Time": ["startdatetime", "starttime", "start", "startdate", "start_date_time"],
      "End Date/Time": ["enddatetime", "endtime", "end", "enddate", "end_date_time"],
      "Duration(HH:MM:SS)": ["durationhhmmss", "duration", "dur", "timeelapsed"],
      Classification: ["classification", "type", "diggingtype", "activity"],
      KPoint: ["kpoint", "kp", "chainage", "k_point"],
      Latitude: ["latitude", "lat"],
      Longitude: ["longitude", "lng", "long"],
      "Zone Name": ["zonename", "zone", "area"],
    };
    const headerMap: Record<string, string> = {};
    required.forEach((req) => {
      const match =
        headers.find((h) => normalize(h) === normalize(req)) ||
        headers.find((h) => (alias[req] || []).some((a) => normalize(h) === a));
      if (match) headerMap[req] = match;
    });
    const missing = required.filter((col) => !(col in headerMap));
    if (missing.length > 0) {
      return NextResponse.json(
        { error: `Missing columns: ${missing.join(", ")}. Found headers: ${headers.join(", ")}` },
        { status: 400 },
      );
    }

    const normalized = rows.map((row) => {
      const base: any = {};
      required.forEach((col) => {
        base[col] = row[headerMap[col]] ?? "";
      });
      return { ...row, ...base };
    });

    const enriched = normalized.map((row) => {
      const start = parseTime(row["Start Date/Time"]);
      const durationSeconds = parseDurationSeconds(row["Duration(HH:MM:SS)"]);
      const durationBand = pickDuration(durationSeconds, cfg.duration_breaks);
      const digging = pickDigging(row["Classification"], cfg.digging_scores);
      const timeBand = pickTimeBand(start, cfg.time_bands);
      const kpClean = cleanKPoint(row["KPoint"]);
      const latClean = cleanCoordinate(row["Latitude"]);
      const lngClean = cleanCoordinate(row["Longitude"]);
      const locationBand = pickLocationScore(kpClean, cfg.vulnerable_kpoints, cfg.kpoint_thresholds);
      const totalScore = durationBand.score * digging.score * timeBand.score * locationBand.score;
      const remark = classify(totalScore, cfg.risk_thresholds);
      return {
        ...row,
        KPoint: kpClean,
        Latitude: latClean,
        Longitude: lngClean,
        "Zone Name": row["Zone Name"] || "Zone",
        "Duration Bucket": durationBand.label,
        time_band: timeBand.label,
        location_band: locationBand.label,
        digging_label: digging.label,
        "Total Score": totalScore,
        Remarks: remark,
      };
    });

    const summaryData = summary(enriched);
    const outBuffer = bufferFromRows(enriched);
    const base64 = outBuffer.toString("base64");
    const fileName = `alarms_processed_${Date.now()}.xlsx`;

    return NextResponse.json({
      summary: summaryData,
      rows: enriched,
      processed_at: new Date().toISOString(),
      file: { name: fileName, base64 },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Processing failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
