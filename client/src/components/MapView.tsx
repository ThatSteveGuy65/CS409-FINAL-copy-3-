import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useMemo } from 'react';
import { CircleMarker, MapContainer, Marker, TileLayer, Tooltip, useMap } from 'react-leaflet';
import { CATEGORY_EMOJI } from '../lib/labels';
import type { Origin } from '../lib/api';
import type { StudySpot } from '../types';

const CAMPUS_CENTER: [number, number] = [40.1075, -88.2272];

function pinIcon(spot: StudySpot, state: 'default' | 'hover' | 'selected') {
  const size = state === 'selected' ? 48 : state === 'hover' ? 42 : 36;
  const ring =
    state === 'selected'
      ? 'background:#FF5F05;color:#fff;border-color:#fff'
      : state === 'hover'
        ? 'background:var(--selected);color:var(--selected-ink);border-color:var(--link)'
        : 'background:var(--surface);color:var(--ink);border-color:var(--line)';
  return L.divIcon({
    className: 'spot-pin',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="width:${size}px;height:${size}px;${ring};border-width:2px;border-style:solid;border-radius:9999px;display:flex;align-items:center;justify-content:center;font-size:${size / 2.2}px;box-shadow:0 2px 6px rgba(0,0,0,.3)">${CATEGORY_EMOJI[spot.category]}</div>`,
  });
}

function FlyTo({ spot }: { spot?: StudySpot }) {
  const map = useMap();
  useEffect(() => {
    if (!spot) return;
    const target: [number, number] = [spot.lat, spot.lng];
    const zoom = Math.max(map.getZoom(), 16);
    // Leaflet can't animate inside a hidden (0×0) container, e.g. the map pane on mobile.
    const { x, y } = map.getSize();
    if (x && y) map.flyTo(target, zoom, { duration: 0.6 });
    else map.setView(target, zoom, { animate: false });
  }, [spot, map]);
  return null;
}

/** Leaflet sizes itself once; re-measure when the container is shown/resized (mobile toggle). */
function AutoResize() {
  const map = useMap();
  useEffect(() => {
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(map.getContainer());
    return () => ro.disconnect();
  }, [map]);
  return null;
}

interface Props {
  spots: StudySpot[];
  selectedId?: string;
  hoveredId: string | null;
  origin: Origin | null;
  onSelect: (id: string) => void;
}

export function MapView({ spots, selectedId, hoveredId, origin, onSelect }: Props) {
  const selected = useMemo(() => spots.find((s) => s.id === selectedId), [spots, selectedId]);

  return (
    <MapContainer center={CAMPUS_CENTER} zoom={15} minZoom={13} className="h-full w-full" aria-label="Map of study spots">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {spots.map((s) => {
        const state = s.id === selectedId ? 'selected' : s.id === hoveredId ? 'hover' : 'default';
        return (
          <Marker
            key={s.id}
            position={[s.lat, s.lng]}
            icon={pinIcon(s, state)}
            title={s.name}
            alt={s.name}
            zIndexOffset={state === 'default' ? 0 : 1000}
            eventHandlers={{ click: () => onSelect(s.id), keypress: (e) => e.originalEvent.key === 'Enter' && onSelect(s.id) }}
          >
            <Tooltip direction="top" offset={[0, -20]}>
              <strong>{s.name}</strong>
              {s.rating != null && <> · ★ {s.rating.toFixed(1)}</>}
            </Tooltip>
          </Marker>
        );
      })}
      {origin && (
        <CircleMarker center={[origin.lat, origin.lng]} radius={8} pathOptions={{ color: '#fff', weight: 3, fillColor: '#2563eb', fillOpacity: 1 }}>
          <Tooltip>You are here</Tooltip>
        </CircleMarker>
      )}
      <FlyTo spot={selected} />
      <AutoResize />
    </MapContainer>
  );
}
