import { useState, useMemo } from 'react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid 
} from 'recharts';
import { 
  TrendingUp, 
  Thermometer, 
  Droplets, 
  Activity, 
  Lightbulb, 
  Download, 
  Printer, 
  Calendar as CalendarIcon, 
  Clock, 
  FileSpreadsheet,
  Check,
  ChevronDown
} from 'lucide-react';

export default function Reports() {
  const [activeTab, setActiveTab] = useState<'month' | 'week' | 'day' | 'custom'>('week');
  const [selectedCustomDate, setSelectedCustomDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [logFrequency, setLogFrequency] = useState<'minute' | 'hourly'>('hourly');
  const [showExportModal, setShowExportModal] = useState<boolean>(false);

  // Structured history data points
  const data24h = [
    { time: '00:00', temp: 24.0, humidity: 75.0, soil: 55.0, light: 0 },
    { time: '04:00', temp: 23.2, humidity: 78.4, soil: 54.2, light: 0 },
    { time: '08:00', temp: 27.5, humidity: 68.1, soil: 53.5, light: 340 },
    { time: '12:00', temp: 32.1, humidity: 55.2, soil: 51.0, light: 980 },
    { time: '16:00', temp: 29.4, humidity: 62.0, soil: 56.1, light: 450 },
    { time: '20:00', temp: 25.1, humidity: 72.3, soil: 55.2, light: 50 },
  ];

  const data7d = [
    { time: 'Mon', temp: 28.0, humidity: 65.0, soil: 56.0, light: 450 },
    { time: 'Tue', temp: 29.2, humidity: 62.0, soil: 54.0, light: 520 },
    { time: 'Wed', temp: 27.1, humidity: 68.0, soil: 55.0, light: 480 },
    { time: 'Thu', temp: 31.0, humidity: 58.0, soil: 52.0, light: 610 },
    { time: 'Fri', temp: 28.4, humidity: 64.0, soil: 58.0, light: 430 },
    { time: 'Sat', temp: 26.5, humidity: 70.0, soil: 59.0, light: 390 },
    { time: 'Sun', temp: 28.2, humidity: 63.0, soil: 55.0, light: 490 },
  ];

  const data30d = [
    { time: 'Week 1', temp: 27.5, humidity: 66.2, soil: 57.1, light: 420 },
    { time: 'Week 2', temp: 28.2, humidity: 64.0, soil: 55.4, light: 460 },
    { time: 'Week 3', temp: 29.1, humidity: 61.2, soil: 53.2, light: 510 },
    { time: 'Week 4', temp: 28.4, humidity: 64.0, soil: 54.5, light: 480 },
  ];

  // Dynamically generate minute-by-minute log packets for selected custom date
  const minuteLogs = useMemo(() => {
    const logs = [];
    const dateSeed = selectedCustomDate.split('-').reduce((acc, val) => acc + parseInt(val, 10), 0);
    const baseTemp = 26 + (dateSeed % 5);
    const baseHumidity = 60 + (dateSeed % 10);
    const baseSoil = 50 + (dateSeed % 8);
    
    // Generate 1,440 entries for 24h
    const step = logFrequency === 'minute' ? 1 : 60; // 1-min or 60-min
    for (let h = 0; h < 24; h++) {
      for (let m = 0; m < 60; m += step) {
        const hh = h.toString().padStart(2, '0');
        const mm = m.toString().padStart(2, '0');
        const timeStr = `${hh}:${mm}`;
        
        // Diurnal curve simulation
        const hourFactor = Math.sin(((h - 6) / 24) * 2 * Math.PI);
        const temp = parseFloat((baseTemp + hourFactor * 4 + (Math.sin(m) * 0.3)).toFixed(1));
        const humidity = parseFloat((baseHumidity - hourFactor * 9 + (Math.cos(m) * 0.5)).toFixed(1));
        const soil = parseFloat((baseSoil - (h * 0.08) + (Math.sin(m * 0.5) * 0.2)).toFixed(1));
        
        let light = 0;
        if (h >= 6 && h <= 18) {
          light = Math.round(Math.sin(((h - 6) / 12) * Math.PI) * 920 + (m % 10) * 4);
        }

        logs.push({
          time: timeStr,
          temp,
          humidity,
          soil,
          light
        });
      }
    }
    return logs;
  }, [selectedCustomDate, logFrequency]);

  const activeData = useMemo(() => {
    if (activeTab === 'day') return data24h;
    if (activeTab === 'week') return data7d;
    if (activeTab === 'month') return data30d;
    // custom
    return minuteLogs.filter((_, idx) => idx % (logFrequency === 'minute' ? 30 : 1) === 0);
  }, [activeTab, minuteLogs, logFrequency]);

  // Compute metric averages based on current active view
  const averages = useMemo(() => {
    const currentList = activeData;
    if (!currentList.length) return { temp: '28.4°C', humidity: '64.2%', soil: '54.8%', light: '480 lx' };

    const sumTemp = currentList.reduce((acc, cur) => acc + cur.temp, 0);
    const sumHum = currentList.reduce((acc, cur) => acc + cur.humidity, 0);
    const sumSoil = currentList.reduce((acc, cur) => acc + cur.soil, 0);
    const sumLight = currentList.reduce((acc, cur) => acc + cur.light, 0);
    const count = currentList.length;

    return {
      temp: `${(sumTemp / count).toFixed(1)}°C`,
      humidity: `${(sumHum / count).toFixed(1)}%`,
      soil: `${(sumSoil / count).toFixed(1)}%`,
      light: `${Math.round(sumLight / count)} lx`
    };
  }, [activeData]);

  // Helper for triggering browser CSV downloads
  const downloadCSV = (filename: string, headers: string[], rows: (string | number)[][]) => {
    const csvLines = [headers.join(','), ...rows.map(r => r.join(','))];
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Export handlers
  const handleExportDailyAverages = () => {
    const headers = ['Time', 'Temperature_C', 'Humidity_Pct', 'SoilMoisture_Pct', 'SolarLux'];
    const rows = data24h.map(d => [d.time, d.temp, d.humidity, d.soil, d.light]);
    downloadCSV(`Daily_Averages_Report_24H.csv`, headers, rows);
  };

  const handleExportWeeklyAverages = () => {
    const headers = ['Day', 'Avg_Temperature_C', 'Avg_Humidity_Pct', 'Avg_SoilMoisture_Pct', 'Avg_SolarLux'];
    const rows = data7d.map(d => [d.time, d.temp, d.humidity, d.soil, d.light]);
    downloadCSV(`Weekly_Averages_Report_7D.csv`, headers, rows);
  };

  const handleExportMonthlyAverages = () => {
    const headers = ['Week', 'Avg_Temperature_C', 'Avg_Humidity_Pct', 'Avg_SoilMoisture_Pct', 'Avg_SolarLux'];
    const rows = data30d.map(d => [d.time, d.temp, d.humidity, d.soil, d.light]);
    downloadCSV(`Monthly_Averages_Report_30D.csv`, headers, rows);
  };

  const handleExportMinuteByMinute = () => {
    const headers = ['Date', 'Timestamp', 'Air_Temp_C', 'Air_Humidity_Pct', 'Soil_Moisture_Pct', 'Light_Lux'];
    const rows = minuteLogs.map(l => [selectedCustomDate, l.time, l.temp, l.humidity, l.soil, l.light]);
    downloadCSV(`Minute_By_Minute_Telemetry_${selectedCustomDate}.csv`, headers, rows);
  };

  const handlePrintPDF = () => {
    window.print();
  };

  return (
    <div id="reports-container" className="space-y-6 select-none text-left print:p-0 max-w-full overflow-hidden">
      
      {/* Header and Controls Toolbar */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] text-text-secondary font-bold uppercase tracking-wider block font-mono">ANALYTICS ENGINE</span>
          <h2 className="text-xl sm:text-2xl font-bold text-text-primary">Microclimate Historical Reports</h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Visualize metrics curves and monitor sensor telemetry variances.
          </p>
        </div>

        {/* Top Right Period Selector Pill (Month | Week | Day) with mobile scrolling */}
        <div className="w-full sm:w-auto overflow-x-auto no-scrollbar print:hidden">
          <div className="bg-[#ebf0f5] p-1 rounded-full flex items-center shadow-inner border border-slate-200/60 w-max">
            <button
              onClick={() => setActiveTab('month')}
              className={`px-3.5 sm:px-4 py-1.5 text-xs rounded-full font-bold transition-all whitespace-nowrap ${
                activeTab === 'month' 
                  ? 'bg-[#0d1322] text-white shadow-md' 
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Month
            </button>
            <button
              onClick={() => setActiveTab('week')}
              className={`px-3.5 sm:px-4 py-1.5 text-xs rounded-full font-bold transition-all whitespace-nowrap ${
                activeTab === 'week' 
                  ? 'bg-[#0d1322] text-white shadow-md' 
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Week
            </button>
            <button
              onClick={() => setActiveTab('day')}
              className={`px-3.5 sm:px-4 py-1.5 text-xs rounded-full font-bold transition-all whitespace-nowrap ${
                activeTab === 'day' 
                  ? 'bg-[#0d1322] text-white shadow-md' 
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Day
            </button>
            <button
              onClick={() => setActiveTab('custom')}
              className={`px-3 py-1.5 text-xs rounded-full font-bold transition-all flex items-center gap-1 whitespace-nowrap ${
                activeTab === 'custom' 
                  ? 'bg-[#0d1322] text-white shadow-md' 
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <CalendarIcon className="w-3.5 h-3.5" />
              Custom
            </button>
          </div>
        </div>
      </div>

      {/* Date Picker Bar when Custom tab or date selection is active */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white/80 p-3 rounded-2xl border border-divider/20 shadow-sm print:hidden">
        <div className="flex flex-wrap items-center gap-2">
          <CalendarIcon className="w-4 h-4 text-navy-active shrink-0" />
          <span className="text-xs font-bold text-text-primary uppercase font-mono">Custom Target Date:</span>
          <input 
            type="date"
            value={selectedCustomDate}
            onChange={(e) => {
              setSelectedCustomDate(e.target.value);
              setActiveTab('custom');
            }}
            className="bg-white border border-divider rounded-xl px-2.5 py-1 text-xs font-mono font-bold text-text-primary focus:outline-none focus:border-navy-active shadow-inner"
          />
        </div>

        {/* Action Buttons: Export CSV & Print PDF */}
        <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-initial">
            <button
              onClick={() => setShowExportModal(!showExportModal)}
              className="w-full sm:w-auto py-2 px-3.5 sm:px-4 rounded-full bg-[#0d1322] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md hover:bg-slate-800 transition-all active:scale-95"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
              <ChevronDown className="w-3 h-3 text-white/60" />
            </button>

            {/* Export Dropdown Menu */}
            {showExportModal && (
              <div className="absolute right-0 mt-2 w-72 bg-white border border-slate-200 rounded-2xl shadow-xl p-2 z-50 text-xs space-y-1 animate-in fade-in zoom-in-95">
                <div className="px-3 py-2 border-b border-slate-100 font-bold text-[10px] text-text-secondary uppercase tracking-wider font-mono">
                  Export Dataset Files (.CSV)
                </div>
                <button
                  onClick={() => { handleExportDailyAverages(); setShowExportModal(false); }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-50 font-medium text-text-primary flex items-center justify-between"
                >
                  <div>
                    <span className="block font-bold">Daily Average CSV</span>
                    <span className="text-[9px] text-text-secondary">24-hour summary packet</span>
                  </div>
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                </button>
                <button
                  onClick={() => { handleExportWeeklyAverages(); setShowExportModal(false); }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-50 font-medium text-text-primary flex items-center justify-between"
                >
                  <div>
                    <span className="block font-bold">Weekly Average CSV</span>
                    <span className="text-[9px] text-text-secondary">7-day summary packet</span>
                  </div>
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                </button>
                <button
                  onClick={() => { handleExportMonthlyAverages(); setShowExportModal(false); }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-50 font-medium text-text-primary flex items-center justify-between"
                >
                  <div>
                    <span className="block font-bold">Monthly Average CSV</span>
                    <span className="text-[9px] text-text-secondary">30-day summary packet</span>
                  </div>
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                </button>
                <div className="border-t border-slate-100 pt-1 mt-1">
                  <button
                    onClick={() => { handleExportMinuteByMinute(); setShowExportModal(false); }}
                    className="w-full text-left px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100/70 font-bold text-emerald-900 flex items-center justify-between"
                  >
                    <div>
                      <span className="block font-bold">Minute-by-Minute CSV</span>
                      <span className="text-[9px] text-emerald-700">All data for {selectedCustomDate}</span>
                    </div>
                    <Download className="w-4 h-4 text-emerald-600" />
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            onClick={handlePrintPDF}
            className="flex-1 sm:flex-initial py-2 px-3.5 sm:px-4 rounded-full bg-white border border-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center gap-2 shadow-sm hover:bg-slate-50 transition-all active:scale-95"
          >
            <Printer className="w-3.5 h-3.5 text-slate-600" />
            <span>Print PDF</span>
          </button>
        </div>
      </div>

      {/* Averages Summary Grid (4 Cards - Responsive with zero overflow) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Temp Avg */}
        <div className="bg-card-bg rounded-[24px] p-3.5 sm:p-5 shadow-glass border border-white/20 flex flex-col justify-between min-h-[120px]">
          <span className="text-[9px] sm:text-[10px] text-text-secondary font-bold uppercase tracking-wider block font-mono truncate">AVG AIR TEMP</span>
          <div className="flex flex-wrap items-baseline justify-between gap-1 mt-1">
            <span className="text-xl sm:text-2xl font-bold text-text-primary font-mono">{averages.temp}</span>
            <span className="text-[9px] sm:text-[10px] text-status-healthy font-semibold px-2 py-0.5 rounded-full bg-green-50 border border-green-100">
              Stable
            </span>
          </div>
          <span className="text-[9px] text-text-secondary font-medium border-t border-divider/20 pt-2 flex items-center gap-1 mt-1 truncate">
            <Thermometer className="w-3 h-3 text-rose-400 shrink-0" />
            Standard optimal
          </span>
        </div>

        {/* Humidity Avg */}
        <div className="bg-card-bg rounded-[24px] p-3.5 sm:p-5 shadow-glass border border-white/20 flex flex-col justify-between min-h-[120px]">
          <span className="text-[9px] sm:text-[10px] text-text-secondary font-bold uppercase tracking-wider block font-mono truncate">AVG AIR HUMID</span>
          <div className="flex flex-wrap items-baseline justify-between gap-1 mt-1">
            <span className="text-xl sm:text-2xl font-bold text-text-primary font-mono">{averages.humidity}</span>
            <span className="text-[9px] sm:text-[10px] text-status-healthy font-semibold px-2 py-0.5 rounded-full bg-green-50 border border-green-100">
              Stable
            </span>
          </div>
          <span className="text-[9px] text-text-secondary font-medium border-t border-divider/20 pt-2 flex items-center gap-1 mt-1 truncate">
            <Droplets className="w-3 h-3 text-sky-400 shrink-0" />
            Transpiration safe
          </span>
        </div>

        {/* Soil Moisture Avg */}
        <div className="bg-card-bg rounded-[24px] p-3.5 sm:p-5 shadow-glass border border-white/20 flex flex-col justify-between min-h-[120px]">
          <span className="text-[9px] sm:text-[10px] text-text-secondary font-bold uppercase tracking-wider block font-mono truncate">AVG SOIL MOISTURE</span>
          <div className="flex flex-wrap items-baseline justify-between gap-1 mt-1">
            <span className="text-xl sm:text-2xl font-bold text-text-primary font-mono">{averages.soil}</span>
            <span className="text-[9px] sm:text-[10px] text-status-healthy font-semibold px-2 py-0.5 rounded-full bg-green-50 border border-green-100">
              Healthy
            </span>
          </div>
          <span className="text-[9px] text-text-secondary font-medium border-t border-divider/20 pt-2 flex items-center gap-1 mt-1 truncate">
            <Activity className="w-3 h-3 text-emerald-400 shrink-0" />
            Sub-drip cycles
          </span>
        </div>

        {/* Sunlight Lux Avg */}
        <div className="bg-card-bg rounded-[24px] p-3.5 sm:p-5 shadow-glass border border-white/20 flex flex-col justify-between min-h-[120px]">
          <span className="text-[9px] sm:text-[10px] text-text-secondary font-bold uppercase tracking-wider block font-mono truncate">AVG SOLAR LUX</span>
          <div className="flex flex-wrap items-baseline justify-between gap-1 mt-1">
            <span className="text-xl sm:text-2xl font-bold text-text-primary font-mono">{averages.light}</span>
            <span className="text-[9px] sm:text-[10px] text-status-healthy font-semibold px-2 py-0.5 rounded-full bg-green-50 border border-green-100">
              Sufficient
            </span>
          </div>
          <span className="text-[9px] text-text-secondary font-medium border-t border-divider/20 pt-2 flex items-center gap-1 mt-1 truncate">
            <Lightbulb className="w-3 h-3 text-amber-400 shrink-0" />
            Photon optimized
          </span>
        </div>
      </div>

      {/* Main Recharts Graphic Chart */}
      <div className="bg-card-bg rounded-[28px] p-4 sm:p-6 shadow-glass border border-white/20">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-divider/40 pb-3 mb-4">
          <div className="space-y-0.5">
            <h3 className="text-xs sm:text-sm font-bold text-text-primary uppercase tracking-wider flex items-center gap-2 font-mono">
              <TrendingUp className="w-4 h-4 text-navy-active" />
              DYNAMIC PARAMETER VARIANCE CURVES
            </h3>
            <p className="text-[11px] text-text-secondary">
              Plots Temperature (°C), Humidity (%), and Soil moisture (%) variables relative to time indices.
            </p>
          </div>
          <span className="self-start sm:self-auto text-[10px] sm:text-xs font-bold text-navy-active uppercase font-mono bg-navy-active/10 px-2.5 py-0.5 rounded-full shrink-0">
            Active: {activeTab === 'month' ? '30-Day Month' : activeTab === 'week' ? '7-Day Week' : activeTab === 'day' ? '24-Hour Day' : selectedCustomDate}
          </span>
        </div>

        {/* Recharts chart area */}
        <div className="w-full h-[220px] sm:h-[280px] min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={activeData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
              <defs>
                <linearGradient id="colorTemp" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.15}/>
                  <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorHum" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.15}/>
                  <stop offset="95%" stopColor="#38bdf8" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorSoil" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#34d399" stopOpacity={0.15}/>
                  <stop offset="95%" stopColor="#34d399" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="time" stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
              <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'rgba(255, 255, 255, 0.95)', 
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)',
                  fontSize: '11px' 
                }} 
              />
              <Area type="monotone" dataKey="temp" name="Temperature (°C)" stroke="#f43f5e" strokeWidth={1.5} fillOpacity={1} fill="url(#colorTemp)" />
              <Area type="monotone" dataKey="humidity" name="Humidity (%)" stroke="#38bdf8" strokeWidth={1.5} fillOpacity={1} fill="url(#colorHum)" />
              <Area type="monotone" dataKey="soil" name="Soil Moisture (%)" stroke="#34d399" strokeWidth={1.5} fillOpacity={1} fill="url(#colorSoil)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Continuous Log Index (Image 3 - Scrollable Index of Localized Sensor Data Packets) */}
      <div className="bg-card-bg rounded-[28px] p-6 shadow-glass border border-white/20 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-divider/30 pb-3">
          <div>
            <h3 className="text-sm font-bold text-text-primary uppercase tracking-wider font-mono flex items-center gap-2">
              <Clock className="w-4 h-4 text-navy-active" />
              Continuous Log Index
            </h3>
            <p className="text-xs text-text-secondary mt-0.5">
              Scrollable index of localized sensor data packets for <span className="font-mono font-bold text-text-primary">{selectedCustomDate}</span>.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {/* Frequency switch */}
            <div className="bg-inner-bg p-0.5 rounded-xl flex text-[10px] font-bold border border-divider/20">
              <button
                onClick={() => setLogFrequency('hourly')}
                className={`px-3 py-1 rounded-lg transition-all ${
                  logFrequency === 'hourly' ? 'bg-navy-active text-white shadow-xs' : 'text-text-secondary'
                }`}
              >
                Hourly
              </button>
              <button
                onClick={() => setLogFrequency('minute')}
                className={`px-3 py-1 rounded-lg transition-all ${
                  logFrequency === 'minute' ? 'bg-navy-active text-white shadow-xs' : 'text-text-secondary'
                }`}
              >
                Minute-by-Minute
              </button>
            </div>

            {/* Quick Export Minute CSV Button */}
            <button
              onClick={handleExportMinuteByMinute}
              className="py-1.5 px-3 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[10px] flex items-center gap-1.5 hover:bg-emerald-100 transition-colors shadow-xs"
            >
              <Download className="w-3 h-3 text-emerald-600" />
              Download CSV ({selectedCustomDate})
            </button>
          </div>
        </div>

        {/* Scrollable Data Packet Table (Image 3 style) */}
        <div className="max-h-[340px] overflow-y-auto rounded-2xl border border-divider/20 bg-white/40 custom-scrollbar">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-white/95 backdrop-blur-sm z-10 border-b border-divider/20">
              <tr className="text-[10px] font-bold text-text-secondary uppercase tracking-wider font-mono">
                <th className="py-3 px-4">Time Offset</th>
                <th className="py-3 px-4">Temp (°C)</th>
                <th className="py-3 px-4">Humidity (%)</th>
                <th className="py-3 px-4">Soil (%)</th>
                <th className="py-3 px-4">Light (Lux)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-divider/10 text-xs font-mono">
              {minuteLogs.map((log, idx) => (
                <tr key={idx} className="hover:bg-inner-bg/40 transition-colors">
                  <td className="py-2.5 px-4 text-text-secondary font-medium">{log.time}</td>
                  <td className="py-2.5 px-4 font-bold text-text-primary">{log.temp}°C</td>
                  <td className="py-2.5 px-4 text-text-primary">{log.humidity}%</td>
                  <td className="py-2.5 px-4 text-text-primary">{log.soil}%</td>
                  <td className={`py-2.5 px-4 font-bold ${log.light > 0 ? 'text-amber-600' : 'text-text-secondary'}`}>
                    {log.light.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
