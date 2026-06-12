import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Mock leaflet for jsdom environment (no canvas support)
vi.mock('leaflet', () => ({
  default: {
    icon: vi.fn(() => ({})),
    map: vi.fn(),
    tileLayer: vi.fn(),
    marker: vi.fn(() => ({
      addTo: vi.fn(),
      bindPopup: vi.fn(),
    })),
    Marker: {
      prototype: {
        options: {},
      },
    },
    Icon: {
      Default: {
        prototype: {
          _getIconUrl: vi.fn(),
        },
        mergeOptions: vi.fn(),
      },
    },
    Circle: vi.fn(),
  },
  icon: vi.fn(() => ({})),
  map: vi.fn(),
  tileLayer: vi.fn(),
  marker: vi.fn(),
  Marker: {
    prototype: {
      options: {},
    },
  },
}));

// Mock react-leaflet
vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children: React.ReactNode }) => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'map-container' }, children);
  },
  TileLayer: () => null,
  Marker: ({ children, position }: { children?: React.ReactNode; position: [number, number] }) => {
    const React = require('react');
    return React.createElement(
      'div',
      { 'data-testid': 'map-marker', 'data-lat': position[0], 'data-lng': position[1] },
      children
    );
  },
  Popup: ({ children }: { children: React.ReactNode }) => {
    const React = require('react');
    return React.createElement('div', { 'data-testid': 'map-popup' }, children);
  },
  Circle: () => null,
  useMapEvents: vi.fn(() => null),
}));

// Mock leaflet image imports
vi.mock('leaflet/dist/images/marker-icon.png', () => ({ default: 'marker-icon.png' }));
vi.mock('leaflet/dist/images/marker-shadow.png', () => ({ default: 'marker-shadow.png' }));
