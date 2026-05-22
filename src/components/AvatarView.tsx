import React, { useState, useEffect } from "react";
import { AvatarConfig } from "../types";
import { Sparkles, Upload, User, Zap } from "lucide-react";

interface AvatarViewProps {
  config: AvatarConfig;
  isSpeaking: boolean;
  emotion: "idle" | "listening" | "thinking" | "speaking" | "happy";
  onAvatarChanged: (newConfig: AvatarConfig) => void;
}

export default function AvatarView({ config, isSpeaking, emotion, onAvatarChanged }: AvatarViewProps) {
  const [mouthPhase, setMouthPhase] = useState(0);
  const [eyePulse, setEyePulse] = useState(1);
  const [showUploader, setShowUploader] = useState(false);

  // Animate mouth when speaking
  useEffect(() => {
    let interval: any;
    if (isSpeaking) {
      interval = setInterval(() => {
        setMouthPhase((prev) => (prev + 1) % 4);
      }, 120);
    } else {
      setMouthPhase(0);
    }
    return () => clearInterval(interval);
  }, [isSpeaking]);

  // Ambient blink effect
  useEffect(() => {
    const interval = setInterval(() => {
      setEyePulse(0.1);
      setTimeout(() => setEyePulse(1), 150);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          onAvatarChanged({
            ...config,
            imageType: "custom",
            customImage: event.target.result as string,
            name: "Marko's Custom AI"
          });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const generateAIAvatar = () => {
    // Generate a beautiful alternative glow config
    const colors = ["#ff003c", "#39ff14", "#ff9d00", "#00ffff", "#e500ff"];
    const names = ["AURA 9", "KRONOS v1", "ZEPHYR-MINI", "CYPHER 2.0"];
    const randomColor = colors[Math.floor(Math.random() * colors.length)];
    const randomName = names[Math.floor(Math.random() * names.length)];

    onAvatarChanged({
      ...config,
      id: "ai-generated-" + Date.now(),
      name: randomName,
      neonColor: randomColor,
      accentGlow: `shadow-[0_0_30px_rgba(${parseInt(randomColor.substring(1,3),16)},${parseInt(randomColor.substring(3,5),16)},${parseInt(randomColor.substring(5,7),16)},0.8)] border-[${randomColor}]`,
      greeting: "AI prompt matrices synchronized. Quantum avatar compiled successfully."
    });
  };

  // Get status text
  const getStatusText = () => {
    switch (emotion) {
      case "listening": return "LISTENING TO GRID...";
      case "thinking": return "QUANTUM THINKING...";
      case "speaking": return "SPEAKING TRANSMISSION...";
      case "happy": return "DEAL MATCH OPTIMIZED!";
      default: return "JARVIS CORE ONLINE";
    }
  };

  return (
    <div className="relative flex flex-col items-center justify-center p-4">
      {/* Hologram Stage / Base Plate */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-cyan-950/10 to-transparent pointer-events-none rounded-xl" />

      {/* Avatar Display Container */}
      <div className="relative flex items-center justify-center w-52 h-52">
        
        {/* Hologram glow halos */}
        <div 
          className="absolute inset-0 rounded-full border border-dashed transition-all duration-1000 animate-spin"
          style={{ 
            borderColor: config.neonColor, 
            animationDuration: "12s",
            opacity: emotion === "thinking" ? 0.9 : 0.25 
          }}
        />
        <div 
          className="absolute -inset-2 rounded-full border border-dotted opacity-20 animate-spin"
          style={{ 
            borderColor: config.neonColor, 
            animationDuration: "25s",
            animationDirection: "reverse"
          }}
        />

        {/* Pulsing Core */}
        <div 
          className={`absolute inset-4 rounded-full bg-slate-950/80 backdrop-blur-md flex items-center justify-center border transition-all duration-500 overflow-hidden ${config.accentGlow}`}
        >
          {config.imageType === "custom" && config.customImage ? (
            <img 
              src={config.customImage} 
              alt="Custom AI Avatar" 
              className="w-full h-full object-cover rounded-full"
              referrerPolicy="no-referrer"
            />
          ) : (
            // Cybernetic 3D-Look Vector Avatar Interface
            <svg viewBox="0 0 100 100" className="w-4/5 h-4/5">
              <defs>
                <linearGradient id="cyberGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={config.neonColor} stopOpacity="0.8" />
                  <stop offset="100%" stopColor="#020617" stopOpacity="0.9" />
                </linearGradient>
                <filter id="neonGlow">
                  <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                  <feMerge>
                    <feMergeNode in="coloredBlur"/>
                    <feMergeNode in="SourceGraphic"/>
                  </feMerge>
                </filter>
              </defs>

              {/* Glowing Background Lines */}
              <circle cx="50" cy="50" r="46" stroke={config.neonColor} strokeWidth="0.5" fill="none" opacity="0.15" />
              <line x1="50" y1="4" x2="50" y2="96" stroke={config.neonColor} strokeWidth="0.25" opacity="0.3" strokeDasharray="2,2" />
              <line x1="4" y1="50" x2="96" y2="50" stroke={config.neonColor} strokeWidth="0.25" opacity="0.3" strokeDasharray="2,2" />

              {/* Character Face / Body Shape */}
              {/* Outer Hood/Face plate */}
              <path 
                d="M 50,15 C 32,15 28,34 32,54 C 34,68 40,78 50,82 C 60,78 66,68 68,54 C 72,34 68,15 50,15 Z" 
                fill="url(#cyberGrad)" 
                stroke={config.neonColor} 
                strokeWidth="1.5"
                filter="url(#neonGlow)"
              />

              {/* Hair strands / Cyber accessories */}
              <path 
                d="M 30,22 C 24,34 26,45 32,50" 
                fill="none" 
                stroke={config.neonColor} 
                strokeWidth="1" 
                opacity="0.8" 
              />
              <path 
                d="M 70,22 C 76,34 74,45 68,50" 
                fill="none" 
                stroke={config.neonColor} 
                strokeWidth="1" 
                opacity="0.8" 
              />

              {/* Floating headset line */}
              <path 
                d="M 28,52 L 23,55 M 72,52 L 77,55" 
                stroke={config.neonColor} 
                strokeWidth="1.5" 
              />
              <circle cx="21" cy="56" r="2.5" fill={config.neonColor} filter="url(#neonGlow)" />
              <circle cx="79" cy="56" r="2.5" fill={config.neonColor} filter="url(#neonGlow)" />

              {/* Visor / Cybernetic Eyes */}
              <path 
                d="M 35,42 Q 50,38 65,42 L 67,46 Q 50,49 33,46 Z" 
                fill="#0f172a" 
                stroke={config.neonColor} 
                strokeWidth="0.8" 
              />
              
              {/* Glowing Eyes */}
              <circle cx="43" cy="44" r="3" fill={config.neonColor} filter="url(#neonGlow)" opacity={eyePulse} />
              <circle cx="57" cy="44" r="3" fill={config.neonColor} filter="url(#neonGlow)" opacity={eyePulse} />
              
              {/* Cyber eyebrows */}
              <path d="M 38,39 L 46,39 M 54,39 L 62,39" stroke={config.neonColor} strokeWidth="1" opacity="0.6"/>

              {/* Holographic scanning grids overlay */}
              <path d="M 35,52 Q 50,49 65,52" fill="none" stroke={config.neonColor} strokeWidth="0.5" strokeDasharray="1,2" opacity="0.7"/>

              {/* Mouth with real speaking animations */}
              {isSpeaking ? (
                // Speak movements
                mouthPhase === 0 ? (
                  <ellipse cx="50" cy="58" rx="4" ry="2.5" fill="none" stroke={config.neonColor} strokeWidth="1.5" filter="url(#neonGlow)" />
                ) : mouthPhase === 1 ? (
                  <ellipse cx="50" cy="58" rx="5" ry="1.2" fill="none" stroke={config.neonColor} strokeWidth="1.5" filter="url(#neonGlow)" />
                ) : mouthPhase === 2 ? (
                  <path d="M 45,58 Q 50,62 55,58" fill="none" stroke={config.neonColor} strokeWidth="1.8" filter="url(#neonGlow)" />
                ) : (
                  <circle cx="50" cy="58" r="2.2" fill="none" stroke={config.neonColor} strokeWidth="1.5" filter="url(#neonGlow)" />
                )
              ) : (
                // Smug/Nice smile
                <path d="M 46,58 Q 50,60 54,58" fill="none" stroke={config.neonColor} strokeWidth="1.2" strokeLinecap="round" />
              )}

              {/* Tactical temple marks */}
              <line x1="33" y1="28" x2="37" y2="30" stroke={config.neonColor} strokeWidth="0.5"/>
              <line x1="67" y1="28" x2="63" y2="30" stroke={config.neonColor} strokeWidth="0.5"/>
            </svg>
          )}

          {/* Glitch Overlay effect */}
          <div 
            className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,#000000_100%)] mix-blend-color-burn pointer-events-none"
            style={{ 
              opacity: emotion === "thinking" ? 0.35 : 0.15 
            }}
          />
        </div>

        {/* Floating status dots */}
        <div className="absolute top-1 right-1 bg-slate-900 border border-slate-700 rounded-full px-2 py-0.5 text-[8px] tracking-wide text-white flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          SYSTEM OK
        </div>
      </div>

      {/* Avatar Info Badge */}
      <div className="mt-3 text-center z-10">
        <h3 className="text-sm font-semibold tracking-widest text-slate-100 uppercase">
          {config.name}
        </h3>
        <p className="text-[10px] uppercase font-mono tracking-wider" style={{ color: config.neonColor }}>
          {getStatusText()}
        </p>
      </div>

      {/* Futuristic control rail */}
      <div className="mt-3 flex gap-2 z-10">
        <button 
          onClick={generateAIAvatar} 
          title="AI Generate Avatar"
          className="flex items-center gap-1 px-2 py-1 text-[10px] font-mono bg-slate-900/60 hover:bg-slate-900/90 border border-purple-500/30 hover:border-purple-500/80 rounded-md text-emerald-400 font-bold transition-all duration-300 shadow-[0_0_10px_rgba(168,85,247,0.1)] active:scale-95"
          id="btn-ai-gen-avatar"
        >
          <Sparkles className="w-3 h-3 text-purple-400" />
          AI GEN
        </button>

        <button 
          onClick={() => setShowUploader(!showUploader)} 
          title="Upload Custom Image"
          className="flex items-center gap-1 px-2 py-1 text-[10px] font-mono bg-slate-900/60 hover:bg-slate-900/90 border border-cyan-500/30 hover:border-cyan-500/80 rounded-md text-cyan-400 font-bold transition-all duration-300 shadow-[0_0_10px_rgba(6,182,212,0.1)] active:scale-95"
          id="btn-upload-avatar"
        >
          <Upload className="w-3 h-3" />
          CUSTOM
        </button>
      </div>

      {showUploader && (
        <div className="absolute bottom-1 bg-slate-950/95 border border-slate-800 rounded-lg p-2 flex flex-col items-center gap-2 z-30 shadow-2xl backdrop-blur-md">
          <p className="text-[10px] text-slate-400 font-mono text-center">
            Upload custom avatar JPEG/PNG:
          </p>
          <input 
            type="file" 
            accept="image/*" 
            onChange={handleFileUpload} 
            className="text-[10px] text-slate-400 file:mr-2 file:py-1 file:px-2 file:border-0 file:text-[9px] file:font-mono file:bg-slate-800 file:text-cyan-400 rounded-md file:cursor-pointer"
          />
        </div>
      )}
    </div>
  );
}
