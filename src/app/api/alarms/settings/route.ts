import { NextResponse } from "next/server";
import { promises as fs } from "node:fs";
import path from "node:path";

export const runtime = "nodejs";

const SETTINGS_PATH = path.join(process.cwd(), "data", "alarm-settings.json");

const defaultConfig = {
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

async function ensureDirExists(filePath: string) {
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });
}

async function readSettings() {
  try {
    const buf = await fs.readFile(SETTINGS_PATH, "utf8");
    return JSON.parse(buf);
  } catch {
    await ensureDirExists(SETTINGS_PATH);
    await fs.writeFile(SETTINGS_PATH, JSON.stringify(defaultConfig, null, 2), "utf8");
    return defaultConfig;
  }
}

export async function GET() {
  const cfg = await readSettings();
  return NextResponse.json(cfg);
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    await ensureDirExists(SETTINGS_PATH);
    await fs.writeFile(SETTINGS_PATH, JSON.stringify(body, null, 2), "utf8");
    return NextResponse.json({ message: "Settings saved", settings: body });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unable to save settings";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
