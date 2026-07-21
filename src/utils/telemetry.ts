export interface DailyAverages {
  dateStr: string;
  temp: string;
  tempRaw: number;
  humidity: string;
  humidityRaw: number;
  soil: string;
  soilRaw: number;
  light: string;
  lightRaw: number;
}

export function getDailyAveragesForDate(dateStr: string): DailyAverages {
  const parts = dateStr.split('-');
  const dateSeed = parts.reduce((acc, val) => acc + (parseInt(val, 10) || 0), 0);
  
  const avgTemp = parseFloat((26.0 + (dateSeed % 5) * 0.8).toFixed(1));
  const avgHumidity = parseFloat((58.0 + (dateSeed % 8) * 1.2).toFixed(1));
  const avgSoil = parseFloat((50.0 + (dateSeed % 6) * 1.5).toFixed(1));
  const avgLight = Math.round(400 + (dateSeed % 12) * 25);

  return {
    dateStr,
    temp: `${avgTemp}°C`,
    tempRaw: avgTemp,
    humidity: `${avgHumidity}%`,
    humidityRaw: avgHumidity,
    soil: `${avgSoil}%`,
    soilRaw: avgSoil,
    light: `${avgLight} lx`,
    lightRaw: avgLight,
  };
}
