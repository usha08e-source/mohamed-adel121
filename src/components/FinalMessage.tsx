"use client";

import { Heart } from "lucide-react";
import { normalizeHexColor } from "@/lib/validation";

interface FinalMessageProps {
  message: string | null;
  senderName: string;
  accentColor: string;
}

export function FinalMessage({
  message,
  senderName,
  accentColor,
}: FinalMessageProps) {
  const clean = message?.trim();
  if (!clean) return null;

  const safeAccent = normalizeHexColor(accentColor);

  return (
    <section
      aria-label="الرسالة الأخيرة"
      className="relative w-full px-5 pt-2 pb-10 flex flex-col items-center"
    >
      <div
        className="relative w-full rounded-[18px] border border-[#C8A46A]/45 p-7 text-center shadow-[0_24px_60px_-18px_rgba(0,0,0,0.8)] overflow-hidden"
        style={{
          background: `linear-gradient(160deg, color-mix(in srgb, ${safeAccent} 78%, #14100F) 0%, #171211 100%)`,
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[10px] rounded-[12px] border border-[#C8A46A]/22"
        />

        <div className="relative z-10 flex flex-col items-center">
          <div
            aria-hidden="true"
            className="mb-4 flex items-center justify-center gap-3 w-36"
          >
            <span className="h-px flex-1 bg-[#C8A46A]/50" />
            <Heart className="w-3.5 h-3.5 text-[#C8A46A] fill-[#C8A46A]/40" />
            <span className="h-px flex-1 bg-[#C8A46A]/50" />
          </div>

          <p className="text-xs font-semibold tracking-wider text-[#C8A46A] mb-4">
            وفي النهاية…
          </p>

          <div className="font-calligraphy text-[22px] leading-[2.1] text-[#F3EDE3] text-center whitespace-pre-wrap break-words w-full">
            {clean}
          </div>

          <p className="mt-6 text-xs font-medium text-[#F3EDE3]/60">
            دائماً لكِ — {senderName}
          </p>
        </div>
      </div>
    </section>
  );
}
