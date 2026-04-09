"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const MapComponent = dynamic(() => import("@/components/MapComponent"), {
  ssr: false,
  loading: () => <div className="h-[600px] w-full rounded-xl bg-slate-100 animate-pulse flex items-center justify-center text-slate-400">Loading Map...</div>,
});

type LocationPoint = {
  id: string;
  latitude: number;
  longitude: number;
  location_name: string;
  kpoint: number | null;
  assignments?: { guard: { name: string } }[];
};

type ActiveGuard = {
  id: string;
  name: string;
  mobile_number: string;
  live_lat: number;
  live_lng: number;
  last_active_at: string;
};

type MapData = {
  locations: LocationPoint[];
  activeGuards: ActiveGuard[];
};

export default function MapPage() {
  const [data, setData] = useState<MapData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch("/api/map-data");
        if (!res.ok) throw new Error(`Map data failed (${res.status})`);
        const json = await res.json();
        setData(json);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Unable to load map data";
        setError(message);
      }
    };
    load();
  }, []);

  if (error) return <div className="p-8 text-red-700">Map error: {error}</div>;
  if (!data) return <div className="p-8">Loading Maps...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-slate-800">Interactive Map Dashboard</h1>
        <div className="flex gap-4 p-3 bg-white rounded-lg shadow-sm border border-slate-100">
          <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-red-500"></div><span className="text-sm font-medium">Unassigned KPoint</span></div>
          <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-emerald-500"></div><span className="text-sm font-medium">Assigned</span></div>
          <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-blue-500"></div><span className="text-sm font-medium">Guard Live</span></div>
        </div>
      </div>

      <MapComponent locations={data.locations} activeGuards={data.activeGuards} />
    </div>
  );
}
