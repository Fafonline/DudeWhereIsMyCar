import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import L from 'leaflet';
import { useLocationStore } from '../store/locationStore';
import { useCarStore } from '../store/carStore';
import { LOW_ACCURACY_THRESHOLD } from '../services/geolocation';
import type { CarLocation } from '../types';

// Fix default marker icon paths for bundlers
import iconUrl from 'leaflet/dist/images/marker-icon.png';
import iconShadowUrl from 'leaflet/dist/images/marker-shadow.png';

const DefaultIcon = L.icon({
  iconUrl,
  shadowUrl: iconShadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});
L.Marker.prototype.options.icon = DefaultIcon;

const ZOOM_LEVEL = 17;

export function MapViewPage() {
  const { carId } = useParams<{ carId: string }>();
  const navigate = useNavigate();
  const { locations, fetchLocation } = useLocationStore();
  const { cars } = useCarStore();
  const [tileError, setTileError] = useState(false);
  const [loading, setLoading] = useState(false);

  const car = cars.find((c) => c.id === carId);
  const location: CarLocation | undefined = carId ? locations[carId] : undefined;

  useEffect(() => {
    if (carId && !location) {
      setLoading(true);
      fetchLocation(carId).finally(() => setLoading(false));
    }
  }, [carId, location, fetchLocation]);

  if (!carId) {
    return <div>Invalid car ID</div>;
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <p>Loading location…</p>
      </div>
    );
  }

  if (!location) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', gap: '1rem' }}>
        <p style={{ fontSize: '2rem' }}>🅿️</p>
        <p>No location saved for this car yet.</p>
        <button
          onClick={() => navigate('/cars')}
          style={{ padding: '0.5rem 1.5rem', background: '#6366f1', color: '#fff', border: 'none', borderRadius: '0.4rem', cursor: 'pointer' }}
        >
          ← Back to Cars
        </button>
      </div>
    );
  }

  const isLowAccuracy =
    location.accuracy_meters !== null &&
    location.accuracy_meters !== undefined &&
    location.accuracy_meters > LOW_ACCURACY_THRESHOLD;

  const savedAtFormatted = new Date(location.saved_at).toLocaleString();

  return (
    <div style={{ position: 'relative', height: '100vh' }}>
      {/* Header */}
      <div
        style={{
          position: 'absolute', top: 0, left: 0, right: 0,
          zIndex: 1000, background: 'rgba(255,255,255,0.95)',
          padding: '0.75rem 1rem', display: 'flex',
          justifyContent: 'space-between', alignItems: 'center',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
        }}
      >
        <div>
          <h2 style={{ fontSize: '1.1rem', fontWeight: '600' }}>
            {car ? `🚗 ${car.nickname}` : 'Car Location'}
          </h2>
          <p style={{ fontSize: '0.8rem', color: '#666' }}>
            Saved: <time dateTime={location.saved_at}>{savedAtFormatted}</time>
          </p>
          {isLowAccuracy && (
            <p style={{ fontSize: '0.8rem', color: '#f97316' }}>
              ⚠ Low accuracy ({Math.round(location.accuracy_meters!)}m)
            </p>
          )}
        </div>
        <button
          onClick={() => navigate('/cars')}
          style={{ padding: '0.4rem 1rem', background: '#e5e7eb', border: 'none', borderRadius: '0.4rem', cursor: 'pointer' }}
          aria-label="Back to cars list"
        >
          ← Back
        </button>
      </div>

      {/* Tile error overlay */}
      {tileError && (
        <div
          role="alert"
          style={{
            position: 'absolute', bottom: '2rem', left: '50%', transform: 'translateX(-50%)',
            zIndex: 1000, background: '#fee2e2', border: '1px solid #fca5a5',
            borderRadius: '0.5rem', padding: '0.75rem 1.5rem', color: '#dc2626',
          }}
        >
          Map could not be loaded — check your internet connection.
        </div>
      )}

      <MapContainer
        center={[location.latitude, location.longitude]}
        zoom={ZOOM_LEVEL}
        style={{ height: '100%', width: '100%', paddingTop: '60px' }}
        aria-label="Car location map"
      >
        <TileLayer
          url={
            import.meta.env.VITE_MAP_TILE_URL ??
            'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
          }
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          eventHandlers={{
            tileerror: () => setTileError(true),
          }}
        />

        {/* Confirmed location marker */}
        <Marker position={[location.latitude, location.longitude]}>
          <Popup>
            <strong>{car?.nickname ?? 'Car'}</strong>
            <br />
            Saved: {savedAtFormatted}
            {isLowAccuracy && (
              <>
                <br />
                <span style={{ color: '#f97316' }}>
                  ⚠ Low accuracy ({Math.round(location.accuracy_meters!)}m)
                </span>
              </>
            )}
          </Popup>
        </Marker>

        {/* Accuracy circle for low-accuracy readings */}
        {isLowAccuracy && (
          <Circle
            center={[location.latitude, location.longitude]}
            radius={location.accuracy_meters!}
            pathOptions={{ dashArray: '5 5', color: '#f97316', fillOpacity: 0.1 }}
          />
        )}
      </MapContainer>
    </div>
  );
}
