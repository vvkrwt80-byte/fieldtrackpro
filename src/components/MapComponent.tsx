"use client";

import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect } from "react";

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

const createIcon = (color: string) =>
  L.divIcon({
    className: "custom-icon",
    html: `<div style="background-color:${color};width:20px;height:20px;border-radius:50%;border:3px solid white;box-shadow:0 0 4px rgba(0,0,0,0.4);"></div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });

const icons = {
  unassigned: createIcon("#ef4444"),
  assigned: createIcon("#10b981"),
  guard: createIcon("#3b82f6"),
};

function MapBounds({ locations, activeGuards }: { locations: LocationPoint[]; activeGuards: ActiveGuard[] }) {
  const map = useMap();

  useEffect(() => {
    if (locations.length === 0 && activeGuards.length === 0) return;

    const bounds = L.latLngBounds([]);
    locations.forEach((loc) => bounds.extend([loc.latitude, loc.longitude]));
    activeGuards.forEach((g) => bounds.extend([g.live_lat, g.live_lng]));

    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [locations, activeGuards, map]);

  return null;
}

export default function MapComponent({
  locations = [],
  activeGuards = [],
}: {
  locations: LocationPoint[];
  activeGuards: ActiveGuard[];
}) {
  useEffect(() => {
    delete (L.Icon.Default.prototype as Record<string, unknown>)._getIconUrl;
  }, []);

  const defaultCenter: [number, number] = locations.length > 0
    ? [locations[0].latitude, locations[0].longitude]
    : [20.5937, 78.9629];

  return (
    <div className="h-[600px] w-full rounded-xl overflow-hidden border border-slate-200 z-0 relative bg-[#0a1a3f]">
      <MapContainer center={defaultCenter} zoom={5} className="h-full w-full relative z-0">
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

        <MapBounds locations={locations} activeGuards={activeGuards} />

        {locations.map((loc) => {
          const isAssigned = loc.assignments && loc.assignments.length > 0;
          const assignedGuard = isAssigned ? loc.assignments![0].guard.name : "Unassigned";

          return (
            <Marker
              key={loc.id}
              position={[loc.latitude, loc.longitude]}
              icon={isAssigned ? icons.assigned : icons.unassigned}
            >
              <Popup>
                <div>
                  <h3 className="font-bold mb-1 border-b pb-1">{loc.location_name}</h3>
                  <div className="text-sm space-y-1">
                    <p><span className="font-semibold text-slate-500">KPoint:</span> {loc.kpoint ?? "N/A"}</p>
                    <p><span className="font-semibold text-slate-500">Status:</span> {isAssigned ? "Assigned" : "Unassigned"}</p>
                    <p><span className="font-semibold text-slate-500">Guard:</span> {assignedGuard}</p>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {activeGuards.map((guard) => (
          <Marker
            key={`guard-${guard.id}`}
            position={[guard.live_lat, guard.live_lng]}
            icon={icons.guard}
          >
            <Popup>
              <div>
                <h3 className="font-bold mb-1 border-b pb-1">{guard.name} (Live)</h3>
                <div className="text-sm space-y-1">
                  <p><span className="font-semibold text-slate-500">Mobile:</span> {guard.mobile_number}</p>
                  <p><span className="font-semibold text-slate-500">Last Active:</span> {new Date(guard.last_active_at).toLocaleString()}</p>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
