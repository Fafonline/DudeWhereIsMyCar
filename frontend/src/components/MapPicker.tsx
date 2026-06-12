import React, { useState } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';

// Fix default marker icon paths for bundlers
import iconUrl from 'leaflet/dist/images/marker-icon.png';
import iconShadowUrl from 'leaflet/dist/images/marker-shadow.png';

const DefaultIcon = L.icon({
  iconUrl,
  shadowUrl: iconShadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});
L.Marker.prototype.options.icon = DefaultIcon;

interface MapPickerProps {
  onPick: (lat: number, lng: number) => void;
  initialLat?: number;
  initialLng?: number;
}

function ClickHandler({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export function MapPicker({ onPick, initialLat = 48.8566, initialLng = 2.3522 }: MapPickerProps) {
  const [marker, setMarker] = useState<[number, number] | null>(null);

  function handlePick(lat: number, lng: number) {
    setMarker([lat, lng]);
    onPick(lat, lng);
  }

  return (
    <div style={{ height: '300px', borderRadius: '0.5rem', overflow: 'hidden' }}>
      <MapContainer
        center={[initialLat, initialLng]}
        zoom={13}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          url={
            import.meta.env.VITE_MAP_TILE_URL ??
            'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
          }
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        <ClickHandler onPick={handlePick} />
        {marker && <Marker position={marker} />}
      </MapContainer>
      <p style={{ fontSize: '0.8rem', color: '#666', marginTop: '0.25rem' }}>
        Tap the map to select a location
      </p>
    </div>
  );
}
