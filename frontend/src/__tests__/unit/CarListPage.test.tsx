import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { useCarStore } from '../../store/carStore';
import { useLocationStore } from '../../store/locationStore';
import { useAuthStore } from '../../store/authStore';
import { CarListPage } from '../../pages/CarListPage';
import { ToastProvider } from '../../components/Toast';
import type { Car, CarLocation } from '../../types';

// Mocks
vi.mock('../../store/carStore');
vi.mock('../../store/locationStore');
vi.mock('../../store/authStore');
vi.mock('../../services/geolocation', () => ({
  getCurrentPosition: vi.fn(),
  LOW_ACCURACY_THRESHOLD: 50,
}));

const mockCars: Car[] = [
  { id: 'car-1', nickname: 'My Tesla', plate_number: 'ABC-123', created_at: '2024-01-01T00:00:00Z' },
  { id: 'car-2', nickname: 'Work Van', plate_number: null, created_at: '2024-01-02T00:00:00Z' },
];

const mockLocation: CarLocation = {
  id: 'loc-1',
  car_id: 'car-1',
  latitude: 48.8566,
  longitude: 2.3522,
  accuracy_meters: 10,
  saved_at: '2024-01-03T12:00:00Z',
};

function renderCarListPage() {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <CarListPage />
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('CarListPage', () => {
  beforeEach(() => {
    vi.mocked(useAuthStore).mockReturnValue({
      user: { id: 'user-1', email: 'test@test.com', display_name: 'Test User' },
      isAuthenticated: true,
      isLoading: false,
      fetchUser: vi.fn(),
      signout: vi.fn(),
      setUser: vi.fn(),
    });

    vi.mocked(useCarStore).mockReturnValue({
      cars: mockCars,
      isLoading: false,
      error: null,
      fetchCars: vi.fn(),
      addCar: vi.fn(),
      deleteCar: vi.fn(),
    });

    vi.mocked(useLocationStore).mockReturnValue({
      locations: {
        'car-1': mockLocation,
      },
      fetchLocation: vi.fn().mockResolvedValue(null),
      saveLocation: vi.fn(),
      clearLocation: vi.fn(),
    });
  });

  it('renders all car cards', () => {
    renderCarListPage();
    expect(screen.getByText('My Tesla')).toBeInTheDocument();
    expect(screen.getByText('Work Van')).toBeInTheDocument();
  });

  it('shows plate number when present', () => {
    renderCarListPage();
    expect(screen.getByText(/ABC-123/)).toBeInTheDocument();
  });

  it('shows "Find My Car" for car with saved location', () => {
    renderCarListPage();
    const findButtons = screen.getAllByRole('button', { name: /find my car/i });
    expect(findButtons.length).toBeGreaterThan(0);
  });

  it('hides "Find My Car" for car without saved location', () => {
    // car-2 has no location in the store
    renderCarListPage();
    // car-1 has location, car-2 does not
    // Should only show one "Find My Car" button
    const findButtons = screen.queryAllByRole('button', { name: /find my car.*work van/i });
    expect(findButtons).toHaveLength(0);
  });

  it('shows no-location message for car without saved location', () => {
    renderCarListPage();
    expect(screen.getByText('No location saved yet')).toBeInTheDocument();
  });

  it('shows 10-car limit message when at max capacity', () => {
    const tenCars: Car[] = Array.from({ length: 10 }, (_, i) => ({
      id: `car-${i}`,
      nickname: `Car ${i}`,
      plate_number: null,
      created_at: '2024-01-01T00:00:00Z',
    }));
    vi.mocked(useCarStore).mockReturnValue({
      cars: tenCars,
      isLoading: false,
      error: null,
      fetchCars: vi.fn(),
      addCar: vi.fn(),
      deleteCar: vi.fn(),
    });
    renderCarListPage();
    expect(screen.getByRole('alert')).toHaveTextContent(/maximum of 10 cars/i);
  });

  it('shows error when API error occurs', () => {
    vi.mocked(useCarStore).mockReturnValue({
      cars: [],
      isLoading: false,
      error: 'Service temporarily unavailable',
      fetchCars: vi.fn(),
      addCar: vi.fn(),
      deleteCar: vi.fn(),
    });
    renderCarListPage();
    expect(screen.getByRole('alert')).toHaveTextContent('Service temporarily unavailable');
  });

  it('shows blank nickname validation error in AddCarModal', async () => {
    renderCarListPage();
    fireEvent.click(screen.getByText('+ Add a Car'));
    const submitBtn = screen.getByRole('button', { name: /add car/i });
    fireEvent.click(submitBtn);
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/required/i);
    });
  });
});
