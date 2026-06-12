import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { useKnownPlaceStore } from '../../store/knownPlaceStore';
import { KnownPlacesPage } from '../../pages/KnownPlacesPage';
import { ToastProvider } from '../../components/Toast';
import type { KnownPlace } from '../../types';

vi.mock('../../store/knownPlaceStore');
vi.mock('../../services/geolocation', () => ({
  getCurrentPosition: vi.fn(),
  LOW_ACCURACY_THRESHOLD: 50,
}));
vi.mock('../../components/MapPicker', () => ({
  MapPicker: ({ onPick }: { onPick: (lat: number, lng: number) => void }) => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'map-picker' }, 'Map Picker Mock');
  },
}));

const mockPlaces: KnownPlace[] = [
  {
    id: 'place-1',
    name: 'Home',
    latitude: 48.8566,
    longitude: 2.3522,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
  },
  {
    id: 'place-2',
    name: 'Office',
    latitude: 48.8700,
    longitude: 2.3600,
    created_at: '2024-01-02T00:00:00Z',
    updated_at: '2024-01-02T00:00:00Z',
  },
];

function renderPage() {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <KnownPlacesPage />
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('KnownPlacesPage', () => {
  beforeEach(() => {
    vi.mocked(useKnownPlaceStore).mockReturnValue({
      places: mockPlaces,
      isLoading: false,
      fetchPlaces: vi.fn(),
      createPlace: vi.fn().mockResolvedValue(mockPlaces[0]),
      renamePlace: vi.fn().mockResolvedValue(mockPlaces[0]),
      deletePlace: vi.fn().mockResolvedValue(undefined),
    });
  });

  it('renders all known places', () => {
    renderPage();
    expect(screen.getByText(/Home/)).toBeInTheDocument();
    expect(screen.getByText(/Office/)).toBeInTheDocument();
  });

  it('renders coordinates for each place', () => {
    renderPage();
    expect(screen.getByText(/48.85660/)).toBeInTheDocument();
  });

  it('shows empty state when no places', () => {
    vi.mocked(useKnownPlaceStore).mockReturnValue({
      places: [],
      isLoading: false,
      fetchPlaces: vi.fn(),
      createPlace: vi.fn(),
      renamePlace: vi.fn(),
      deletePlace: vi.fn(),
    });
    renderPage();
    expect(screen.getByText(/no known places yet/i)).toBeInTheDocument();
  });

  it('shows error when blank name submitted in AddKnownPlaceModal', async () => {
    renderPage();
    fireEvent.click(screen.getByText('+ Add Known Place'));
    const submitBtn = screen.getByRole('button', { name: /add place/i });
    fireEvent.click(submitBtn);
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/required/i);
    });
  });

  it('shows rename form when rename button clicked', async () => {
    renderPage();
    const renameButtons = screen.getAllByRole('button', { name: /rename/i });
    fireEvent.click(renameButtons[0]);
    expect(screen.getByRole('textbox', { name: /new name/i })).toBeInTheDocument();
  });

  it('shows validation error when rename submitted with blank name', async () => {
    renderPage();
    const renameButtons = screen.getAllByRole('button', { name: /rename/i });
    fireEvent.click(renameButtons[0]);
    const input = screen.getByRole('textbox', { name: /new name/i });
    fireEvent.change(input, { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: /^save$/i }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/cannot be blank/i);
    });
  });

  it('shows geolocation error when GPS permission denied', async () => {
    const { getCurrentPosition } = await import('../../services/geolocation');
    vi.mocked(getCurrentPosition).mockRejectedValue(
      new Error('Location access was denied.')
    );

    renderPage();
    fireEvent.click(screen.getByText('+ Add Known Place'));
    // Switch to GPS mode
    fireEvent.click(screen.getByText(/📍 GPS/));
    fireEvent.click(screen.getByText(/Use My Current Location/));

    await waitFor(() => {
      const alerts = screen.queryAllByRole('alert');
      expect(alerts.some((a) => a.textContent?.match(/denied|unavailable/i))).toBe(true);
    });
  });
});
