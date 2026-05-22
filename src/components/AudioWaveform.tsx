import { useEffect, useState } from "react";

interface AudioWaveformProps {
  isAnimating: boolean;
  color?: string; // neon color
  height?: number; // scale height
  barCount?: number;
}

export default function AudioWaveform({ isAnimating, color = "#00f0ff", height = 40, barCount = 18 }: AudioWaveformProps) {
  const [bounces, setBounces] = useState<number[]>([]);

  useEffect(() => {
    // Fill initially
    setBounces(Array.from({ length: barCount }, () => Math.random() * 100));
  }, [barCount]);

  useEffect(() => {
    let interval: any;
    if (isAnimating) {
      interval = setInterval(() => {
        setBounces((prev) =>
          prev.map(() => {
            // High dynamic jitter range when active
            const min = 15;
            const max = 100;
            return Math.floor(Math.random() * (max - min) + min);
          })
        );
      }, 95);
    } else {
      // Quiet ambient pulse
      interval = setInterval(() => {
        setBounces((prev) =>
          prev.map((val) => {
            const shift = (Math.random() - 0.5) * 8;
            const target = Math.max(8, Math.min(25, val + shift));
            return target;
          })
        );
      }, 300);
    }

    return () => clearInterval(interval);
  }, [isAnimating]);

  return (
    <div 
      className="flex items-center justify-center gap-[4px] px-4 py-2 rounded-lg bg-slate-950/60 border border-slate-900/50 backdrop-blur-sm shadow-inner overflow-hidden"
      style={{ height: `${height}px` }}
    >
      {bounces.map((bounce, index) => {
        // Calculate gradient-like transparency based on distance from center
        const centerOffset = Math.abs(index - barCount / 2) / (barCount / 2);
        const opacity = (1 - centerOffset * 0.7).toFixed(2);

        return (
          <div
            key={index}
            className="w-[3px] rounded-full transition-all duration-150"
            style={{
              height: `${(bounce * (height - 8)) / 100}px`,
              backgroundColor: color,
              boxShadow: isAnimating 
                ? `0 0 10px ${color}, 0 0 2px ${color}`
                : `0 0 3px ${color}`,
              opacity: parseFloat(opacity),
            }}
          />
        );
      })}
    </div>
  );
}
