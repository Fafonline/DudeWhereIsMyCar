import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useKnownPlaceStore } from '../store/knownPlaceStore';
import { useToast } from '../components/Toast';
import { MapPicker } from '../components/MapPicker';
import { getCurrentPosition } from '../services/geolocation';
import type { KnownPlace } from '../types';

const btn: React.CSSProperties = {
  padding: '0.5rem 1rem',
  border: 'none',
  borderRadius: '0.4rem',
  cursor: 'pointer',
  fontSize: '0.9rem',
  fontWeight: '500',
};

type CoordMode = 'manual' | 'gps' | 'map';

function AddKnownPlaceModal({
  onClose,
  onAdd,
}: {
  onClose: () => void;
  onAdd: (name: string, lat: number, lng: number) => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [coordMode, setCoordMode] = useState<CoordMode>('manual');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const { showToast } = useToast();

  async function handleGPS() {
    setGpsLoading(true);
    setError('');
    try {
      const pos = await getCurrentPosition();
      setLat(String(pos.latitude));
      setLng(String(pos.longitude));
    } catch (err) {
      const msg = (err as Error).message ?? 'Failed to get location';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setGpsLoading(false);
    }
  }

  function handleMapPick(pickedLat: number, pickedLng: number) {
    setLat(String(pickedLat));
    setLng(String(pickedLng));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Name is required');
      return;
    }
    if (name.length > 50) {
      setError('Name must be 50 characters or fewer');
      return;
    }

    const parsedLat = parseFloat(lat);
    const parsedLng = parseFloat(lng);

    if (isNaN(parsedLat) || parsedLat < -90 || parsedLat > 90) {
      setError('Latitude must be a number between -90 and 90');
      return;
    }
    if (isNaN(parsedLng) || parsedLng < -180 || parsedLng > 180) {
      setError('Longitude must be a number between -180 and 180');
      return;
    }

    setLoading(true);
    try {
      await onAdd(name.trim(), parsedLat, parsedLng);
      onClose();
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setError(detail ?? 'Failed to add place');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, overflowY: 'auto',
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#fff', borderRadius: '1rem', padding: '2rem',
          maxWidth: '480px', width: '90%', margin: '2rem auto',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 style={{ marginBottom: '1rem' }}>Add Known Place</h2>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label htmlFor="place-name" style={{ display: 'block', marginBottom: '0.25rem', fontWeight: '500' }}>
              Name *
            </label>
            <input
              id="place-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={50}
              placeholder="Home, Office, etc."
              style={{ width: '100%', padding: '0.5rem', border: '1px solid #ddd', borderRadius: '0.4rem', fontSize: '1rem' }}
              required
            />
          </div>

          {/* Coordinate mode tabs */}
          <div>
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
              {(['manual', 'gps', 'map'] as CoordMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setCoordMode(mode)}
                  style={{
                    ...btn,
                    background: coordMode === mode ? '#6366f1' : '#e5e7eb',
                    color: coordMode === mode ? '#fff' : '#333',
                    flex: 1,
                    padding: '0.4rem',
                  }}
                >
                  {mode === 'manual' ? '✏️ Manual' : mode === 'gps' ? '📍 GPS' : '🗺 Map'}
                </button>
              ))}
            </div>

            {coordMode === 'manual' && (
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <div style={{ flex: 1 }}>
                  <label htmlFor="lat" style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.85rem' }}>
                    Latitude (-90 to 90)
                  </label>
                  <input
                    id="lat"
                    type="number"
                    step="any"
                    value={lat}
                    onChange={(e) => setLat(e.target.value)}
                    placeholder="48.8566"
                    style={{ width: '100%', padding: '0.5rem', border: '1px solid #ddd', borderRadius: '0.4rem', fontSize: '1rem' }}
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label htmlFor="lng" style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.85rem' }}>
                    Longitude (-180 to 180)
                  </label>
                  <input
                    id="lng"
                    type="number"
                    step="any"
                    value={lng}
                    onChange={(e) => setLng(e.target.value)}
                    placeholder="2.3522"
                    style={{ width: '100%', padding: '0.5rem', border: '1px solid #ddd', borderRadius: '0.4rem', fontSize: '1rem' }}
                  />
                </div>
              </div>
            )}

            {coordMode === 'gps' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={handleGPS}
                  disabled={gpsLoading}
                  style={{ ...btn, background: '#22c55e', color: '#fff' }}
                  aria-label="Use my current location"
                >
                  {gpsLoading ? 'Getting location…' : '📍 Use My Current Location'}
                </button>
                {lat && lng && (
                  <p style={{ fontSize: '0.85rem', color: '#666' }}>
                    Got: {parseFloat(lat).toFixed(5)}, {parseFloat(lng).toFixed(5)}
                  </p>
                )}
              </div>
            )}

            {coordMode === 'map' && (
              <div>
                <MapPicker
                  onPick={handleMapPick}
                  initialLat={lat ? parseFloat(lat) : undefined}
                  initialLng={lng ? parseFloat(lng) : undefined}
                />
                {lat && lng && (
                  <p style={{ fontSize: '0.85rem', color: '#666', marginTop: '0.25rem' }}>
                    Selected: {parseFloat(lat).toFixed(5)}, {parseFloat(lng).toFixed(5)}
                  </p>
                )}
              </div>
            )}
          </div>

          {error && (
            <div role="alert" style={{ color: '#dc2626', fontSize: '0.9rem' }}>
              {error}
            </div>
          )}

          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button type="button" onClick={onClose} style={{ ...btn, background: '#e5e7eb', color: '#333' }}>
              Cancel
            </button>
            <button type="submit" disabled={loading} style={{ ...btn, background: '#6366f1', color: '#fff' }}>
              {loading ? 'Saving…' : 'Add Place'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function KnownPlaceCard({
  place,
  onDelete,
  onRename,
}: {
  place: KnownPlace;
  onDelete: () => Promise<void>;
  onRename: (newName: string) => Promise<void>;
}) {
  const [renaming, setRenaming] = useState(false);
  const [newName, setNewName] = useState(place.name);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const { showToast } = useToast();

  async function handleRename(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!newName.trim()) {
      setError('Name cannot be blank');
      return;
    }
    try {
      await onRename(newName.trim());
      setRenaming(false);
      showToast('Place renamed', 'success');
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setError(detail ?? 'Failed to rename');
    }
  }

  async function handleDelete() {
    if (!confirm(`Delete "${place.name}"?`)) return;
    setDeleting(true);
    try {
      await onDelete();
      showToast(`"${place.name}" deleted`, 'info');
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      showToast(detail ?? 'Failed to delete', 'error');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div
      style={{
        background: '#fff', borderRadius: '0.75rem', padding: '1rem 1.25rem',
        boxShadow: '0 2px 8px rgba(0,0,0,0.07)', display: 'flex',
        flexDirection: 'column', gap: '0.5rem',
      }}
    >
      {renaming ? (
        <form onSubmit={handleRename} style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start', flexDirection: 'column' }}>
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            maxLength={50}
            style={{ width: '100%', padding: '0.4rem', border: '1px solid #ddd', borderRadius: '0.4rem' }}
            aria-label="New name for place"
            autoFocus
          />
          {error && <p role="alert" style={{ color: '#dc2626', fontSize: '0.85rem' }}>{error}</p>}
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="submit" style={{ ...btn, background: '#6366f1', color: '#fff', padding: '0.35rem 0.75rem' }}>
              Save
            </button>
            <button type="button" onClick={() => { setRenaming(false); setError(''); setNewName(place.name); }}
              style={{ ...btn, background: '#e5e7eb', color: '#333', padding: '0.35rem 0.75rem' }}>
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h3 style={{ fontWeight: '600' }}>📌 {place.name}</h3>
            <p style={{ color: '#666', fontSize: '0.85rem' }}>
              {place.latitude.toFixed(5)}, {place.longitude.toFixed(5)}
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={() => setRenaming(true)}
              style={{ ...btn, background: '#e0e7ff', color: '#6366f1', padding: '0.35rem 0.75rem' }}
              aria-label={`Rename ${place.name}`}
            >
              ✏️
            </button>
            <button
              onClick={handleDelete}
              disabled={deleting}
              style={{ ...btn, background: '#fee2e2', color: '#ef4444', padding: '0.35rem 0.75rem' }}
              aria-label={`Delete ${place.name}`}
            >
              🗑
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function KnownPlacesPage() {
  const { places, isLoading, fetchPlaces, createPlace, renamePlace, deletePlace } = useKnownPlaceStore();
  const [showModal, setShowModal] = useState(false);
  const { showToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    fetchPlaces();
  }, [fetchPlaces]);

  async function handleAdd(name: string, lat: number, lng: number) {
    await createPlace(name, lat, lng);
    showToast(`"${name}" added!`, 'success');
  }

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto', padding: '2rem 1rem' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: '700' }}>📌 Known Places</h1>
          <p style={{ color: '#666', fontSize: '0.9rem' }}>Your named locations</p>
        </div>
        <button
          onClick={() => navigate('/cars')}
          style={{ padding: '0.5rem 1rem', background: '#e5e7eb', border: 'none', borderRadius: '0.4rem', cursor: 'pointer' }}
        >
          ← My Cars
        </button>
      </header>

      {isLoading && <p style={{ color: '#666' }}>Loading places…</p>}

      {!isLoading && places.length === 0 && (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#999' }}>
          <p style={{ fontSize: '2rem' }}>📍</p>
          <p>No known places yet. Add one to get started!</p>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem' }}>
        {places.map((place) => (
          <KnownPlaceCard
            key={place.id}
            place={place}
            onDelete={() => deletePlace(place.id)}
            onRename={(name) => renamePlace(place.id, name)}
          />
        ))}
      </div>

      <button
        onClick={() => setShowModal(true)}
        style={{ padding: '0.75rem', background: '#6366f1', color: '#fff', border: 'none', borderRadius: '0.4rem', cursor: 'pointer', fontWeight: '500', width: '100%' }}
      >
        + Add Known Place
      </button>

      {showModal && (
        <AddKnownPlaceModal onClose={() => setShowModal(false)} onAdd={handleAdd} />
      )}
    </div>
  );
}
