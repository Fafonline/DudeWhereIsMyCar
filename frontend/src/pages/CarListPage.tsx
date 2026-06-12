import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCarStore } from '../store/carStore';
import { useLocationStore } from '../store/locationStore';
import { useAuthStore } from '../store/authStore';
import { useToast } from '../components/Toast';
import { getCurrentPosition, LOW_ACCURACY_THRESHOLD } from '../services/geolocation';
import type { Car, CarLocation } from '../types';

const btn: React.CSSProperties = {
  padding: '0.5rem 1rem',
  border: 'none',
  borderRadius: '0.4rem',
  cursor: 'pointer',
  fontSize: '0.9rem',
  fontWeight: '500',
};

function AddCarModal({
  onClose,
  onAdd,
}: {
  onClose: () => void;
  onAdd: (nickname: string, plate?: string) => Promise<void>;
}) {
  const [nickname, setNickname] = useState('');
  const [plate, setPlate] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!nickname.trim()) {
      setError('Nickname is required');
      return;
    }
    if (nickname.length > 30) {
      setError('Nickname must be 30 characters or fewer');
      return;
    }
    if (plate && plate.length > 20) {
      setError('Plate number must be 20 characters or fewer');
      return;
    }
    setLoading(true);
    try {
      await onAdd(nickname.trim(), plate.trim() || undefined);
      onClose();
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setError(detail ?? 'Failed to add car');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
      }}
      onClick={onClose}
    >
      <div
        style={{ background: '#fff', borderRadius: '1rem', padding: '2rem', maxWidth: '400px', width: '90%' }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 style={{ marginBottom: '1rem' }}>Add a Car</h2>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label htmlFor="nickname" style={{ display: 'block', marginBottom: '0.25rem', fontWeight: '500' }}>
              Nickname *
            </label>
            <input
              id="nickname"
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              maxLength={30}
              placeholder="My Car"
              style={{ width: '100%', padding: '0.5rem', border: '1px solid #ddd', borderRadius: '0.4rem', fontSize: '1rem' }}
              required
            />
          </div>
          <div>
            <label htmlFor="plate" style={{ display: 'block', marginBottom: '0.25rem', fontWeight: '500' }}>
              License Plate (optional)
            </label>
            <input
              id="plate"
              type="text"
              value={plate}
              onChange={(e) => setPlate(e.target.value)}
              maxLength={20}
              placeholder="ABC-1234"
              style={{ width: '100%', padding: '0.5rem', border: '1px solid #ddd', borderRadius: '0.4rem', fontSize: '1rem' }}
            />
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
              {loading ? 'Adding…' : 'Add Car'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function CarCard({ car }: { car: Car }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { deleteCar } = useCarStore();
  const { locations, saveLocation, fetchLocation } = useLocationStore();
  const [savingLocation, setSavingLocation] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const location: CarLocation | undefined = locations[car.id];

  useEffect(() => {
    if (!loaded) {
      setLoaded(true);
      fetchLocation(car.id);
    }
  }, [car.id, fetchLocation, loaded]);

  async function handleSaveLocation() {
    setSavingLocation(true);
    try {
      const pos = await getCurrentPosition();
      await saveLocation(car.id, pos.latitude, pos.longitude, pos.accuracy);
      showToast('Location saved!', 'success');
      if (pos.accuracy > LOW_ACCURACY_THRESHOLD) {
        showToast(`Low accuracy warning: ${Math.round(pos.accuracy)}m — consider retrying.`, 'warning');
      }
    } catch (err: unknown) {
      const msg = (err as Error).message ?? 'Failed to get location';
      const apiDetail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      showToast(apiDetail ?? msg, 'error');
    } finally {
      setSavingLocation(false);
    }
  }

  async function handleDelete() {
    if (!confirm(`Delete "${car.nickname}"?`)) return;
    setDeleting(true);
    try {
      await deleteCar(car.id);
      showToast(`"${car.nickname}" deleted`, 'info');
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      showToast(detail ?? 'Failed to delete car', 'error');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div
      style={{
        background: '#fff', borderRadius: '0.75rem', padding: '1.25rem',
        boxShadow: '0 2px 8px rgba(0,0,0,0.08)', display: 'flex',
        flexDirection: 'column', gap: '0.75rem',
      }}
    >
      <div>
        <h3 style={{ fontSize: '1.1rem', fontWeight: '600' }}>{car.nickname}</h3>
        {car.plate_number && (
          <p style={{ color: '#666', fontSize: '0.9rem' }}>🪪 {car.plate_number}</p>
        )}
        {location ? (
          <p style={{ color: '#666', fontSize: '0.85rem', marginTop: '0.25rem' }}>
            📍 Last saved: {new Date(location.saved_at).toLocaleString()}
            {location.accuracy_meters && location.accuracy_meters > LOW_ACCURACY_THRESHOLD && (
              <span style={{ color: '#f97316', marginLeft: '0.5rem' }}>
                ⚠ Low accuracy ({Math.round(location.accuracy_meters)}m)
              </span>
            )}
          </p>
        ) : (
          <p style={{ color: '#999', fontSize: '0.85rem', marginTop: '0.25rem' }}>
            No location saved yet
          </p>
        )}
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <button
          onClick={handleSaveLocation}
          disabled={savingLocation}
          style={{ ...btn, background: '#22c55e', color: '#fff' }}
          aria-label={`Save location for ${car.nickname}`}
        >
          {savingLocation ? 'Saving…' : '📍 Save Location'}
        </button>

        {location && (
          <button
            onClick={() => navigate(`/cars/${car.id}/map`)}
            style={{ ...btn, background: '#6366f1', color: '#fff' }}
            aria-label={`Find my car: ${car.nickname}`}
          >
            🗺 Find My Car
          </button>
        )}

        <button
          onClick={handleDelete}
          disabled={deleting}
          style={{ ...btn, background: '#ef4444', color: '#fff', marginLeft: 'auto' }}
          aria-label={`Delete ${car.nickname}`}
        >
          {deleting ? 'Deleting…' : '🗑 Delete'}
        </button>
      </div>
    </div>
  );
}

export function CarListPage() {
  const { cars, isLoading, error, fetchCars, addCar } = useCarStore();
  const { user, signout } = useAuthStore();
  const [showModal, setShowModal] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    fetchCars();
  }, [fetchCars]);

  async function handleAddCar(nickname: string, plate?: string) {
    try {
      await addCar(nickname, plate);
      showToast(`"${nickname}" added!`, 'success');
    } catch (err) {
      throw err;
    }
  }

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto', padding: '2rem 1rem' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: '700' }}>🚗 My Cars</h1>
          {user && <p style={{ color: '#666', fontSize: '0.9rem' }}>Hi, {user.display_name}</p>}
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <a href="/known-places" style={{ ...btn, background: '#e0e7ff', color: '#6366f1', textDecoration: 'none', display: 'inline-block' }}>
            📌 Places
          </a>
          <button onClick={signout} style={{ ...btn, background: '#e5e7eb', color: '#333' }}>
            Sign Out
          </button>
        </div>
      </header>

      {error && (
        <div role="alert" style={{ background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: '0.5rem', padding: '1rem', marginBottom: '1rem', color: '#dc2626' }}>
          {error}
        </div>
      )}

      {isLoading && <p style={{ color: '#666' }}>Loading cars…</p>}

      {!isLoading && cars.length === 0 && !error && (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#999' }}>
          <p style={{ fontSize: '2rem' }}>🅿️</p>
          <p>No cars registered yet. Add one to get started!</p>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
        {cars.map((car) => (
          <CarCard key={car.id} car={car} />
        ))}
      </div>

      {cars.length >= 10 ? (
        <p role="alert" style={{ color: '#f97316', textAlign: 'center', fontWeight: '500' }}>
          Maximum of 10 cars reached. Delete a car to add a new one.
        </p>
      ) : (
        <button
          onClick={() => setShowModal(true)}
          style={{ ...btn, background: '#6366f1', color: '#fff', width: '100%', padding: '0.75rem' }}
        >
          + Add a Car
        </button>
      )}

      {showModal && (
        <AddCarModal onClose={() => setShowModal(false)} onAdd={handleAddCar} />
      )}
    </div>
  );
}
