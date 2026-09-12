// src/features/Rider/components/DemandHeatmap.tsx
'use client';
import { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Rectangle, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Loader2, MapPin, Thermometer } from 'lucide-react';
import type { HeatmapCell } from '../types';

// ── Color scale ───────────────────────────────────────────────────────────────
const DEMAND_COLORS: Record<number, string> = {
  1: '#34d399', // emerald-400
  2: '#fbbf24', // amber-400
  3: '#f97316', // orange-500
  4: '#ef4444', // red-500
};

const DEMAND_BORDER_COLORS: Record<number, string> = {
  1: '#059669',
  2: '#d97706',
  3: '#ea580c',
  4: '#dc2626',
};

const DEMAND_LABELS: Record<number, string> = {
  1: 'Low',
  2: 'Medium',
  3: 'High',
  4: 'Very High',
};

const LEGEND_LEVELS = [1, 2, 3, 4];

// ── Component ─────────────────────────────────────────────────────────────────
interface DemandHeatmapProps {
  centerLat: number | null;
  centerLng: number | null;
  cells: HeatmapCell[];
  gridResolution: number;
  isLoading: boolean;
  isError: boolean;
  isEmpty: boolean;
  radiusKm: number;
}

/** Zooms and re-centers the map when coordinates change. */
function MapController({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  const prev = useRef({ lat, lng });

  useEffect(() => {
    if (prev.current.lat !== lat || prev.current.lng !== lng) {
      map.setView([lat, lng], map.getZoom(), { animate: true });
      prev.current = { lat, lng };
    }
  }, [lat, lng, map]);

  return null;
}

export function DemandHeatmap({
  centerLat,
  centerLng,
  cells,
  gridResolution,
  isLoading,
  isError,
  isEmpty,
  radiusKm,
}: DemandHeatmapProps) {
  const hasPosition = centerLat != null && centerLng != null;
  const [mapReady, setMapReady] = useState(false);

  // ── Loading state ─────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="bg-white border border-zinc-200/70 rounded-[3px]">
        <div className="flex items-center justify-center h-[320px]">
          <div className="text-center">
            <Loader2 size={18} className="animate-spin text-zinc-300 mx-auto mb-2" />
            <p className="text-xs text-zinc-400">Loading heatmap…</p>
          </div>
        </div>
      </div>
    );
  }

  // ── Error state ──────────────────────────────────────────────────────────
  if (isError) {
    return (
      <div className="bg-white border border-zinc-200/70 rounded-[3px]">
        <div className="flex items-center justify-center h-[320px]">
          <div className="text-center max-w-xs">
            <MapPin size={20} className="text-zinc-300 mx-auto mb-2" />
            <p className="text-xs font-medium text-zinc-500">Could not load demand data</p>
          </div>
        </div>
      </div>
    );
  }

  // ── No GPS position ──────────────────────────────────────────────────────
  if (!hasPosition) {
    return (
      <div className="bg-white border border-zinc-200/70 rounded-[3px]">
        <div className="flex items-center justify-center h-[320px]">
          <div className="text-center max-w-xs">
            <MapPin size={20} className="text-zinc-300 mx-auto mb-2" />
            <p className="text-xs font-medium text-zinc-500">GPS position required</p>
            <p className="text-[11px] text-zinc-400 mt-1">Enable location to see nearby demand</p>
          </div>
        </div>
      </div>
    );
  }

  // ── Empty / no cells ─────────────────────────────────────────────────────
  if (isEmpty) {
    return (
      <div className="bg-white border border-zinc-200/70 rounded-[3px]">
        <div className="flex items-center justify-center h-[320px]">
          <div className="text-center max-w-xs">
            <Thermometer size={20} className="text-zinc-300 mx-auto mb-2" />
            <p className="text-xs font-medium text-zinc-500">Low demand in your area</p>
            <p className="text-[11px] text-zinc-400 mt-1">
              No unassigned orders within {radiusKm} km
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ── Map ──────────────────────────────────────────────────────────────────
  return (
    <div className="bg-white border border-zinc-200/70 rounded-[3px] overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-100">
        <div className="flex items-center gap-2">
          <Thermometer size={14} className="text-amber-500" />
          <h3 className="text-xs font-semibold text-zinc-700">Demand Heatmap</h3>
        </div>
        <span className="text-[10px] text-zinc-400">
          {cells.length} hot spot{cells.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Map */}
      <div className="h-[320px] w-full relative">
        <MapContainer
          center={[centerLat!, centerLng!]}
          zoom={13}
          scrollWheelZoom={false}
          zoomControl={true}
          className="h-full w-full z-0"
          whenReady={() => setMapReady(true)}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapController lat={centerLat!} lng={centerLng!} />

          {mapReady &&
            cells.map((cell, i) => {
              const halfRes = gridResolution / 2;
              const bounds: [[number, number], [number, number]] = [
                [cell.lat - halfRes, cell.lng - halfRes],
                [cell.lat + halfRes, cell.lng + halfRes],
              ];
              return (
                <Rectangle
                  key={`${cell.lat}-${cell.lng}-${i}`}
                  bounds={bounds}
                  pathOptions={{
                    color: DEMAND_BORDER_COLORS[cell.demandLevel] ?? '#a1a1aa',
                    fillColor: DEMAND_COLORS[cell.demandLevel] ?? '#a1a1aa',
                    fillOpacity: 0.45,
                    weight: 1,
                  }}
                />
              );
            })}
        </MapContainer>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-between px-4 py-2 border-t border-zinc-100 bg-zinc-50">
        <div className="flex items-center gap-2">
          {LEGEND_LEVELS.map((level) => (
            <div key={level} className="flex items-center gap-1">
              <span
                className="inline-block w-2.5 h-2.5 rounded-[2px]"
                style={{ backgroundColor: DEMAND_COLORS[level] }}
              />
              <span className="text-[9px] font-medium text-zinc-500 uppercase">
                {DEMAND_LABELS[level]}
              </span>
            </div>
          ))}
        </div>
        <span className="text-[9px] text-zinc-400">
          &copy; OpenStreetMap
        </span>
      </div>
    </div>
  );
}