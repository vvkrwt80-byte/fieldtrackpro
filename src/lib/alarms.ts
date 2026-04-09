export type RiskBand = {
  label: string;
  value: number;
  color: string;
};

export type Totals = {
  alerts: number;
  high: number;
  medium: number;
  low: number;
  night: number;
  day: number;
};

export type Summary = {
  totals: Totals;
  risk_distribution: RiskBand[];
  day_night: { label: string; value: number }[];
  most_frequent?: { kpoint: number; count: number } | null;
};

export type AlarmRow = {
  "Start Date/Time": string;
  "End Date/Time": string;
  "Duration(HH:MM:SS)": string;
  "Duration Bucket"?: string;
  Classification: string;
  KPoint: number | null;
  Latitude: number;
  Longitude: number;
  "Zone Name": string;
  Remarks: "High Risk" | "Medium Risk" | "Low Risk";
  "Total Score": number;
  time_band: string;
  location_band: string;
  digging_label: string;
};

export type AlarmApiResponse = {
  summary: Summary;
  rows: AlarmRow[];
  processed_at: string;
  file: { name: string; base64: string };
};

export const sampleSummary: Summary = {
  totals: { alerts: 0, high: 0, medium: 0, low: 0, night: 0, day: 0 },
  risk_distribution: [
    { label: "High", value: 0, color: "#ef4444" },
    { label: "Medium", value: 0, color: "#f97316" },
    { label: "Low", value: 0, color: "#22c55e" },
  ],
  day_night: [
    { label: "Day (05:00–22:00)", value: 0 },
    { label: "Night (22:00–05:00)", value: 0 },
  ],
  most_frequent: null,
};
