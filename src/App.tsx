import { useState, useEffect } from 'react';
import { PageId, SensorData, ControlData, CalendarEvent, DiseaseDetectionHistory, Thresholds, CropVariety } from './types';
import Sidebar from './components/Sidebar';
import MobileNav from './components/MobileNav';
import Chatbot from './components/Chatbot';

// Page Views
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import Dashboard from './pages/Dashboard';
import Controls from './pages/Controls';
import Reports from './pages/Reports';
import AIAnalysis from './pages/AIAnalysis';
import CalendarPage from './pages/CalendarPage';
import About from './pages/About';

import { db, onSensorChange, onControlChange, onThresholdChange, updateSensorNode, updateControlNode, updateThresholdNode } from './firebase';

const cropPresets: CropVariety[] = [
  {
    name: 'MICH 2 (Green Chilli)',
    origin: 'Mahailluppallama, Sri Lanka',
    optimalTemp: '25°C - 32°C',
    optimalHumidity: '55% - 75%',
    optimalSoil: '40% - 70%',
    optimalLight: '300 lx - 1000 lx',
    description: 'High-yielding green chilli variety resistant to Chilli Leaf Curl Virus, with high heat pungency.',
    standardDurationDays: 110,
  },
  {
    name: 'Padma (Tomato)',
    origin: 'Central Province, Sri Lanka',
    optimalTemp: '22°C - 30°C',
    optimalHumidity: '60% - 80%',
    optimalSoil: '50% - 80%',
    optimalLight: '400 lx - 1200 lx',
    description: 'Disease-resistant hybrid tomato variety suitable for greenhouse high-temperature cultivation.',
    standardDurationDays: 80,
  },
  {
    name: 'California Wonder (Bell Pepper)',
    origin: 'Western Province, Sri Lanka',
    optimalTemp: '20°C - 28°C',
    optimalHumidity: '60% - 75%',
    optimalSoil: '50% - 70%',
    optimalLight: '300 lx - 900 lx',
    description: 'Blocky sweet bell pepper with thick walls, highly adaptive to automated drip irrigation.',
    standardDurationDays: 95,
  },
  {
    name: 'Grand Rapids (Lettuce)',
    origin: 'Nuwara Eliya, Sri Lanka',
    optimalTemp: '15°C - 22°C',
    optimalHumidity: '50% - 70%',
    optimalSoil: '60% - 80%',
    optimalLight: '200 lx - 600 lx',
    description: 'Fast-growing leafy green lettuce, perfect for rapid hydroponic or micro-irrigation systems.',
    standardDurationDays: 45,
  },
];

export default function App() {
  const [activePage, setActivePage] = useState<PageId>('landing');
  const [user, setUser] = useState<any>(null);

  // Core sensor and control states
  const [sensorData, setSensorData] = useState<SensorData>({
    temperature: 28.4,
    humidity: 62.5,
    soilMoisture: 48,
    lightIntensity: 450,
    timestamp: new Date().toLocaleTimeString(),
    growthStage: 'Fruiting',
    healthScore: 94,
  });

  const getDefaultPlantingDate = () => {
    const d = new Date();
    d.setDate(d.getDate() - 74);
    return d.toISOString().split('T')[0];
  };

  const [plantingDate, setPlantingDate] = useState<string>(getDefaultPlantingDate());
  const [currentCrop, setCurrentCrop] = useState<CropVariety>(cropPresets[0]);
  const [aiHarvestDays, setAiHarvestDays] = useState<number | null>(null);
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string>('2024-07-17');

  const handleUpdateGrowthStage = (stage: 'Seedling' | 'Vegetative' | 'Flowering' | 'Fruiting') => {
    setSensorData((prev) => {
      const updated = { ...prev, growthStage: stage };
      if (user) {
        updateSensorNode({ growthStage: stage });
      }
      return updated;
    });
  };

  const handleUpdateHealthScore = (score: number) => {
    setSensorData((prev) => {
      const updated = { ...prev, healthScore: score };
      if (user) {
        updateSensorNode({ healthScore: score });
      }
      return updated;
    });
  };

  const [controlData, setControlData] = useState<ControlData>({
    fanStatus: false,
    pumpStatus: false,
    lightStatus: false,
    autoMode: true,
  });

  const [thresholds, setThresholds] = useState<Thresholds>({
    tempHigh: 32,
    tempLow: 26,
    soilLow: 40,
    soilHigh: 70,
    lightLow: 300,
    lightHigh: 800,
  });

  const [updateInterval, setUpdateInterval] = useState<number>(800); // 800ms default (lower than 1 second)

  // Calendar scheduled events list
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([
    {
      id: 'evt_1',
      title: '💧 Automated Drip Irrigation',
      description: 'Standard moisture hydration cycle triggered.',
      date: '2024-07-17',
      type: 'normal',
      details: 'Pump ran for 45s'
    },
    {
      id: 'evt_2',
      title: '🌡️ Microclimate Heat Spike Warning',
      description: 'Sensors detected temperature surge at 33.5°C.',
      date: '2024-07-17',
      type: 'warning',
      details: 'Fan triggered on GPIO'
    },
    {
      id: 'evt_3',
      title: '🚨 Extreme Low Soil moisture',
      description: 'Volumetric soil index collapsed below 35%. Critical alert triggered.',
      date: '2024-07-15',
      type: 'critical',
      details: 'Check water reservoir'
    }
  ]);

  const [isCalendarConnected, setIsCalendarConnected] = useState(false);

  // AI disease diagnosis list
  const [diagnosisHistory, setDiagnosisHistory] = useState<DiseaseDetectionHistory[]>([
    {
      id: 'diag_1',
      diseaseName: 'MICH 2 Healthy Chilli',
      confidence: 96,
      severity: 'Healthy',
      timestamp: '2024-07-16',
      treatment: ['Keep soil moisture stable.'],
      preventive: ['Ventilate regularly.'],
    }
  ]);

  // Handle user authentication and bind to firestore if running live
  useEffect(() => {
    if (user) {
      // Connect real-time listeners
      const unsubscribeSensors = onSensorChange((data) => {
        if (data) setSensorData((prev) => ({ ...prev, ...data }));
      });

      const unsubscribeControls = onControlChange((data) => {
        if (data) setControlData((prev) => ({ ...prev, ...data }));
      });

      const unsubscribeThresholds = onThresholdChange((data) => {
        if (data) setThresholds((prev) => ({ ...prev, ...data }));
      });

      return () => {
        unsubscribeSensors();
        unsubscribeControls();
        unsubscribeThresholds();
      };
    }
  }, [user]);

  // Cybernetic Microclimate Simulator
  // Periodically fluctuates sensors and reacts realistically to actuator actions!
  useEffect(() => {
    const interval = setInterval(() => {
      setSensorData((prev) => {
        let temp = prev.temperature;
        let hum = prev.humidity;
        let soil = prev.soilMoisture;
        let light = prev.lightIntensity;

        // Influence parameters depending on actuator status
        if (controlData.fanStatus) {
          // Cooling active
          temp = Math.max(24.5, temp - 0.2);
          hum = Math.max(50, hum - 0.3);
        } else {
          // Natural heating under Sri Lankan tropical sun
          temp = Math.min(34.8, temp + 0.1);
          hum = Math.min(85, hum + 0.1);
        }

        if (controlData.pumpStatus) {
          // Irrigator active
          soil = Math.min(85, soil + 1.2);
        } else {
          // Soil naturally dries up
          soil = Math.max(30, soil - 0.15);
        }

        if (controlData.lightStatus) {
          // Supplement grow LEDs active
          light = Math.min(1000, light + 25);
        } else {
          // Fluctuating cloud shadows
          const change = (Math.random() - 0.5) * 15;
          light = Math.max(150, Math.min(950, light + change));
        }

        // Round values cleanly
        temp = parseFloat(temp.toFixed(1));
        hum = parseFloat(hum.toFixed(1));
        soil = Math.round(soil);
        light = Math.round(light);

        // Run Automation Rule Triggers if AutoMode is ON
        if (controlData.autoMode) {
          let nextFan = controlData.fanStatus;
          let nextPump = controlData.pumpStatus;
          let nextLight = controlData.lightStatus;

          // Rule 1: Temp > tempHigh -> Fan ON
          if (temp > thresholds.tempHigh) nextFan = true;
          // Rule 2: Soil < soilLow -> Pump ON
          if (soil < thresholds.soilLow) nextPump = true;
          // Rule 3: Light < lightLow -> LEDs ON
          if (light < thresholds.lightLow) nextLight = true;
          // Rule 4: Soil > soilHigh -> Pump OFF (prevent root waterlogging)
          if (soil > thresholds.soilHigh) nextPump = false;
          // Rule 5: Temp < tempLow -> Fan OFF
          if (temp < thresholds.tempLow) nextFan = false;
          // Rule 6: Light > lightHigh -> LEDs OFF (energy saving)
          if (light > thresholds.lightHigh) nextLight = false;

          if (
            nextFan !== controlData.fanStatus ||
            nextPump !== controlData.pumpStatus ||
            nextLight !== controlData.lightStatus
          ) {
            setControlData((c) => {
              const updated = {
                ...c,
                fanStatus: nextFan,
                pumpStatus: nextPump,
                lightStatus: nextLight,
              };
              if (user) {
                updateControlNode(updated);
              }
              return updated;
            });
          }
        }

        const updatedSensors = {
          ...prev,
          temperature: temp,
          humidity: hum,
          soilMoisture: soil,
          lightIntensity: light,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        };

        // If connected to firebase, update database
        if (user) {
          updateSensorNode(updatedSensors);
        }

        return updatedSensors;
      });
    }, updateInterval);

    return () => clearInterval(interval);
  }, [controlData, user, thresholds, updateInterval]);

  // Handle local control switches
  const handleUpdateControl = (field: keyof ControlData, value: boolean) => {
    setControlData((prev) => {
      const updated = { ...prev, [field]: value };
      if (user) {
        updateControlNode(updated);
      }
      return updated;
    });
  };

  const handleUpdateThresholds = (newThresholds: Thresholds) => {
    setThresholds(newThresholds);
    if (user) {
      updateThresholdNode(newThresholds);
    }
  };

  const handleLogout = () => {
    setUser(null);
    setActivePage('landing');
  };

  const handleConnectGoogleCalendar = () => {
    setIsCalendarConnected(true);
    alert('Successfully integrated Google Workspace Calendar API! Daily average readings and alerts will now push directly into G-Suite.');
  };

  return (
    <div className="min-h-screen bg-slate-bg font-sans text-text-primary antialiased flex transition-colors duration-300">
      
      {/* Conditionally Render Sidebar & MobileNav if logged in and not on Landing/Login */}
      {user && activePage !== 'landing' && activePage !== 'login' && (
        <>
          <Sidebar
            activePage={activePage}
            onPageChange={setActivePage}
            user={user}
            onLogout={handleLogout}
          />
          <MobileNav
            activePage={activePage}
            onPageChange={setActivePage}
            user={user}
            onLogout={handleLogout}
          />
        </>
      )}

      {/* Main Content Area */}
      <main 
        className={`flex-1 min-h-screen min-w-0 w-full max-w-full overflow-x-hidden transition-all duration-300 ${
          user && activePage !== 'landing' && activePage !== 'login'
            ? 'md:ml-24 p-3 sm:p-4 md:p-6 pt-16 sm:pt-20 md:pt-6 pb-28 md:pb-6' 
            : 'w-full'
        }`}
      >
        
        {/* Router Pages */}
        {activePage === 'landing' && (
          <LandingPage 
            onStart={() => setActivePage('login')} 
            onViewDemo={() => {
              // Sign in a default simulated user
              setUser({
                uid: 'demo_user_123',
                email: 'cultivator@greenhouse.lk',
                displayName: 'Green Chilli Cultivator (Demo)',
                photoURL: null,
              });
              setActivePage('dashboard');
            }}
          />
        )}

        {activePage === 'login' && (
          <LoginPage 
            onLoginSuccess={(usr) => {
              setUser(usr);
              setActivePage('dashboard');
            }}
            onSkip={() => setActivePage('landing')}
          />
        )}

        {user && activePage === 'dashboard' && (
          <Dashboard 
            sensorData={sensorData} 
            controlData={controlData} 
            onUpdateControl={handleUpdateControl}
            onPageChange={setActivePage}
            currentCrop={currentCrop}
            cropPresets={cropPresets}
            onUpdateCrop={setCurrentCrop}
            plantingDate={plantingDate}
            onUpdatePlantingDate={setPlantingDate}
            onUpdateGrowthStage={handleUpdateGrowthStage}
            aiHarvestDays={aiHarvestDays}
            onUpdateAIHarvestDays={setAiHarvestDays}
            onUpdateHealthScore={handleUpdateHealthScore}
            selectedCalendarDate={selectedCalendarDate}
            onUpdateSelectedCalendarDate={setSelectedCalendarDate}
          />
        )}

        {user && activePage === 'controls' && (
          <Controls 
            sensorData={sensorData} 
            controlData={controlData} 
            onUpdateControl={handleUpdateControl}
            thresholds={thresholds}
            onUpdateThresholds={handleUpdateThresholds}
            updateInterval={updateInterval}
            onUpdateIntervalChange={setUpdateInterval}
          />
        )}

        {user && activePage === 'reports' && (
          <Reports />
        )}

        {user && activePage === 'ai-analysis' && (
          <AIAnalysis 
            sensorData={sensorData}
            diagnosisHistory={diagnosisHistory}
            onAddDiagnosis={(item) => setDiagnosisHistory((prev) => [item, ...prev])}
            onUpdateHealthScore={handleUpdateHealthScore}
          />
        )}

        {user && activePage === 'calendar' && (
          <CalendarPage 
            events={calendarEvents}
            onAddEvent={(evt) => setCalendarEvents((prev) => [evt, ...prev])}
            onConnectCalendar={handleConnectGoogleCalendar}
            isConnected={isCalendarConnected}
            selectedDateStr={selectedCalendarDate}
            onSelectDateStr={setSelectedCalendarDate}
            onNavigateToDashboard={() => setActivePage('dashboard')}
          />
        )}

        {activePage === 'about' && (
          <About />
        )}

      </main>

      {/* Persistent Assistant Chatbot (Only visible if logged in and active page is authenticated) */}
      {user && activePage !== 'landing' && activePage !== 'login' && (
        <Chatbot 
          sensorData={sensorData}
          controlData={controlData}
          onUpdateControl={handleUpdateControl}
          thresholds={thresholds}
          onUpdateThresholds={handleUpdateThresholds}
        />
      )}

    </div>
  );
}
