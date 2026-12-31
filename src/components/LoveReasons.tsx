"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import { toArabicDigits } from "@/lib/digits";
import { normalizeHexColor } from "@/lib/validation";

interface LoveReasonsProps {
  reasons: string[];
  accentColor: string;
  reducedMotion: boolean;
}

export function LoveReasons({
  reasons,
  accentColor,
  reducedMotion,
}: LoveReasonsProps) {
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const safeAccent = normalizeHexColor(accentColor);

  const validReasons = reasons.map((r) => r.trim()).filter(Boolean);
  if (validReasons.length === 0) return null;

  const toggleCard = (idx: number) => {
    setFlippedIndices((prev) =>
      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx]
    );
  };

  return (
    <section
      aria-label="أسباب حبي لك"
      className="relative w-full px-5 pt-2 pb-10 flex flex-col items-center"
    >
      <div className="flex items-center gap-3 w-full mb-5">
        <span className="h-px flex-1 bg-[#C8A46A]/35" />
        <h2 className="font-calligraphy text-[22px] text-[#F3EDE3] whitespace-nowrap">
          أسباب صغيرة أحبكِ لأجلها
        </h2>
        <span className="h-px flex-1 bg-[#C8A46A]/35" />
      </div>

      <p className="text-xs text-[#F3EDE3]/55 mb-5 text-center">
        اضغطي على كل بطاقة لتقرئي ما بداخلها
      </p>

      <div className="grid grid-cols-1 gap-3.5 w-full">
        {validReasons.map((reason, idx) => {
          const isFlipped = flippedIndices.includes(idx);

          return (
            <button
              key={`${idx}-${reason.slice(0, 12)}`}
              type="button"
              onClick={() => toggleCard(idx)}
              aria-pressed={isFlipped}
              className="focus-gold relative w-full min-h-[96px] cursor-pointer bg-transparent border-0 p-0 text-center"
              style={{ perspective: "900px" }}
            >
              <div
                className="relative w-full min-h-[96px] transition-transform"
                style={{
                  transformStyle: "preserve-3d",
                  transitionDuration: reducedMotion ? "0ms" : "520ms",
                  transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
                }}
              >
                {/* Front face */}
                <div
                  className="absolute inset-0 rounded-[14px] border border-[#C8A46A]/45 px-5 py-4 flex items-center justify-between shadow-[0_12px_28px_-14px_rgba(0,0,0,0.65)]"
                  style={{
                    backgroundColor: safeAccent,
                    backfaceVisibility: "hidden",
                  }}
                >
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-[#C8A46A]/65 text-sm font-bold text-[#F3EDE3] shrink-0">
                    {toArabicDigits(idx + 1)}
                  </span>
                  <span className="text-sm font-semibold text-[#F3EDE3]/92">
                    اضغطي لاكتشاف السبب
                  </span>
                  <Heart className="w-4 h-4 text-[#C8A46A] fill-[#C8A46A]/30 shrink-0" />
                </div>

                {/* Back face */}
                <div
                  className="paper-grain absolute inset-0 rounded-[14px] bg-[#F3EDE3] text-[#1E1B19] border border-[#C8A46A]/65 px-5 py-4 flex items-center justify-center shadow-[0_12px_28px_-14px_rgba(0,0,0,0.65)]"
                  style={{
                    backfaceVisibility: "hidden",
                    transform: "rotateY(180deg)",
                  }}
                >
                  <p className="font-calligraphy text-[19px] leading-relaxed text-[#1E1B19] text-center">
                    {reason}
                  </p>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
