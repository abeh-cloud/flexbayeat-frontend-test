// src/features/Rider/components/DemandHeatmap.tsx
'use client';
import { useEffect, useRef, useState } from 'react';
import { importLibrary, setOptions } from '@googlemaps/js-api-loader';
import { Loader2, MapPin, Thermometer } from 'lucide-react';
import type { HeatmapCell } from '../types';

const GOOGLE_MAPS_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY;
if (typeof window !== 'undefined' && GOOGLE_MAPS_KEY) {
  setOptions({ key: GOOGLE_MAPS_KEY, v: 'weekly' });
}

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
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const rectanglesRef = useRef<google.maps.Rectangle[]>([]);
  const [mapLoadError, setMapLoadError] = useState<string | null>(() =>
    !GOOGLE_MAPS_KEY ? 'Google Maps API key is not configured.' : null,
  );

  useEffect(() => {
    if (
      isLoading ||
      isError ||
      isEmpty ||
      !hasPosition ||
      !GOOGLE_MAPS_KEY ||
      !containerRef.current
    ) {
      return;
    }

    let cancelled = false;

    importLibrary('maps')
      .then((mapsLib) => {
        if (cancelled || !containerRef.current) return;
        const { Map, Rectangle } = mapsLib as google.maps.MapsLibrary;

        if (!mapRef.current) {
          mapRef.current = new Map(containerRef.current, {
            center: { lat: centerLat!, lng: centerLng! },
            zoom: 13,
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: false,
          });
        } else {
          mapRef.current.setCenter({ lat: centerLat!, lng: centerLng! });
        }

        rectanglesRef.current.forEach((rect) => rect.setMap(null));
        const halfRes = gridResolution / 2;

        rectanglesRef.current = cells.map(
          (cell) =>
            new Rectangle({
              map: mapRef.current,
              bounds: {
                north: cell.lat + halfRes,
                south: cell.lat - halfRes,
                east: cell.lng + halfRes,
                west: cell.lng - halfRes,
              },
              strokeColor: DEMAND_BORDER_COLORS[cell.demandLevel] ?? '#a1a1aa',
              strokeOpacity: 0.85,
              strokeWeight: 1,
              fillColor: DEMAND_COLORS[cell.demandLevel] ?? '#a1a1aa',
              fillOpacity: 0.45,
            }),
        );
      })
      .catch(() => {
        if (!cancelled) {
          setMapLoadError('Could not load Google Maps.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    centerLat,
    centerLng,
    cells,
    gridResolution,
    hasPosition,
    isEmpty,
    isError,
    isLoading,
  ]);

  useEffect(() => {
    return () => {
      rectanglesRef.current.forEach((rect) => rect.setMap(null));
      rectanglesRef.current = [];
      mapRef.current = null;
    };
  }, []);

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

  if (isError || mapLoadError) {
    return (
      <div className="bg-white border border-zinc-200/70 rounded-[3px]">
        <div className="flex items-center justify-center h-[320px]">
          <div className="text-center max-w-xs">
            <MapPin size={20} className="text-zinc-300 mx-auto mb-2" />
            <p className="text-xs font-medium text-zinc-500">
              {mapLoadError || 'Could not load demand data'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!hasPosition) {
    return (
      <div className="bg-white border border-zinc-200/70 rounded-[3px]">
        <div className="flex items-center justify-center h-[320px]">
          <div className="text-center max-w-xs">
            <MapPin size={20} className="text-zinc-300 mx-auto mb-2" />
            <p className="text-xs font-medium text-zinc-500">GPS position required</p>
            <p className="text-[11px] text-zinc-400 mt-1">
              Enable location to see nearby demand
            </p>
          </div>
        </div>
      </div>
    );
  }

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

  return (
    <div className="bg-white border border-zinc-200/70 rounded-[3px] overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-100">
        <div className="flex items-center gap-2">
          <Thermometer size={14} className="text-amber-500" />
          <h3 className="text-xs font-semibold text-zinc-700">Demand Heatmap</h3>
        </div>
        <span className="text-[10px] text-zinc-400">
          {cells.length} hot spot{cells.length !== 1 ? 's' : ''}
        </span>
      </div>

      <div ref={containerRef} className="h-[320px] w-full relative bg-zinc-100" />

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
        <span className="text-[9px] text-zinc-400">Google Maps</span>
      </div>
    </div>
  );
}
