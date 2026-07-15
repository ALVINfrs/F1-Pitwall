import { create } from 'zustand'

export interface DriverData {
  driver_code: string;
  position: number;
  name_acronym: string;
  lap_time: number;
  speed: number;
  gear: number;
  tire_age: number;
  x: number;
  y: number;
}

interface TelemetryState {
  drivers: Record<string, DriverData>;
  trackStatus: string;
  weather: { air_temp: number, track_temp: number, rainfall: boolean };
  updateDriver: (driverCode: string, data: Partial<DriverData>) => void;
  updateTrackStatus: (status: string) => void;
  updateWeather: (weather: TelemetryState['weather']) => void;
}

export const useTelemetryStore = create<TelemetryState>((set) => ({
  drivers: {},
  trackStatus: 'GREEN',
  weather: { air_temp: 25, track_temp: 35, rainfall: false },
  
  updateDriver: (driverCode, data) => 
    set((state) => ({
      drivers: {
        ...state.drivers,
        [driverCode]: {
          ...(state.drivers[driverCode] || { 
            driver_code: driverCode, 
            position: 0, 
            name_acronym: driverCode,
            lap_time: 0,
            speed: 0,
            gear: 0,
            tire_age: 0,
            x: 0,
            y: 0 
          }),
          ...data
        }
      }
    })),
    
  updateTrackStatus: (status) => set({ trackStatus: status }),
  updateWeather: (weather) => set({ weather })
}))
