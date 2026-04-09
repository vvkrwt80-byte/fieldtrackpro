"use client";

import { useEffect, useMemo } from "react";
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

type Point = {
  id: string;
  lat: number;
  lng: number;
  risk: string;
  score: number;
  kpoint: number | null;
  zone: string;
  start: string;
  time_band: string;
};

const riskColor = (risk: string) => {
  if (risk === "High Risk") return "#ef4444";
  if (risk === "Medium Risk") return "#f97316";
  return "#16a34a";
};

function FitBounds({ points, focusKPoint }: { points: Point[]; focusKPoint?: number | null }) {
  const map = useMap();

  useEffect(() => {
    if (points.length === 0) return;

    if (focusKPoint !== undefined && focusKPoint !== null) {
      const match = points.find((p) => p.kpoint === focusKPoint);
      if (match) {
        map.flyTo([match.lat, match.lng], 12, { duration: 0.6 });
        return;
      }
    }

    const bounds = L.latLngBounds(points.map((p) => [p.lat, p.lng]));
    if (bounds.isValid()) map.fitBounds(bounds, { padding: [40, 40] });
  }, [points, focusKPoint, map]);

  return null;
}

export default function AlarmMapInner({ points, focusKPoint }: { points: Point[]; focusKPoint?: number | null }) {
  useEffect(() => {
    delete (L.Icon.Default.prototype as Record<string, unknown>)._getIconUrl;
  }, []);

  const defaultCenter: [number, number] = useMemo(
    () => (points.length ? [points[0].lat, points[0].lng] : [20.5937, 78.9629]),
    [points],
  );

  return (
    <div className="h-[380px] w-full overflow-hidden rounded-2xl border border-[#e5e7eb] shadow-sm">
      <MapContainer center={defaultCenter} zoom={6} className="h-full w-full">
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <FitBounds points={points} focusKPoint={focusKPoint} />

        {points.map((p) => (
          <CircleMarker
            key={p.id}
            center={[p.lat, p.lng]}
            radius={12}
            color="#ffffff"
            weight={3}
            fillColor={riskColor(p.risk)}
            fillOpacity={0.85}
          >
            <Popup>
              <div className="space-y-1">
                <p className="font-headline text-base font-extrabold text-[#0a1a3f]">{p.risk}</p>
                <p className="text-sm text-[#111827]">KPoint: {p.kpoint ?? "—"}</p>
                <p className="text-sm text-[#111827]">Zone: {p.zone}</p>
                <p className="text-xs text-[#6b7280]">Start: {p.start}</p>
                <p className="text-xs text-[#6b7280]">Band: {p.time_band}</p>
                <p className="text-xs text-[#6b7280]">Score: {p.score}</p>
              </div>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}
