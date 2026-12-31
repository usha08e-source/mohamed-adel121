"use client";

import type { CSSProperties } from "react";
import { motion } from "framer-motion";
import {
  calculateDaysSince,
  formatDaysTogetherArabic,
  toArabicDigits,
} from "@/lib/digits";
import { normalizeHexColor } from "@/lib/validation";

interface LetterStageProps {
  recipientName: string;
  senderName: string;
  letterText: string;
  dateLabel: string;
  accentColor: string;
  relationshipStartDate?: string | null;
  visible: boolean;
  reducedMotion: boolean;
}

export function LetterStage({
  recipientName,
  senderName,
  letterText,
  dateLabel,
  accentColor,
  relationshipStartDate = null,
  visible,
  reducedMotion,
}: LetterStageProps) {
  const safeAccent = normalizeHexColor(accentColor);
  const arabicDate = toArabicDigits(dateLabel);
  const daysTogether = calculateDaysSince(relationshipStartDate);
  const isLatinSender = /^[A-Za-z\s.'-]+$/.test(senderName.trim());

  const heartStyle = {
    "--heart-accent": safeAccent,
  } as CSSProperties;

  return (
    <section
      aria-label="نص الرسالة"
      className="relative w-full px-5 pt-16 pb-12 flex flex-col items-center"
    >
      <motion.article
        className="paper-grain relative w-full rounded-[14px] bg-[#F3EDE3] p-7 text-center shadow-[0_26px_65px_-16px_rgba(0,0,0,0.72),0_4px_22px_rgba(200,164,106,0.16)] border border-[#C8A46A]/40"
        initial={reducedMotion ? false : { opacity: 0, y: 36 }}
        animate={
          visible || reducedMotion
            ? { opacity: 1, y: 0 }
            : { opacity: 0, y: 36 }
        }
        transition={{
          duration: reducedMotion ? 0 : 0.65,
          ease: [0.22, 1, 0.36, 1],
        }}
      >
        {/* Subtle inner hairline frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[10px] rounded-[9px] border border-[#C8A46A]/30"
        />

        <div className="relative z-10 flex flex-col items-center">
          {/* Watercolour heart at top center */}
          <div
            aria-hidden="true"
            dir="ltr"
            className="watercolor-heart mb-4"
            style={heartStyle}
          />

          {/* Subtle recipient eyebrow */}
          <p
            className="text-xs font-semibold tracking-wider mb-5"
            style={{ color: safeAccent }}
          >
            إلى {recipientName}
          </p>

          {/* Main calligraphic letter text */}
          <div className="font-calligraphy text-[22px] leading-[2.1] text-[#1E1B19] text-center whitespace-pre-wrap break-words w-full">
            {letterText}
          </div>

          {/* Delicate gold divider */}
          <div
            aria-hidden="true"
            className="mt-8 mb-5 flex items-center justify-center gap-3 w-40"
          >
            <span className="h-px flex-1 bg-[#C8A46A]/55" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#C8A46A]" />
            <span className="h-px flex-1 bg-[#C8A46A]/55" />
          </div>

          {/* Date in Arabic-Indic digits */}
          <time className="text-sm font-medium tracking-[0.22em] text-[#1E1B19]/70">
            {arabicDate}
          </time>

          {/* Optional days-together counter */}
          {daysTogether !== null ? (
            <p className="mt-2.5 text-xs font-medium text-[#1E1B19]/60">
              {formatDaysTogetherArabic(daysTogether)}
            </p>
          ) : null}

          {/* Sender signature in Great Vibes */}
          <p
            dir={isLatinSender ? "ltr" : "rtl"}
            className={`${
              isLatinSender
                ? "font-signature text-[38px]"
                : "font-calligraphy text-[24px]"
            } mt-3 leading-tight`}
            style={{ color: safeAccent }}
          >
            {senderName}
          </p>
        </div>
      </motion.article>
    </section>
  );
}
