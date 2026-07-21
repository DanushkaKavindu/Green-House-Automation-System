import React, { useState } from 'react';
import { Upload, Leaf, ShieldCheck, CheckCircle2, AlertTriangle, RefreshCw, Eye } from 'lucide-react';
import { DiseaseDetectionHistory } from '../types';

interface DiseaseDetectorProps {
  onAddHistory: (item: DiseaseDetectionHistory) => void;
  history: DiseaseDetectionHistory[];
}

export default function DiseaseDetector({ onAddHistory, history }: DiseaseDetectorProps) {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<DiseaseDetectionHistory | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Handle image drag & drop or selection
  const handleImageChange = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPG, JPEG).');
      return;
    }
    setImageFile(file);
    setError(null);
    setResult(null);

    const reader = new FileReader();
    reader.onload = () => {
      setPreviewUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleImageChange(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleImageChange(e.target.files[0]);
    }
  };

  // Convert image to base64 for upload
  const analyzeLeaf = async () => {
    if (!previewUrl) return;
    setIsAnalyzing(true);
    setError(null);

    try {
      // Split off the header data:image/png;base64, to get pure base64
      const base64Parts = previewUrl.split(',');
      const base64Data = base64Parts[1];
      const mimeType = base64Parts[0].match(/data:(.*?);/)?.[1] || 'image/jpeg';

      const response = await fetch('/api/disease-detect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: base64Data,
          mimeType,
        }),
      });

      if (!response.ok) {
        throw new Error('Analysis failed. The Gemini server returned an error.');
      }

      const data = await response.json();
      
      const newDiagnosis: DiseaseDetectionHistory = {
        id: 'diag_' + Date.now(),
        diseaseName: data.diseaseName || 'Healthy Green Chilli Plant',
        confidence: data.confidence || 95,
        severity: data.severity || 'Healthy',
        timestamp: new Date().toLocaleDateString(),
        treatment: data.treatment || ['No treatment required.'],
        preventive: data.preventive || ['Maintain consistent hydration and ventilation.'],
        imageUrl: previewUrl,
      };

      setResult(newDiagnosis);
      onAddHistory(newDiagnosis);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to analyze image. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div id="disease-detector-panel" className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Upload Column */}
        <div className="bg-card-bg rounded-[24px] p-4 sm:p-6 shadow-glass border border-white/20 flex flex-col justify-between">
          <div className="space-y-4">
            <div>
              <h3 className="text-base sm:text-lg font-semibold text-text-primary flex items-center gap-2">
                <Leaf className="w-5 h-5 text-status-healthy stroke-[1.5]" />
                Leaf Analysis Intake
              </h3>
              <p className="text-xs text-text-secondary mt-0.5">
                Upload a photo of your green chilli leaf to check for Anthracnose, Leaf Curl Virus, or deficiencies.
              </p>
            </div>

            {/* Drag Drop Area */}
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              className={`border-2 border-dashed rounded-2xl h-44 sm:h-48 flex flex-col items-center justify-center cursor-pointer transition-colors ${
                previewUrl ? 'border-divider bg-inner-bg/20' : 'border-divider hover:bg-inner-bg/40'
              }`}
              onClick={() => document.getElementById('leaf-upload')?.click()}
            >
              <input
                type="file"
                id="leaf-upload"
                className="hidden"
                accept="image/*"
                onChange={handleFileSelect}
              />
              {previewUrl ? (
                <div className="relative w-full h-full p-2 flex items-center justify-center">
                  <img
                    src={previewUrl}
                    alt="Leaf preview"
                    className="max-h-full max-w-full rounded-xl object-contain shadow-sm"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute bottom-2 right-2 bg-navy-active/80 backdrop-blur-sm text-white text-[10px] py-1 px-2.5 rounded-full">
                    Change Photo
                  </div>
                </div>
              ) : (
                <div className="text-center space-y-2 p-4">
                  <div className="w-10 h-10 rounded-full bg-inner-bg flex items-center justify-center text-text-secondary mx-auto">
                    <Upload className="w-5 h-5 stroke-[1.5]" />
                  </div>
                  <div className="text-xs font-medium text-text-primary">
                    Drag and drop or click to upload
                  </div>
                  <div className="text-[10px] text-text-secondary">
                    Supports PNG, JPG up to 10MB
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-divider/40">
            {error && (
              <div className="p-3 mb-4 bg-rose-50 border border-rose-100 rounded-xl text-xs text-status-critical flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            <button
              onClick={analyzeLeaf}
              disabled={!previewUrl || isAnalyzing}
              className={`w-full py-3 px-4 rounded-xl font-medium text-xs sm:text-sm flex items-center justify-center gap-2 transition-all min-h-[44px] ${
                !previewUrl || isAnalyzing
                  ? 'bg-inner-bg text-text-secondary cursor-not-allowed'
                  : 'bg-navy-active text-white hover:shadow-lg active:scale-98'
              }`}
            >
              {isAnalyzing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Gemini AI analyzing leaf veins...
                </>
              ) : (
                <>
                  <Leaf className="w-4 h-4 stroke-[1.5]" />
                  Analyze Plant Leaf
                </>
              )}
            </button>
          </div>
        </div>

        {/* Diagnosis Result Column */}
        <div className="bg-card-bg rounded-[24px] p-4 sm:p-6 shadow-glass border border-white/20 flex flex-col justify-between">
          {result ? (
            <div className="space-y-5 h-full flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-text-secondary tracking-wider block">
                      DIAGNOSIS REPORT
                    </span>
                    <h3 className="text-xl font-semibold text-text-primary">
                      {result.diseaseName}
                    </h3>
                  </div>
                  <div className={`px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 ${
                    result.severity === 'Healthy' ? 'bg-green-50 text-status-healthy' :
                    result.severity === 'Warning' ? 'bg-amber-50 text-status-warning' : 'bg-red-50 text-status-critical'
                  }`}>
                    <span className={`w-2 h-2 rounded-full ${
                      result.severity === 'Healthy' ? 'bg-status-healthy' :
                      result.severity === 'Warning' ? 'bg-status-warning' : 'bg-status-critical'
                    }`} />
                    {result.severity}
                  </div>
                </div>

                <div className="bg-inner-bg/50 rounded-xl p-3 flex justify-between items-center text-xs">
                  <span className="text-text-secondary">AI Confidence Index</span>
                  <span className="font-semibold text-text-primary">{result.confidence}%</span>
                </div>

                <div className="space-y-3">
                  <div>
                    <h4 className="text-xs font-semibold text-text-primary flex items-center gap-1.5 mb-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-status-healthy" />
                      Recommended Treatment:
                    </h4>
                    <ul className="list-disc pl-5 text-xs text-text-primary space-y-1">
                      {result.treatment.map((t, idx) => (
                        <li key={idx}>{t}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-text-primary flex items-center gap-1.5 mb-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-navy-active" />
                      Preventative Guidelines:
                    </h4>
                    <ul className="list-disc pl-5 text-xs text-text-primary space-y-1">
                      {result.preventive.map((p, idx) => (
                        <li key={idx}>{p}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="text-[10px] text-text-secondary text-right pt-4 border-t border-divider/40">
                Processed on: {result.timestamp}
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-4">
              <div className="w-16 h-16 rounded-full bg-inner-bg flex items-center justify-center text-text-secondary">
                <Leaf className="w-8 h-8 stroke-[1.5]" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-semibold text-text-primary">Waiting for Leaf Upload</h4>
                <p className="text-xs text-text-secondary max-w-xs">
                  Once you select a leaf photo and click analyze, the diagnostic details, organo-treatment recipes, and health guidelines will render here.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* History Grid */}
      <div className="bg-card-bg rounded-[24px] p-6 shadow-glass border border-white/20">
        <h3 className="text-sm font-semibold text-text-primary uppercase tracking-wider mb-4">
          Historic Diagnoses Logs
        </h3>

        {history.length > 0 ? (
          <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
            {history.map((item) => (
              <div
                key={item.id}
                className="bg-inner-bg/40 hover:bg-inner-bg/75 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all"
              >
                <div className="flex items-center gap-3 text-left w-full sm:w-auto">
                  <div className="w-10 h-10 rounded-lg overflow-hidden border border-white flex-shrink-0 bg-divider">
                    {item.imageUrl ? (
                      <img src={item.imageUrl} alt="Leaf diagnosis" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-text-secondary"><Leaf className="w-4 h-4" /></div>
                    )}
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-text-primary">{item.diseaseName}</h4>
                    <span className="text-[10px] text-text-secondary block">Diagnosed on {item.timestamp}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-6 w-full sm:w-auto pl-13 sm:pl-0 border-t sm:border-t-0 border-divider/10 pt-2 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <span className="text-[9px] text-text-secondary block">Confidence</span>
                    <span className="text-xs font-semibold text-text-primary">{item.confidence}%</span>
                  </div>
                  <div className={`px-2.5 py-0.5 rounded-full text-[9px] font-extrabold tracking-wider uppercase ${
                    item.severity === 'Healthy' ? 'bg-green-50 text-status-healthy' :
                    item.severity === 'Warning' ? 'bg-amber-50 text-status-warning' : 'bg-red-50 text-status-critical'
                  }`}>
                    {item.severity}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center text-xs text-text-secondary py-6">
            No history logs found. Run your first leaf analysis check!
          </div>
        )}
      </div>
    </div>
  );
}
