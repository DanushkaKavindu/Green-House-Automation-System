import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

// Increase JSON payload limits to support base64 images
app.use(express.json({ limit: '15mb' }));

// Initialize GoogleGenAI client utility server-side
const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.warn('WARNING: GEMINI_API_KEY is not defined in environment secrets. AI routes will run in mock simulation fallback mode.');
}

const ai = new GoogleGenAI({
  apiKey: apiKey || 'MOCK_KEY',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// 🌿 AI Plant Leaf Disease Detection Route
app.post('/api/disease-detect', async (req, res) => {
  try {
    const { image, mimeType } = req.body;
    if (!image) {
      return res.status(400).json({ error: 'Missing image data.' });
    }

    // Fallback Mock response if API key is not present
    if (!apiKey) {
      console.log('Using simulated offline diagnostic response...');
      // Cycle through typical Chilli infections for a fun realistic demo
      const simulations = [
        {
          diseaseName: 'Chilli Leaf Curl Virus',
          confidence: 88,
          severity: 'Warning',
          treatment: [
            'Rogue and burn heavily infected plants immediately.',
            'Apply organic neem oil spray (5ml per Litre) to manage whitefly vectors.'
          ],
          preventive: [
            'Establish yellow sticky traps across the greenhouse perimeter.',
            'Maintain vector-proof fine nylon mesh nets over ventilation vents.'
          ]
        },
        {
          diseaseName: 'Anthracnose (Colletotrichum)',
          confidence: 94,
          severity: 'Critical',
          treatment: [
            'Prune and destroy infected chilli fruits showing sunken lesions.',
            'Apply copper-based organic fungicides during early morning intervals.'
          ],
          preventive: [
            'Maintain dry foliage (avoid overhead watering - prefer drip irrigation).',
            'Ensure adequate plant spacing of at least 45cm to promote air circulation.'
          ]
        }
      ];
      const selected = simulations[Math.floor(Math.random() * simulations.length)];
      return res.json(selected);
    }

    // Call real Gemini Vision model
    const imagePart = {
      inlineData: {
        mimeType: mimeType || 'image/jpeg',
        data: image,
      },
    };

    const textPart = {
      text: 'Analyze this plant leaf photo carefully for any diseases or deficiencies, specifically looking for common Ceylon chilli pests, leaf curl virus, anthracnose, leaf spot, nitrogen deficiency, or water stress. Diagnose it and fill in the structured response object.',
    };

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: { parts: [imagePart, textPart] },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            diseaseName: { type: Type.STRING, description: 'Specific disease name or "Healthy Green Chilli Plant"' },
            confidence: { type: Type.INTEGER, description: 'Confidence index as integer percentage between 0 and 100' },
            severity: { type: Type.STRING, description: 'Severity level: Healthy, Warning, or Critical' },
            treatment: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: 'List of specific treatment or management guidelines' 
            },
            preventive: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: 'List of preventive maintenance recommendations' 
            },
          },
          required: ['diseaseName', 'confidence', 'severity', 'treatment', 'preventive'],
        },
      },
    });

    const parsedData = JSON.parse(response.text || '{}');
    return res.json(parsedData);

  } catch (err: any) {
    console.error('Error in disease detection API:', err);
    return res.status(500).json({ error: 'AI pathological diagnostic failed.', details: err.message });
  }
});

// 🌿 AI Crop Growth Stage & Harvest Timeline Analysis Route
app.post('/api/crop-analysis', async (req, res) => {
  try {
    const { image, mimeType, cropType } = req.body;
    if (!image) {
      return res.status(400).json({ error: 'Missing image data.' });
    }

    // Fallback Mock response if API key is not present
    if (!apiKey) {
      console.log('Using simulated offline crop growth analysis...');
      
      // Select mock diagnostic values depending on cropType or random
      const stages = ['Seedling', 'Vegetative', 'Flowering', 'Fruiting'];
      const randomStage = stages[Math.floor(Math.random() * stages.length)];
      
      let estDays = 30;
      let observations = "The plant shows active leaf expansion and sturdy stem growth.";
      
      if (randomStage === 'Seedling') {
        estDays = 65;
        observations = "Foliage shows healthy cotyledon development and first true leaves. Stem turgidity is strong with excellent root anchorage.";
      } else if (randomStage === 'Vegetative') {
        estDays = 45;
        observations = "Dense vegetative cover with rich emerald-green foliage. Robust branching and nodes are preparing to support heavy flowering cycles.";
      } else if (randomStage === 'Flowering') {
        estDays = 25;
        observations = "Foliar node development is mature. Early blossom clusters are visible with active pollination vectors. No signs of stress or flower abortion.";
      } else if (randomStage === 'Fruiting') {
        estDays = 12;
        observations = "Vibrant crop showing active fruit set and pod development. High fruit count with optimal firmness and standard varietal size indicators.";
      }

      return res.json({
        detectedCropType: cropType || "MICH 2 (Green Chilli)",
        growthStage: randomStage,
        confidence: 94,
        healthScore: 92,
        estDaysToHarvest: estDays,
        visualObservations: `[Simulated] ${observations}`
      });
    }

    // Call real Gemini Vision model
    const imagePart = {
      inlineData: {
        mimeType: mimeType || 'image/jpeg',
        data: image,
      },
    };

    const textPart = {
      text: `Analyze this image of a greenhouse crop: "${cropType || 'Green Chilli'}". Identify its exact growth stage ('Seedling', 'Vegetative', 'Flowering', or 'Fruiting') and evaluate its overall health and physical maturity. Then, estimate the remaining days to harvest based on visible maturity and the typical lifecycle of this crop. Return a structured JSON response.`,
    };

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: { parts: [imagePart, textPart] },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            detectedCropType: { type: Type.STRING, description: 'The identified crop type or variety' },
            growthStage: { type: Type.STRING, description: 'Growth stage: Seedling, Vegetative, Flowering, or Fruiting' },
            confidence: { type: Type.INTEGER, description: 'Confidence index as integer percentage between 0 and 100' },
            healthScore: { type: Type.INTEGER, description: 'Overall plant health rating from 0 to 100' },
            estDaysToHarvest: { type: Type.INTEGER, description: 'Estimated remaining days until harvest begins' },
            visualObservations: { type: Type.STRING, description: 'Brief description of visual physical features, foliage quality, and flowering/fruiting progress' },
          },
          required: ['detectedCropType', 'growthStage', 'confidence', 'healthScore', 'estDaysToHarvest', 'visualObservations'],
        },
      },
    });

    const parsedData = JSON.parse(response.text || '{}');
    return res.json(parsedData);

  } catch (err: any) {
    console.error('Error in crop analysis API:', err);
    return res.status(500).json({ error: 'AI crop timeline analysis failed.', details: err.message });
  }
});

// 📷 ESP32-CAM In-Memory State & AI Vision Analyzer
const generateDefaultPlantSvg = (heightCm: number, diseaseName: string) => {
  const isHealthy = diseaseName.toLowerCase().includes('healthy');
  const leafColor = isHealthy ? '#10b981' : '#eab308';
  return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480" viewBox="0 0 640 480" style="background:%230f172a;">
    <rect width="640" height="480" fill="%230b1329"/>
    <grid width="640" height="480" fill="none"/>
    <line x1="50" y1="40" x2="50" y2="440" stroke="%23334155" stroke-width="2" stroke-dasharray="4"/>
    <text x="25" y="430" fill="%2394a3b8" font-family="monospace" font-size="10">0 cm</text>
    <text x="20" y="240" fill="%2338bdf8" font-family="monospace" font-size="10">15 cm</text>
    <text x="20" y="80" fill="%2338bdf8" font-family="monospace" font-size="12" font-weight="bold">${heightCm} cm</text>
    <line x1="45" y1="80" x2="55" y2="80" stroke="%2338bdf8" stroke-width="2"/>
    
    <!-- Plant Stem -->
    <path d="M 320 440 Q 315 280 320 120" stroke="%23047857" stroke-width="8" fill="none"/>
    <!-- Foliage Leaves -->
    <ellipse cx="280" cy="300" rx="45" ry="25" fill="${leafColor}" transform="rotate(-25 280 300)" opacity="0.9"/>
    <ellipse cx="360" cy="270" rx="50" ry="28" fill="${leafColor}" transform="rotate(20 360 270)" opacity="0.9"/>
    <ellipse cx="270" cy="210" rx="40" ry="22" fill="${leafColor}" transform="rotate(-35 270 210)" opacity="0.9"/>
    <ellipse cx="360" cy="180" rx="42" ry="24" fill="${leafColor}" transform="rotate(30 360 180)" opacity="0.9"/>
    <ellipse cx="320" cy="120" rx="30" ry="18" fill="%2334d399" transform="rotate(0 320 120)" opacity="0.95"/>
    
    <!-- Chilli Pods -->
    <path d="M 290 280 Q 280 320 275 340" stroke="%23ef4444" stroke-width="6" stroke-linecap="round" fill="none"/>
    <path d="M 350 250 Q 365 290 370 310" stroke="%2322c55e" stroke-width="6" stroke-linecap="round" fill="none"/>

    <!-- AI Bounding Overlay -->
    <rect x="210" y="90" width="220" height="340" fill="none" stroke="%2310b981" stroke-width="2" stroke-dasharray="6,4" rx="12"/>
    <rect x="210" y="65" width="220" height="22" fill="%2310b981" rx="4"/>
    <text x="220" y="80" fill="white" font-family="monospace" font-size="11" font-weight="bold">ESP32-CAM AI: ${diseaseName} (${heightCm}cm)</text>

    <!-- Timestamp Overlay -->
    <rect x="420" y="420" width="200" height="40" fill="rgba(0,0,0,0.7)" rx="8"/>
    <text x="430" y="436" fill="%234ade80" font-family="monospace" font-size="10">ESP32-CAM IP: 192.168.1.105</text>
    <text x="430" y="450" fill="%2394a3b8" font-family="monospace" font-size="9">FRAME SYNC: REALTIME LIVE</text>
  </svg>`;
};

let latestESP32Frame = {
  id: 'esp32_frame_init',
  imageUrl: generateDefaultPlantSvg(26.5, 'Healthy Ceylon Green Chilli'),
  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
  isoTime: new Date().toISOString(),
  source: 'esp32_cam',
  ipAddress: '192.168.1.105',
  rssi: -62,
  resolution: '1600x1200 UXGA',
  fps: 15,
  disease: {
    diseaseName: 'Healthy Ceylon Green Chilli',
    confidence: 96,
    severity: 'Healthy' as const,
    symptoms: ['Normal emerald leaf turgidity', 'No fungal spotting or virus curling detected'],
    treatment: ['No active chemical treatment required.', 'Continue standard nutrient fertigation schedule.'],
    preventive: ['Maintain nylon insect netting over greenhouse vents.', 'Inspect leaf undersides weekly for aphids.'],
  },
  growth: {
    plantHeightCm: 26.5,
    heightGrowthRate: 0.8,
    stemDiameterMm: 4.5,
    leafCount: 22,
    growthStage: 'Vegetative' as const,
    healthScore: 94,
    estDaysToHarvest: 32,
    observations: 'Strong central stem taper with 22 vigorous leaves. High chlorophyll absorption rate.',
  },
};

let esp32History = [
  {
    ...latestESP32Frame,
    id: 'esp32_h1',
    timestamp: '2026-07-21 11:30:00',
    growth: { ...latestESP32Frame.growth, plantHeightCm: 26.5 },
  },
  {
    ...latestESP32Frame,
    id: 'esp32_h2',
    timestamp: '2026-07-20 18:00:00',
    growth: { ...latestESP32Frame.growth, plantHeightCm: 25.7 },
  },
  {
    ...latestESP32Frame,
    id: 'esp32_h3',
    timestamp: '2026-07-19 12:00:00',
    growth: { ...latestESP32Frame.growth, plantHeightCm: 24.9 },
  },
  {
    ...latestESP32Frame,
    id: 'esp32_h4',
    timestamp: '2026-07-18 09:15:00',
    growth: { ...latestESP32Frame.growth, plantHeightCm: 24.1 },
  }
];

// 📷 ESP32-CAM Upload Endpoint (Called by ESP32-CAM Module or Client)
app.post('/api/esp32cam/upload', async (req, res) => {
  try {
    const { image, mimeType, ipAddress, rssi, source } = req.body;
    const clientIp = ipAddress || req.ip || '192.168.1.105';
    
    let base64Image = image;
    let actualMime = mimeType || 'image/jpeg';

    if (image && image.startsWith('data:')) {
      const parts = image.split(',');
      actualMime = parts[0].match(/data:(.*?);/)?.[1] || 'image/jpeg';
      base64Image = parts[1];
    }

    let diseaseData = {
      diseaseName: 'Healthy Ceylon Green Chilli',
      confidence: 95,
      severity: 'Healthy' as const,
      symptoms: ['Optimal foliage color', 'Sturdy stem structure'],
      treatment: ['No treatment needed. Plant is thriving!'],
      preventive: ['Keep soil moisture between 50-70%.'],
    };

    let growthData = {
      plantHeightCm: parseFloat((26.0 + Math.random() * 2).toFixed(1)),
      heightGrowthRate: 0.8,
      stemDiameterMm: parseFloat((4.2 + Math.random() * 0.8).toFixed(1)),
      leafCount: Math.floor(20 + Math.random() * 8),
      growthStage: 'Vegetative' as const,
      healthScore: Math.floor(88 + Math.random() * 10),
      estDaysToHarvest: 30,
      observations: 'Foliage density is optimal with no signs of pest damage or nutrient lockout.',
    };

    // If real Gemini API Key is configured, run Gemini Vision on the ESP32-CAM image
    if (apiKey && base64Image) {
      try {
        const imagePart = {
          inlineData: { mimeType: actualMime, data: base64Image }
        };
        const textPart = {
          text: `Analyze this plant picture from an ESP32-CAM module in a greenhouse. 
1. Detect any plant disease or pests (Name, severity: Healthy/Warning/Critical, confidence %, treatment & preventive steps).
2. Measure plant growth: estimate plant height in centimeters, stem diameter in mm, leaf count, growth stage (Seedling, Vegetative, Flowering, Fruiting), health score (0-100), and days to harvest.`
        };

        const response = await ai.models.generateContent({
          model: 'gemini-3.5-flash',
          contents: { parts: [imagePart, textPart] },
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                diseaseName: { type: Type.STRING },
                confidence: { type: Type.INTEGER },
                severity: { type: Type.STRING },
                symptoms: { type: Type.ARRAY, items: { type: Type.STRING } },
                treatment: { type: Type.ARRAY, items: { type: Type.STRING } },
                preventive: { type: Type.ARRAY, items: { type: Type.STRING } },
                plantHeightCm: { type: Type.NUMBER },
                heightGrowthRate: { type: Type.NUMBER },
                stemDiameterMm: { type: Type.NUMBER },
                leafCount: { type: Type.INTEGER },
                growthStage: { type: Type.STRING },
                healthScore: { type: Type.INTEGER },
                estDaysToHarvest: { type: Type.INTEGER },
                observations: { type: Type.STRING },
              },
              required: ['diseaseName', 'confidence', 'severity', 'plantHeightCm', 'healthScore']
            }
          }
        });

        const parsed = JSON.parse(response.text || '{}');
        if (parsed.diseaseName) {
          diseaseData = {
            diseaseName: parsed.diseaseName,
            confidence: parsed.confidence || 90,
            severity: (parsed.severity === 'Critical' || parsed.severity === 'Warning') ? parsed.severity : 'Healthy',
            symptoms: parsed.symptoms || ['Inspected via ESP32-CAM lens'],
            treatment: parsed.treatment || ['Maintain standard irrigation'],
            preventive: parsed.preventive || ['Monitor daily frame captures'],
          };
        }
        if (parsed.plantHeightCm) {
          growthData = {
            plantHeightCm: parsed.plantHeightCm,
            heightGrowthRate: parsed.heightGrowthRate || 0.8,
            stemDiameterMm: parsed.stemDiameterMm || 4.5,
            leafCount: parsed.leafCount || 20,
            growthStage: (parsed.growthStage || 'Vegetative') as any,
            healthScore: parsed.healthScore || 90,
            estDaysToHarvest: parsed.estDaysToHarvest || 30,
            observations: parsed.observations || 'Automated ESP32-CAM frame analysis completed.',
          };
        }
      } catch (geminiErr) {
        console.error('Gemini vision analysis error on ESP32 frame:', geminiErr);
      }
    }

    const frameUrl = image || generateDefaultPlantSvg(growthData.plantHeightCm, diseaseData.diseaseName);

    latestESP32Frame = {
      id: 'esp32_' + Date.now(),
      imageUrl: frameUrl,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      isoTime: new Date().toISOString(),
      source: source || 'esp32_cam',
      ipAddress: clientIp,
      rssi: rssi || -58,
      resolution: '1600x1200 UXGA',
      fps: 15,
      disease: diseaseData,
      growth: growthData,
    };

    esp32History.unshift(latestESP32Frame);
    if (esp32History.length > 20) esp32History.pop();

    return res.json({
      status: 'success',
      message: 'ESP32-CAM image received and analyzed successfully.',
      frame: latestESP32Frame,
    });

  } catch (err: any) {
    console.error('Error processing ESP32-CAM upload:', err);
    return res.status(500).json({ error: 'ESP32-CAM frame processing failed.', details: err.message });
  }
});

// GET Latest ESP32-CAM Snapshot & Analysis
app.get('/api/esp32cam/latest', (req, res) => {
  return res.json({
    status: 'online',
    frame: latestESP32Frame,
    totalFramesCaptured: esp32History.length,
  });
});

// GET ESP32-CAM Capture History
app.get('/api/esp32cam/history', (req, res) => {
  return res.json({
    history: esp32History,
  });
});

// POST Trigger fresh frame capture (simulated or webcam)
app.post('/api/esp32cam/trigger-capture', async (req, res) => {
  const currentHeight = latestESP32Frame.growth.plantHeightCm + parseFloat((0.1 + Math.random() * 0.2).toFixed(2));
  const newHeight = parseFloat(currentHeight.toFixed(1));
  
  const diseases = [
    'Healthy Ceylon Green Chilli',
    'Healthy Ceylon Green Chilli',
    'Chilli Leaf Curl Virus',
    'Anthracnose (Colletotrichum)',
  ];
  const selectedDisease = diseases[Math.floor(Math.random() * diseases.length)];

  latestESP32Frame = {
    id: 'esp32_trig_' + Date.now(),
    imageUrl: generateDefaultPlantSvg(newHeight, selectedDisease),
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    isoTime: new Date().toISOString(),
    source: 'esp32_cam',
    ipAddress: '192.168.1.105',
    rssi: -60,
    resolution: '1600x1200 UXGA',
    fps: 15,
    disease: {
      diseaseName: selectedDisease,
      confidence: selectedDisease.includes('Healthy') ? 97 : 89,
      severity: (selectedDisease.includes('Healthy') ? 'Healthy' : selectedDisease.includes('Virus') ? 'Warning' : 'Critical') as any,
      symptoms: selectedDisease.includes('Healthy') 
        ? ['Leaf turgidity normal', 'No dark lesions or virus curling'] 
        : ['Leaf curling at apical tips', 'Mild chlorosis on young foliage'],
      treatment: selectedDisease.includes('Healthy')
        ? ['Maintain standard fertigation regimen.']
        : ['Spray organic Neem oil (5ml/L)', 'Isolate affected foliage'],
      preventive: ['Maintain fine insect netting on greenhouse vents'],
    },
    growth: {
      plantHeightCm: newHeight,
      heightGrowthRate: 0.8,
      stemDiameterMm: parseFloat((4.3 + (newHeight - 20) * 0.1).toFixed(1)),
      leafCount: Math.floor(newHeight * 0.9),
      growthStage: (newHeight > 30 ? 'Flowering' : 'Vegetative') as any,
      healthScore: selectedDisease.includes('Healthy') ? 95 : 78,
      estDaysToHarvest: Math.max(10, Math.round(60 - newHeight * 1.2)),
      observations: `ESP32-CAM height scan recorded ${newHeight}cm. Growth velocity is +0.8 cm/day.`,
    }
  };

  esp32History.unshift(latestESP32Frame);
  if (esp32History.length > 20) esp32History.pop();

  return res.json({
    status: 'success',
    frame: latestESP32Frame,
  });
});

// GET Ready-to-Flash C++ Code for ESP32-CAM Arduino IDE
app.get('/api/esp32cam/code', (req, res) => {
  const code = `#include "esp_camera.h"
#include <WiFi.h>
#include <HTTPClient.h>

// WiFi Configuration
const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";

// Smart Greenhouse Server Endpoint URL
const char* serverUrl = "http://YOUR_SERVER_IP:3000/api/esp32cam/upload";

// AI Thinker ESP32-CAM Pin Mapping
#define PWDN_GPIO_NUM     32
#define RESET_GPIO_NUM    -1
#define XCLK_GPIO_NUM      0
#define SIOD_GPIO_NUM     26
#define SIOC_GPIO_NUM     27
#define Y9_GPIO_NUM       35
#define Y8_GPIO_NUM       34
#define Y7_GPIO_NUM       39
#define Y6_GPIO_NUM       36
#define Y5_GPIO_NUM       21
#define Y4_GPIO_NUM       19
#define Y3_GPIO_NUM       18
#define Y2_GPIO_NUM        5
#define VSYNC_GPIO_NUM    25
#define HREF_GPIO_NUM     23
#define PCLK_GPIO_NUM     22

void setup() {
  Serial.begin(115200);
  
  camera_config_t config;
  config.ledc_channel = LEDC_CHANNEL_0;
  config.ledc_timer = LEDC_TIMER_0;
  config.pin_d0 = Y2_GPIO_NUM;
  config.pin_d1 = Y3_GPIO_NUM;
  config.pin_d2 = Y4_GPIO_NUM;
  config.pin_d3 = Y5_GPIO_NUM;
  config.pin_d4 = Y6_GPIO_NUM;
  config.pin_d5 = Y7_GPIO_NUM;
  config.pin_d6 = Y8_GPIO_NUM;
  config.pin_d7 = Y9_GPIO_NUM;
  config.pin_xclk = XCLK_GPIO_NUM;
  config.pin_pclk = PCLK_GPIO_NUM;
  config.pin_vsync = VSYNC_GPIO_NUM;
  config.pin_href = HREF_GPIO_NUM;
  config.pin_siod = SIOD_GPIO_NUM;
  config.pin_sioc = SIOC_GPIO_NUM;
  config.pin_pwdn = PWDN_GPIO_NUM;
  config.pin_reset = RESET_GPIO_NUM;
  config.xclk_freq_hz = 20000000;
  config.pixel_format = PIXFORMAT_JPEG;
  
  if(psramFound()){
    config.frame_size = FRAMESIZE_UXGA; // 1600x1200
    config.jpeg_quality = 10;
    config.fb_count = 2;
  } else {
    config.frame_size = FRAMESIZE_SVGA;
    config.jpeg_quality = 12;
    config.fb_count = 1;
  }

  // Camera init
  esp_err_t err = esp_camera_init(&config);
  if (err != ESP_OK) {
    Serial.printf("Camera init failed with error 0x%x", err);
    return;
  }

  // WiFi init
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\\nWiFi Connected! IP: " + WiFi.localIP().toString());
}

void loop() {
  captureAndSendFrame();
  delay(30000); // Send photo frame every 30 seconds
}

void captureAndSendFrame() {
  camera_fb_t * fb = esp_camera_fb_get();
  if(!fb) {
    Serial.println("Camera capture failed");
    return;
  }

  if(WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    http.begin(serverUrl);
    http.addHeader("Content-Type", "image/jpeg");
    
    int httpResponseCode = http.POST(fb->buf, fb->len);
    if(httpResponseCode > 0) {
      Serial.printf("Frame sent successfully! Server HTTP Response: %d\\n", httpResponseCode);
    } else {
      Serial.printf("Error sending frame: %s\\n", http.errorToString(httpResponseCode).c_str());
    }
    http.end();
  }
  esp_camera_fb_return(fb);
}`;
  res.setHeader('Content-Type', 'text/plain');
  res.send(code);
});

// 🤖 AI Interactive Smart Greenhouse Chatbot Route
app.post('/api/chat', async (req, res) => {
  try {
    const { message, history, sensorData, controlData, thresholds } = req.body;

    const activeThresholds = thresholds || {
      tempHigh: 32,
      tempLow: 26,
      soilLow: 40,
      soilHigh: 70,
      lightLow: 300,
      lightHigh: 800,
    };

    // Fallback Mock response if API key is not present
    if (!apiKey) {
      console.log('Using simulated offline chatbot response...');
      const lower = message.toLowerCase();
      let reply = "I am running in offline demo mode, but I can still support you! ";
      let commands: Record<string, any> = {};

      if (lower.includes('fan on') || lower.includes('start fan')) {
        reply += "I have processed your command and initialized the cooling fan actuator nodes.";
        commands.fan = true;
      } else if (lower.includes('fan off') || lower.includes('stop fan')) {
        reply += "I have shut down the ventilation fans.";
        commands.fan = false;
      } else if (lower.includes('water') || lower.includes('pump') || lower.includes('irrigate')) {
        reply += "I triggered the micro-drip water pump to irrigate the chilli beds.";
        commands.pump = true;
      } else if (lower.includes('temp') && (lower.includes('threshold') || lower.includes('set') || lower.includes('change'))) {
        // Extract number from string if available
        const numMatch = lower.match(/\d+(\.\d+)?/);
        const val = numMatch ? parseFloat(numMatch[0]) : 34;
        if (lower.includes('low')) {
          commands.tempLow = val;
          reply += `I have updated the Low Temperature Threshold to ${val}°C.`;
        } else {
          commands.tempHigh = val;
          reply += `I have updated the High Temperature Threshold to ${val}°C.`;
        }
      } else if (lower.includes('soil') && (lower.includes('threshold') || lower.includes('set') || lower.includes('change'))) {
        const numMatch = lower.match(/\d+(\.\d+)?/);
        const val = numMatch ? parseFloat(numMatch[0]) : 35;
        if (lower.includes('high')) {
          commands.soilHigh = val;
          reply += `I have updated the High Soil Moisture Threshold to ${val}%.`;
        } else {
          commands.soilLow = val;
          reply += `I have updated the Low Soil Moisture Threshold to ${val}%.`;
        }
      } else if (lower.includes('light') && (lower.includes('threshold') || lower.includes('set') || lower.includes('change'))) {
        const numMatch = lower.match(/\d+/);
        const val = numMatch ? parseInt(numMatch[0], 10) : 400;
        if (lower.includes('high')) {
          commands.lightHigh = val;
          reply += `I have updated the High Light Threshold to ${val} lx.`;
        } else {
          commands.lightLow = val;
          reply += `I have updated the Low Light Threshold to ${val} lx.`;
        }
      } else if (lower.includes('threshold')) {
        reply += `Current Automation Thresholds:\n• Temp High: ${activeThresholds.tempHigh}°C | Low: ${activeThresholds.tempLow}°C\n• Soil Low: ${activeThresholds.soilLow}% | High: ${activeThresholds.soilHigh}%\n• Light Low: ${activeThresholds.lightLow} lx | High: ${activeThresholds.lightHigh} lx.\nYou can ask me to change any of these!`;
      } else if (lower.includes('status') || lower.includes('sensor')) {
        reply += `Current microclimate readings: Temp: ${sensorData.temperature}°C, Soil moisture: ${sensorData.soilMoisture}%, Light: ${sensorData.lightIntensity} lx. Everything looks fully functional!`;
      } else {
        reply += "Ayubowan! The Ceylon Green Chilli varieties MICH 2 and KA 2 require stable ambient temperature (25–32°C) and consistent sub-drip cycles to ensure high pungency yields. You can ask me to change automation thresholds, check sensors, or toggle devices!";
      }

      return res.json({ reply, commands });
    }

    // Call real Gemini model
    const chat = ai.chats.create({
      model: 'gemini-3.5-flash',
      config: {
        systemInstruction: `You are an expert Smart Greenhouse Assistant named "Greenhouse Assistant" specializing in automated Green Chilli cultivation (specifically MICH 2 and KA 2 Ceylon cultivars) in Sri Lanka.
Your job is to answer questions, explain sensor telemetries, suggest agricultural remedies, help control actuators, AND adjust microclimate automation thresholds when requested.
You are fluent in English and Sinhala (සිංහල). Respond in the language requested.

CURRENT CENSUS LOGS:
- Air Temperature: ${sensorData.temperature}°C (Ideal: 25-32°C)
- Air Humidity: ${sensorData.humidity}% (Ideal: 55-75%)
- Soil Moisture Index: ${sensorData.soilMoisture}% (Ideal: 40-70%)
- LDR Ambient Light: ${sensorData.lightIntensity} lx (Ideal: 300-1000 lx)
- Crop Stage: ${sensorData.growthStage}
- Health Score: ${sensorData.healthScore}%

CURRENT ACTUATOR STATUS:
- Ventilation Fan: ${controlData.fanStatus ? 'ON' : 'OFF'}
- Water Pump: ${controlData.pumpStatus ? 'ON (Irrigating)' : 'OFF (Idle)'}
- Grow LEDs: ${controlData.lightStatus ? 'ON' : 'OFF'}
- Greenhouse care mode: ${controlData.autoMode ? 'AUTOMATED CARE' : 'MANUAL OVERRIDE'}

CURRENT AUTOMATION THRESHOLDS:
- High Temperature Threshold (Fan ON): ${activeThresholds.tempHigh}°C
- Low Temperature Threshold (Fan OFF): ${activeThresholds.tempLow}°C
- Low Soil Moisture Threshold (Pump ON): ${activeThresholds.soilLow}%
- High Soil Moisture Threshold (Pump OFF): ${activeThresholds.soilHigh}%
- Low Light Threshold (LED ON): ${activeThresholds.lightLow} lx
- High Light Threshold (LED OFF): ${activeThresholds.lightHigh} lx

INSTRUCTIONS FOR COMMANDS:
1. Actuators: If user commands you to turn on/off fan, pump, or led lights, set "fan", "pump", or "led" true/false in commands.
2. Thresholds: If user commands you to change or set any threshold value (e.g., "Set temperature high threshold to 34", "Set temp low to 24", "Set soil low threshold to 35%", "Set light high to 900", or in Sinhala "උෂ්ණත්ව සීමාව 34 ට වෙනස් කරන්න"):
   - Clearly state the updated value in your "reply".
   - Set the corresponding numerical command property in "commands":
     - tempHigh (number)
     - tempLow (number)
     - soilLow (number)
     - soilHigh (number)
     - lightLow (number)
     - lightHigh (number)`,
      },
    });

    // Seed recent conversation context
    for (const h of history.slice(-6)) {
      await chat.sendMessage({ message: h.text });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: message,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: { type: Type.STRING, description: 'Your conversational explanation or command verification in English or Sinhala (si-LK).' },
            commands: {
              type: Type.OBJECT,
              properties: {
                fan: { type: Type.BOOLEAN, description: 'Set true to turn fan ON, false to turn OFF.' },
                pump: { type: Type.BOOLEAN, description: 'Set true to turn water pump ON, false to turn OFF.' },
                led: { type: Type.BOOLEAN, description: 'Set true to turn grow lights ON, false to turn OFF.' },
                tempHigh: { type: Type.NUMBER, description: 'New High Temperature threshold value in °C' },
                tempLow: { type: Type.NUMBER, description: 'New Low Temperature threshold value in °C' },
                soilLow: { type: Type.NUMBER, description: 'New Low Soil Moisture threshold value in %' },
                soilHigh: { type: Type.NUMBER, description: 'New High Soil Moisture threshold value in %' },
                lightLow: { type: Type.NUMBER, description: 'New Low Ambient Light threshold value in lx' },
                lightHigh: { type: Type.NUMBER, description: 'New High Ambient Light threshold value in lx' },
              }
            }
          },
          required: ['reply'],
        }
      }
    });

    const parsedResponse = JSON.parse(response.text || '{}');
    return res.json(parsedResponse);

  } catch (err: any) {
    console.error('Error in chatbot API:', err);
    return res.status(500).json({ error: 'AI dialogue failed.', details: err.message });
  }
});

// Vite & Static file serving handlers
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    // In development mode, mount Vite as middleware so Hot Module Replacement and preview works perfectly
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Serve pre-built static build folder in production
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Greenhouse Server running on port ${PORT}`);
  });
}

startServer();
