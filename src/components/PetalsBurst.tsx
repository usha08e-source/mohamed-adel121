"use client";

import { motion } from "framer-motion";
import { normalizeHexColor } from "@/lib/validation";

interface PetalsBurstProps {
  active: boolean;
  accentColor: string;
  reducedMotion: boolean;
}

const PETAL_SPECS = [
  { id: 0, startPct: 8, delay: 0, duration: 4.2, drift: 26, size: 14, rotate: 220, isGold: false },
  { id: 1, startPct: 18, delay: 0.35, duration: 4.8, drift: -22, size: 10, rotate: -190, isGold: true },
  { id: 2, startPct: 27, delay: 0.15, duration: 4.5, drift: 18, size: 16, rotate: 260, isGold: false },
  { id: 3, startPct: 36, delay: 0.5, duration: 5.1, drift: -28, size: 12, rotate: -240, isGold: false },
  { id: 4, startPct: 45, delay: 0.08, duration: 4.4, drift: 24, size: 9, rotate: 310, isGold: true },
  { id: 5, startPct: 54, delay: 0.42, duration: 4.9, drift: -16, size: 15, rotate: -200, isGold: false },
  { id: 6, startPct: 63, delay: 0.22, duration: 4.6, drift: 30, size: 11, rotate: 245, isGold: true },
  { id: 7, startPct: 72, delay: 0.62, duration: 5.0, drift: -24, size: 14, rotate: -280, isGold: false },
  { id: 8, startPct: 81, delay: 0.28, duration: 4.3, drift: 20, size: 12, rotate: 195, isGold: false },
  { id: 9, startPct: 90, delay: 0.48, duration: 4.7, drift: -26, size: 10, rotate: -220, isGold: true },
  { id: 10, startPct: 14, delay: 0.9, duration: 4.9, drift: 22, size: 13, rotate: 270, isGold: false },
  { id: 11, startPct: 49, delay: 1.05, duration: 4.6, drift: -20, size: 11, rotate: -215, isGold: true },
  { id: 12, startPct: 76, delay: 0.85, duration: 5.2, drift: 18, size: 15, rotate: 250, isGold: false },
  { id: 13, startPct: 33, delay: 1.2, duration: 4.8, drift: -18, size: 9, rotate: 180, isGold: true },
] as const;

export function PetalsBurst({
  active,
  accentColor,
  reducedMotion,
}: PetalsBurstProps) {
  if (!active || reducedMotion) return null;

  const safeAccent = normalizeHexColor(accentColor);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      {PETAL_SPECS.map((petal) => (
        <motion.span
          key={petal.id}
          initial={{
            y: -30,
            x: 0,
            opacity: 0,
            rotate: 0,
            scale: 0.85,
          }}
          animate={{
            y: "105vh",
            x: [0, petal.drift, -petal.drift * 0.6, petal.drift * 0.4],
            opacity: [0, 0.88, 0.72, 0],
            rotate: petal.rotate,
            scale: [0.85, 1.05, 0.92, 0.7],
          }}
          transition={{
            duration: petal.duration,
            delay: petal.delay,
            ease: [0.25, 0.46, 0.45, 0.94],
          }}
          className="absolute top-0"
          style={{
            insetInlineStart: `${petal.startPct}%`,
            width: `${petal.size}px`,
            height: `${petal.isGold ? petal.size : petal.size * 1.25}px`,
            borderRadius: petal.isGold
              ? "50%"
              : "65% 35% 65% 35% / 75% 45% 55% 25%",
            background: petal.isGold
              ? "radial-gradient(circle at 35% 35%, #F5DFB0 0%, #C8A46A 70%, #8C6A36 100%)"
              : `radial-gradient(circle at 35% 30%, color-mix(in srgb, ${safeAccent} 78%, #F2C8CE) 0%, ${safeAccent} 80%)`,
            boxShadow: petal.isGold
              ? "0 0 10px rgba(200, 164, 106, 0.45)"
              : "0 2px 6px rgba(0, 0, 0, 0.28)",
          }}
        />
      ))}
    </div>
  );
}
