
import React, { useRef, useState, useEffect } from 'react';
// Add ShieldAlert to imports
import { Camera, FileText, Loader2, X, Zap, RefreshCw, Circle, ShieldAlert } from 'lucide-react';
import { extractReceiptData } from '../services/geminiService';
import { ReceiptItem } from '../types';

interface ScannerProps {
  onDataExtracted: (items: ReceiptItem[]) => void;
}

const Scanner: React.FC<ScannerProps> = ({ onDataExtracted }) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isFlashing, setIsFlashing] = useState(false);
  const [processingPreview, setProcessingPreview] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setShowCamera(false);
  };

  const startCamera = async () => {
    setCameraError(null);
    setShowCamera(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: 'environment', 
          width: { ideal: 1920 }, 
          height: { ideal: 1080 } 
        },
        audio: false 
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Camera access error:", err);
      setCameraError("Camera access denied or not available. Please check browser permissions.");
    }
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    // Trigger visual flash
    setIsFlashing(true);
    setTimeout(() => setIsFlashing(false), 150);

    if (context && video.readyState >= 2) {
      // Use native video dimensions
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      const base64 = canvas.toDataURL('image/jpeg', 0.85);
      setProcessingPreview(base64);
      stopCamera();
      processFile(base64, 'image/jpeg');
    }
  };

  const processFile = async (base64: string, mimeType: string) => {
    setIsProcessing(true);
    try {
      const result = await extractReceiptData(base64, mimeType);
      const itemsWithIds: ReceiptItem[] = result.items.map(item => ({
        ...item,
        id: `rc-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      })) as ReceiptItem[];
      
      onDataExtracted(itemsWithIds);
      setProcessingPreview(null);
    } catch (error) {
      console.error("Extraction error:", error);
      alert("Failed to read the document. Ensure it's well-lit and the text is clear.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const mimeType = file.type;
    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setProcessingPreview(base64);
      processFile(base64, mimeType);
    };
    reader.readAsDataURL(file);
  };

  const triggerUpload = () => {
    fileInputRef.current?.click();
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-3">
        <button
          onClick={startCamera}
          disabled={isProcessing}
          className="flex-1 min-w-[140px] flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-xl shadow-lg shadow-blue-200 transition-all disabled:opacity-50 active:scale-95"
        >
          <Camera size={20} />
          <span>Scan Camera</span>
        </button>
        
        <button
          onClick={triggerUpload}
          disabled={isProcessing}
          className="flex-1 min-w-[140px] flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-slate-700 font-semibold py-3 px-6 rounded-xl border border-slate-200 transition-all disabled:opacity-50 active:scale-95"
        >
          <FileText size={20} />
          <span>Upload File</span>
        </button>

        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileUpload}
          accept="image/*,application/pdf"
          className="hidden"
        />
      </div>

      {showCamera && (
        <div className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center">
          <div className="relative w-full h-full max-w-4xl flex flex-col">
            {/* Header */}
            <div className="absolute top-0 left-0 right-0 p-6 flex justify-between items-center z-20">
              <div className="px-3 py-1 bg-black/40 backdrop-blur-md rounded-full text-white text-xs font-bold uppercase tracking-widest flex items-center gap-2 border border-white/10">
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                Live Viewfinder
              </div>
              <button 
                onClick={stopCamera}
                className="p-3 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-full text-white transition-all active:scale-90"
              >
                <X size={24} />
              </button>
            </div>

            {/* Video Feed */}
            <div className="flex-1 relative bg-slate-900 overflow-hidden flex items-center justify-center">
              {cameraError ? (
                <div className="text-center p-8 max-w-xs">
                  <div className="w-16 h-16 bg-red-500/20 text-red-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <ShieldAlert size={32} />
                  </div>
                  <p className="text-white font-medium mb-6">{cameraError}</p>
                  <button 
                    onClick={startCamera}
                    className="flex items-center gap-2 px-6 py-3 bg-white text-slate-900 font-bold rounded-xl mx-auto hover:bg-slate-100 transition-colors"
                  >
                    <RefreshCw size={18} /> Retry Access
                  </button>
                </div>
              ) : (
                <>
                  <video 
                    ref={videoRef} 
                    autoPlay 
                    playsInline 
                    className="w-full h-full object-contain"
                  />
                  {/* Shutter Flash Effect */}
                  {isFlashing && (
                    <div className="absolute inset-0 bg-white z-30 animate-out fade-out duration-300 pointer-events-none" />
                  )}
                  {/* Framing Overlay */}
                  <div className="absolute inset-0 border-[30px] md:border-[60px] border-black/40 pointer-events-none">
                    <div className="w-full h-full border border-white/30 rounded-lg relative">
                      {/* Corner markers */}
                      <div className="absolute -top-1 -left-1 border-t-4 border-l-4 border-blue-500 w-12 h-12 rounded-tl-lg shadow-[0_0_15px_rgba(59,130,246,0.5)]"></div>
                      <div className="absolute -top-1 -right-1 border-t-4 border-r-4 border-blue-500 w-12 h-12 rounded-tr-lg shadow-[0_0_15px_rgba(59,130,246,0.5)]"></div>
                      <div className="absolute -bottom-1 -left-1 border-b-4 border-l-4 border-blue-500 w-12 h-12 rounded-bl-lg shadow-[0_0_15_rgba(59,130,246,0.5)]"></div>
                      <div className="absolute -bottom-1 -right-1 border-b-4 border-r-4 border-blue-500 w-12 h-12 rounded-br-lg shadow-[0_0_15_rgba(59,130,246,0.5)]"></div>
                      
                      {/* Scanning Line */}
                      <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-blue-400 to-transparent animate-[scan_3s_ease-in-out_infinite] opacity-50 shadow-[0_0_10px_rgba(96,165,250,0.8)]"></div>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Footer */}
            <div className="p-10 flex justify-center items-center bg-black">
              {!cameraError && (
                <button 
                  onClick={capturePhoto}
                  className="group relative"
                >
                  <div className="absolute inset-0 bg-blue-500/20 scale-150 rounded-full blur-xl group-active:scale-110 transition-transform"></div>
                  <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center p-1 border-4 border-slate-300 shadow-2xl relative z-10 hover:border-blue-500 transition-colors active:scale-90">
                    <div className="w-full h-full bg-slate-50 rounded-full border border-slate-200 flex items-center justify-center">
                       <div className="w-14 h-14 rounded-full bg-white shadow-inner flex items-center justify-center">
                          <Camera className="text-slate-400 group-hover:text-blue-500 transition-colors" />
                       </div>
                    </div>
                  </div>
                </button>
              )}
            </div>
          </div>
          <canvas ref={canvasRef} className="hidden" />
        </div>
      )}

      {isProcessing && (
        <div className="fixed inset-0 z-[110] bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-white rounded-3xl shadow-2xl p-8 max-w-sm w-full flex flex-col items-center gap-6 animate-in zoom-in-95 duration-200">
            {processingPreview && (
              <div className="w-32 h-44 rounded-xl overflow-hidden shadow-lg border-4 border-white -rotate-3 mb-2">
                <img src={processingPreview} alt="Processing" className="w-full h-full object-cover grayscale opacity-60" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <Loader2 className="animate-spin text-blue-600" size={32} />
                </div>
              </div>
            )}
            <div className="text-center">
              <h3 className="text-lg font-bold text-slate-900 mb-1">AI Data Extraction</h3>
              <p className="text-slate-500 text-sm">Identifying items, weights, and categories from your scan...</p>
            </div>
            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
              <div className="bg-blue-600 h-full animate-[progress_2s_ease-in-out_infinite]" style={{ width: '40%' }}></div>
            </div>
          </div>
        </div>
      )}
      
      <style>{`
        @keyframes scan {
          0% { top: 0%; }
          50% { top: 100%; }
          100% { top: 0%; }
        }
        @keyframes progress {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(250%); }
        }
      `}</style>
    </div>
  );
};

export default Scanner;
