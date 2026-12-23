// src/features/Rider/components/LocationMap.tsx
'use client';
import { useEffect, useRef } from 'react';
import { importLibrary, setOptions } from '@googlemaps/js-api-loader';

const GOOGLE_MAPS_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY;
if (typeof window !== 'undefined' && GOOGLE_MAPS_KEY) {
  setOptions({ key: GOOGLE_MAPS_KEY, v: 'weekly' });
}

const DEFAULT_ZOOM = 15;

interface LocationMapProps {
  latitude: number;
  longitude: number;
  accuracy?: number;
}

export default function LocationMap({ latitude, longitude, accuracy }: LocationMapProps) {
  const mapRef = useRef<google.maps.Map | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const markerRef = useRef<google.maps.Marker | null>(null);
  const accuracyCircleRef = useRef<google.maps.Circle | null>(null);

  useEffect(() => {
    if (!containerRef.current || !GOOGLE_MAPS_KEY) return;
    let cancelled = false;

    importLibrary('maps')
      .then((mapsLib) => {
        if (cancelled || !containerRef.current) return;
        const { Map, Circle } = mapsLib as google.maps.MapsLibrary;
        const pos = { lat: latitude, lng: longitude };

        if (!mapRef.current) {
          mapRef.current = new Map(containerRef.current, {
            center: pos,
            zoom: DEFAULT_ZOOM,
            disableDefaultUI: true,
            zoomControl: true,
          });
        } else {
          mapRef.current.panTo(pos);
        }

        if (!markerRef.current) {
          markerRef.current = new google.maps.Marker({
            position: pos,
            map: mapRef.current,
          });
        } else {
          markerRef.current.setPosition(pos);
        }

        if (accuracy && accuracy > 0) {
          if (!accuracyCircleRef.current) {
            accuracyCircleRef.current = new Circle({
              map: mapRef.current,
              center: pos,
              radius: accuracy,
              strokeColor: '#f59e0b',
              strokeOpacity: 0.8,
              strokeWeight: 1,
              fillColor: '#fbbf24',
              fillOpacity: 0.15,
            });
          } else {
            accuracyCircleRef.current.setCenter(pos);
            accuracyCircleRef.current.setRadius(accuracy);
          }
        }
      })
      .catch(() => {
        // Silently ignore map load failures if offline
      });

    return () => {
      cancelled = true;
    };
  }, [latitude, longitude, accuracy]);

  useEffect(() => {
    return () => {
      if (markerRef.current) {
        markerRef.current.setMap(null);
        markerRef.current = null;
      }
      if (accuracyCircleRef.current) {
        accuracyCircleRef.current.setMap(null);
        accuracyCircleRef.current = null;
      }
      mapRef.current = null;
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="h-56 rounded-[3px] border border-zinc-200 overflow-hidden bg-zinc-100"
      style={{ zIndex: 0 }}
    />
  );
}
