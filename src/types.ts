export interface SensorData {
  temperature: number; // °C
  humidity: number;    // %
  soilMoisture: number; // %
  lightIntensity: number; // lx
  timestamp: any;
  growthStage: 'Seedling' | 'Vegetative' | 'Flowering' | 'Fruiting';
  healthScore: number; // 0 to 100
}

export interface ControlData {
  fanStatus: boolean;
  pumpStatus: boolean;
  lightStatus: boolean; // LED
  autoMode: boolean;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: string;
  createdAt: any;
}

export interface DiseaseDetectionHistory {
  id: string;
  diseaseName: string;
  confidence: number;
  severity: 'Healthy' | 'Warning' | 'Critical';
  timestamp: any;
  treatment: string[];
  preventive: string[];
  imageUrl?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: Date;
  sinhala?: boolean;
}

export interface CalendarEvent {
  id: string;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  type: 'normal' | 'warning' | 'critical';
  details?: string;
}

export type PageId = 'landing' | 'dashboard' | 'controls' | 'reports' | 'ai-analysis' | 'calendar' | 'about' | 'login' | 'register';

export interface Thresholds {
  tempHigh: number; // to turn Fan ON (e.g. 32°C)
  tempLow: number;  // to turn Fan OFF (e.g. 26°C)
  soilLow: number;  // to turn Pump ON (e.g. 40%)
  soilHigh: number; // to turn Pump OFF (e.g. 70%)
  lightLow: number; // to turn LEDs ON (e.g. 300 lx)
  lightHigh: number;// to turn LEDs OFF (e.g. 800 lx)
}

export interface ESP32CamFrame {
  id: string;
  imageUrl: string;
  timestamp: string;
  isoTime: string;
  source: 'esp32_cam' | 'simulated' | 'webcam';
  ipAddress: string;
  rssi: number;
  resolution: string;
  fps: number;
  disease: {
    diseaseName: string;
    confidence: number;
    severity: 'Healthy' | 'Warning' | 'Critical';
    symptoms: string[];
    treatment: string[];
    preventive: string[];
  };
  growth: {
    plantHeightCm: number;
    heightGrowthRate: number; // cm/day
    stemDiameterMm: number;
    leafCount: number;
    growthStage: 'Seedling' | 'Vegetative' | 'Flowering' | 'Fruiting';
    healthScore: number;
    estDaysToHarvest: number;
    observations: string;
  };
}

export interface CropVariety {
  name: string;
  origin: string;
  optimalTemp: string;
  optimalHumidity: string;
  optimalSoil: string;
  optimalLight: string;
  description: string;
  standardDurationDays: number;
}


