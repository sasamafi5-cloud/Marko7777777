import React, { useState, useRef } from "react";
import { ScanResult } from "../types";
import { Camera, FileImage, ShieldAlert, Sparkles, Upload, Zap } from "lucide-react";

interface ScannerOverlayProps {
  onScanCompleted: (result: ScanResult) => void;
  isOffline: boolean;
}

export default function ScannerOverlay({ onScanCompleted, isOffline }: ScannerOverlayProps) {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // High-quality mock visual databases when offline or fallback is needed
  const OFFLINE_MOCK_ITEMS = [
    { name: "Organik Maxi Jogurt", brand: "Maxi Organic", price: 1.19, calories: "59", confidence: "High", aiAnalysis: "Simulated Offline Scan: Organic dairy product verified locally." },
    { name: "Zlatni Hleb Ražani", brand: "Maxi Pekara", price: 0.99, calories: "265", confidence: "High", aiAnalysis: "Simulated Offline Scan: Rye bread item added from Maxi's bakery catalog." },
    { name: "Premium Eggs 10pcs", brand: "Idea Organic", price: 1.69, calories: "155", confidence: "High", aiAnalysis: "Simulated Offline Scan: High-class protein compound matching Idea catalog." }
  ];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const processFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setImageSrc(event.target.result as string);
        triggerScanning(event.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const triggerScanning = async (base64String: string) => {
    setIsScanning(true);
    setErrorMsg(null);

    // Dynamic timeout to simulate sci-fi calculations
    setTimeout(async () => {
      try {
        if (isOffline) {
          // Picks a random offline mock item
          const randomItem = OFFLINE_MOCK_ITEMS[Math.floor(Math.random() * OFFLINE_MOCK_ITEMS.length)];
          onScanCompleted(randomItem);
          setIsScanning(false);
          return;
        }

        const savedUserKey = localStorage.getItem("user_gemini_key_2035") || "";
        const useUserKey = localStorage.getItem("use_user_gemini_key_2035") === "true";

        // Online mode: Trigger active Gemini OCR scan API!
        const response = await fetch("/api/ocr-scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            base64Image: base64String,
            userGeminiKey: useUserKey ? savedUserKey : ""
          }),
        });

        if (!response.ok) {
          throw new Error("Mrežni server je odbio analizu slike.");
        }

        const data = await response.json();
        if (data.error) {
          throw new Error(data.error);
        }

        onScanCompleted({
          name: data.name || "Skenirani Proizvod",
          brand: data.brand || "Nepoznati Brend",
          price: Number(data.price) || 1.49,
          calories: data.calories || "65",
          confidence: data.confidence || "Medium",
          aiAnalysis: data.aiAnalysis || "Vision matching optimal."
        });
      } catch (err: any) {
        console.error("Scanning failed:", err);
        setErrorMsg("Gemini API key is needed for online scans. Falling back to autonomous offline vision index...");
        // Fast local fallback so user stays unbroken
        setTimeout(() => {
          const fallback = OFFLINE_MOCK_ITEMS[0];
          onScanCompleted({
            ...fallback,
            aiAnalysis: "Lokalni skladišni indeks aktiviran kao rezerva."
          });
          setIsScanning(false);
        }, 1500);
      } finally {
        if (!isOffline) {
          setIsScanning(false);
        }
      }
    }, 2800); // realistic cyberpunk look
  };

  // Drag & drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  return (
    <div className="relative flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-900/60 border border-slate-800 backdrop-blur-md overflow-hidden">
      
      {/* Glow highlight */}
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />

      {imageSrc ? (
        <div className="relative w-full aspect-video rounded-xl border border-dashed border-slate-700 bg-slate-950/80 overflow-hidden flex items-center justify-center">
          
          <img 
            src={imageSrc} 
            alt="Captured item to scan" 
            className="h-full object-cover rounded-xl"
            referrerPolicy="no-referrer"
          />

          {/* Cyber scanner overlay lines */}
          {isScanning && (
            <>
              {/* Sci-fi scanner beam */}
              <div className="absolute left-0 right-0 h-1.5 bg-cyan-400 brightness-150 animate-[bounce_3s_infinite] shadow-[0_0_15px_rgba(34,211,238,0.8)]" />
              
              {/* Green/cyan static layout overlay */}
              <div className="absolute inset-0 bg-cyan-950/20 mix-blend-overlay pointer-events-none" />
              
              {/* Matrix grids */}
              <div className="absolute inset-0 bg-[linear-gradient(rgba(18,18,18,0)_95%,rgba(6,182,212,0.15)_95%),linear-gradient(90deg,rgba(18,18,18,0)_95%,rgba(6,182,212,0.15)_95%)] bg-[size:15px_15px] animate-pulse pointer-events-none" />
              
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="text-cyan-400 font-mono text-[10px] tracking-[0.25em] bg-slate-950/95 px-3 py-1.5 rounded border border-cyan-500 shadow-2xl animate-pulse">
                  SCANNING MATRIX ACTIVE
                </div>
              </div>
            </>
          )}

          {/* Cancel button */}
          {!isScanning && (
            <button 
              onClick={() => setImageSrc(null)}
              className="absolute bottom-2 right-2 px-2 py-1 text-[10px] font-mono bg-rose-950/80 border border-rose-500/40 rounded text-rose-300 hover:bg-rose-950 text-xs shadow-md transition"
              id="btn-scan-cancel"
            >
              Učitaj ponovo
            </button>
          )}

        </div>
      ) : (
        // Drag over box
        <div 
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`w-full aspect-[16/10] rounded-xl flex flex-col items-center justify-center p-4 border border-dashed text-center cursor-pointer transition-all duration-300 ${
            dragOver 
              ? "bg-cyan-950/30 border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.25)]" 
              : "bg-slate-950/40 border-slate-800 hover:border-slate-700 hover:bg-slate-950/80"
          }`}
        >
          <Camera className="w-8 h-8 text-cyan-400 animate-pulse mb-2 shadow-sm" />
          <p className="text-xs text-slate-100 font-semibold mb-1">
            SKENER BAR KODOVA & RAČUNA (OCR)
          </p>
          <p className="text-[10px] text-slate-400 font-mono max-w-xs leading-relaxed">
            Klikni da slikaš ili prevuci sliku namirnice sa telefona. AI će prepoznati proizvod i cenu.
          </p>

          <div className="mt-3 flex items-center gap-2">
            <span className="text-[9px] font-mono bg-cyan-950/50 border border-cyan-800/40 rounded px-2 py-0.5 text-cyan-300 uppercase">
              {isOffline ? "Jarvis Offline OCR" : "Google Gemini Lens 3.5"}
            </span>
          </div>
        </div>
      )}

      {/* Hidden file selector */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        accept="image/*" 
        className="hidden" 
      />

      {errorMsg && (
        <div className="mt-3 flex gap-1.5 items-start p-2 bg-purple-950/60 border border-purple-800/40 rounded-lg text-[10px] text-purple-300 font-mono max-w-full">
          <ShieldAlert className="w-3.5 h-3.5 text-purple-400 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Mock scan selectors to simulate immediate testing in development */}
      <div className="mt-3 flex flex-wrap justify-center gap-1.5 w-full">
        <p className="text-[10px] text-slate-400 font-mono w-full text-center">
          Brza simulacija (SAMSUNG S20 Ultra kamera):
        </p>
        <button 
          onClick={() => {
            const mock = OFFLINE_MOCK_ITEMS[1];
            setImageSrc("dummy_rye_bread");
            triggerScanning("dummy");
          }}
          className="px-2 py-1 text-[9px] font-mono bg-slate-950/85 hover:bg-slate-900 border border-slate-800 rounded text-slate-300 transition"
          id="btn-scan-sim-bread"
        >
          🥖 Pekara Crni Hleb
        </button>
        <button 
          onClick={() => {
            const mock = OFFLINE_MOCK_ITEMS[0];
            setImageSrc("dummy_greek_yogurt");
            triggerScanning("dummy");
          }}
          className="px-2 py-1 text-[9px] font-mono bg-slate-950/85 hover:bg-slate-900 border border-slate-800 rounded text-slate-300 transition"
          id="btn-scan-sim-yogurt"
        >
          🥛 Grčki Jogurt
        </button>
        <button 
          onClick={() => {
            const mock = OFFLINE_MOCK_ITEMS[2];
            setImageSrc("dummy_organic_eggs");
            triggerScanning("dummy");
          }}
          className="px-2 py-1 text-[9px] font-mono bg-slate-950/85 hover:bg-slate-900 border border-slate-800 rounded text-slate-300 transition"
          id="btn-scan-sim-eggs"
        >
          🥚 Jaja Eko-Maxi
        </button>
      </div>

    </div>
  );
}
