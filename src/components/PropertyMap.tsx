import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

interface PropertyMapProps {
  latitude: number;
  longitude: number;
  title: string;
  locality: string;
}

export function PropertyMap({ latitude, longitude, title, locality }: PropertyMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      scrollWheelZoom: false,
    }).setView([latitude, longitude], 14);
    mapRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    const marker = L.marker([latitude, longitude]).addTo(map);
    marker.bindPopup(`<strong>${title}</strong><br/>${locality}, Sikkim`);

    setTimeout(() => map.invalidateSize(), 50);

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [latitude, longitude, title, locality]);

  return (
    <div className="space-y-2">
      <div
        ref={containerRef}
        className="w-full h-64 sm:h-72 rounded-xl overflow-hidden border border-[#0B1A30]/12 z-0"
      />
      <p className="text-xs text-[#0B1A30]/65 flex flex-wrap items-center justify-between gap-2">
        <span>
          Pinned around {locality} ({latitude.toFixed(4)}° N, {longitude.toFixed(4)}° E)
        </span>
        <a
          href={`https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=15/${latitude}/${longitude}`}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-[#0088FF] hover:underline"
        >
          Open full map
        </a>
      </p>
    </div>
  );
}
