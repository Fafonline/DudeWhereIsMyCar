export interface User {
  id: string;
  email: string;
  display_name: string;
}

export interface Car {
  id: string;
  nickname: string;
  plate_number: string | null;
  created_at: string;
}

export interface CarLocation {
  id: string;
  car_id: string;
  latitude: number;
  longitude: number;
  accuracy_meters: number | null;
  saved_at: string;
}

export interface KnownPlace {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  created_at: string;
  updated_at: string;
}

export interface GeolocationResult {
  latitude: number;
  longitude: number;
  accuracy: number;
}

export interface ApiError {
  detail: string;
}
