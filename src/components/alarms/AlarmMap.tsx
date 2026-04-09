"use client";

import { useMemo } from "react";
import dynamic from "next/dynamic";
import type { AlarmRow } from "@/lib/alarms";

const LeafletMap = dynamic(() => import("./AlarmMapInner"), { ssr: false });

export default function AlarmMap({
  rows,
  focusKPoint,
}: {
  rows: AlarmRow[];
  focusKPoint?: number | null;
}) {
  const points = useMemo(
    () =>
      rows
        .filter((row) => row.Latitude && row.Longitude)
        .map((row, idx) => ({
          id: `${row.KPoint ?? idx}-${idx}`,
          lat: Number(row.Latitude),
          lng: Number(row.Longitude),
          risk: row.Remarks,
          score: row["Total Score"],
          kpoint: row.KPoint,
          zone: row["Zone Name"],
          start: row["Start Date/Time"],
          time_band: row.time_band,
        })),
    [rows],
  );

  return <LeafletMap points={points} focusKPoint={focusKPoint} />;
}
