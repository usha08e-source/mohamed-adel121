"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { DEFAULT_COVER_PHOTO_PATH } from "@/lib/defaults";
import { normalizeHexColor, resolveDisplayMediaUrl } from "@/lib/validation";

interface EnvelopeStageProps {
  recipientName: string;
  senderName: string;
  coverPhotoUrl: string | null;
  accentColor: string;
  isOpened: boolean;
  isOpening: boolean;
  reducedMotion: boolean;
  preview?: boolean;
  onTapOpen: () => void;
}

export function EnvelopeStage({
  recipientName,
  senderName,
  coverPhotoUrl,
  accentColor,
  isOpened,
  isOpening,
  reducedMotion,
  preview = false,
  onTapOpen,
}: EnvelopeStageProps) {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [coverPhotoUrl]);

  const safeAccent = normalizeHexColor(accentColor);
  const resolvedUrl = resolveDisplayMediaUrl(coverPhotoUrl, preview);
  const displaySrc =
    !imageError && resolvedUrl ? resolvedUrl : DEFAULT_COVER_PHOTO_PATH;
  const shouldBypassOptimizer =
    displaySrc.startsWith("blob:") ||
    displaySrc.endsWith(".svg") ||
    displaySrc.startsWith("/api/media/") ||
    displaySrc.startsWith("http://31.220.93.65");

  const isLatinSender = /^[A-Za-z\s.'-]+$/.test(senderName.trim());

  return (
    <section
      aria-label="غلاف الرسالة"
      className="relative w-full min-h-[100dvh] flex items-center justify-center overflow-hidden bg-[#14100F]"
      style={{
        minHeight: preview ? "844px" : "100dvh",
      }}
    >
      {/* Full-bleed black-and-white cinematic cover photo */}
      <div className="absolute inset-0 overflow-hidden">
        <div
          className={`relative w-full h-full ${reducedMotion ? "" : "ken-burns"}`}
        >
          <Image
            src={displaySrc}
            alt="صورة الغلاف"
            fill
            priority
            unoptimized={shouldBypassOptimizer}
            sizes="(max-width: 480px) 100vw, 480px"
            className="object-cover grayscale contrast-[1.08] brightness-[0.68]"
            onError={() => setImageError(true)}
          />
        </div>
        {/* Atmospheric warm dark vignettes */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(180deg, rgba(20,16,15,0.62) 0%, rgba(20,16,15,0.22) 38%, rgba(20,16,15,0.58) 72%, rgba(20,16,15,0.98) 100%)",
          }}
        />
        <div
          className="absolute inset-0 pointer-events-none opacity-45"
          style={{
            background: `radial-gradient(circle at 50% 56%, ${safeAccent}66 0%, transparent 62%)`,
          }}
        />
      </div>

      {/* Vertical script word «لمن أحب» on the outer edge */}
      <span
        aria-hidden="true"
        className="font-calligraphy pointer-events-none select-none absolute top-1/2 end-4 -translate-y-1/2 rotate-90 origin-center text-[15px] tracking-[0.18em] text-[#F3EDE3]/30 whitespace-nowrap"
      >
        لمن أحب
      </span>

      {/* Envelope positioned at ~55% height */}
      <div className="absolute inset-x-0 top-[55%] -translate-y-1/2 flex flex-col items-center px-6">
        <motion.button
          type="button"
          onClick={onTapOpen}
          disabled={isOpening || isOpened}
          aria-label={`افتح الرسالة إلى ${recipientName}`}
          className="focus-gold group relative w-full max-w-[320px] min-h-[214px] cursor-pointer select-none rounded-[10px] border-0 bg-transparent p-0 text-center disabled:cursor-default"
          style={{ perspective: 1000 }}
          initial={false}
          animate={
            isOpening || isOpened
              ? { opacity: 0, scale: 0.96, y: 12 }
              : { opacity: 1, scale: 1, y: 0 }
          }
          transition={{
            duration: reducedMotion ? 0 : 0.34,
            delay: isOpening || isOpened ? (reducedMotion ? 0 : 0.28) : 0,
            ease: [0.22, 1, 0.36, 1],
          }}
          whileHover={
            !isOpening && !isOpened && !reducedMotion
              ? { y: -3, transition: { duration: 0.25 } }
              : undefined
          }
          whileTap={
            !isOpening && !isOpened && !reducedMotion
              ? { scale: 0.985 }
              : undefined
          }
        >
          {/* Envelope outer shadow + body back */}
          <div
            className="relative w-full h-[214px] rounded-[10px] shadow-[0_30px_70px_-16px_rgba(0,0,0,0.85),0_0_0_1px_rgba(200,164,106,0.45)]"
            style={{ backgroundColor: safeAccent }}
          >
            {/* Cream peeking card */}
            <motion.div
              className="paper-grain absolute inset-x-[14px] -top-[42px] h-[156px] rounded-t-[8px] rounded-b-[4px] bg-[#F3EDE3] border border-[#C8A46A]/55 shadow-[0_-6px_24px_rgba(0,0,0,0.28)] flex flex-col items-center justify-start pt-5 px-4 overflow-hidden"
              initial={false}
              animate={
                isOpening || isOpened
                  ? { y: -40, opacity: 0 }
                  : { y: 0, opacity: 1 }
              }
              transition={{
                duration: reducedMotion ? 0 : 0.44,
                delay: reducedMotion ? 0 : 0.14,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <span className="font-calligraphy text-[24px] leading-snug text-[#1E1B19]">
                إلى {recipientName}
              </span>
              <span
                dir={isLatinSender ? "ltr" : "rtl"}
                className={`${
                  isLatinSender ? "font-signature text-[28px]" : "font-calligraphy text-[16px]"
                } mt-0.5 leading-none`}
                style={{ color: safeAccent }}
              >
                {senderName}
              </span>
            </motion.div>

            {/* Envelope front pocket with lace texture & gold hairline border */}
            <div
              className="envelope-lace absolute inset-0 rounded-[10px] border border-[#C8A46A]/65 overflow-hidden"
              style={{
                backgroundColor: safeAccent,
                clipPath: "polygon(0 28%, 50% 62%, 100% 28%, 100% 100%, 0 100%)",
              }}
            >
              {/* Soft diagonal fold lighting */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    "linear-gradient(135deg, rgba(255,255,255,0.09) 0%, transparent 48%, rgba(0,0,0,0.28) 100%)",
                }}
              />
            </div>

            {/* Gold hairline diagonal crease lines */}
            <svg
              aria-hidden="true"
              viewBox="0 0 320 214"
              className="pointer-events-none absolute inset-0 w-full h-full rounded-[10px]"
            >
              <path
                d="M0 214 L160 116 L320 214"
                fill="none"
                stroke="#C8A46A"
                strokeWidth="0.9"
                strokeOpacity="0.45"
              />
              <path
                d="M0 60 L160 133 L320 60"
                fill="none"
                stroke="#C8A46A"
                strokeWidth="0.7"
                strokeOpacity="0.35"
              />
            </svg>

            {/* Top flap rotating along top edge */}
            <motion.div
              className="absolute inset-x-0 top-0 h-[136px] origin-top z-20"
              style={{
                transformStyle: "preserve-3d",
                transformOrigin: "top center",
              }}
              initial={false}
              animate={
                isOpening || isOpened ? { rotateX: -170 } : { rotateX: 0 }
              }
              transition={{
                duration: reducedMotion ? 0 : 0.45,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <div
                className="envelope-lace w-full h-full border-t border-x border-[#C8A46A]/65 rounded-t-[10px] shadow-[0_12px_28px_rgba(0,0,0,0.36)]"
                style={{
                  backgroundColor: safeAccent,
                  clipPath: "polygon(0 0, 100% 0, 50% 98%)",
                  backfaceVisibility: "hidden",
                }}
              >
                <div
                  className="w-full h-full"
                  style={{
                    background:
                      "linear-gradient(180deg, rgba(255,255,255,0.1) 0%, rgba(0,0,0,0.22) 100%)",
                  }}
                />
              </div>
              {/* Inner flap lining visible when rotating open */}
              <div
                className="absolute inset-0 rounded-t-[10px]"
                style={{
                  backgroundColor: "#E8DFCF",
                  clipPath: "polygon(0 0, 100% 0, 50% 98%)",
                  transform: "rotateX(180deg)",
                  backfaceVisibility: "hidden",
                }}
              />
            </motion.div>

            {/* Wax seal at flap tip */}
            <motion.div
              aria-hidden="true"
              className="absolute start-1/2 top-[120px] -translate-x-1/2 rtl:translate-x-1/2 -translate-y-1/2 z-30 flex items-center justify-center w-[54px] h-[54px] rounded-full shadow-[0_6px_18px_rgba(0,0,0,0.55),inset_0_2px_4px_rgba(255,244,214,0.45),inset_0_-3px_6px_rgba(74,18,32,0.4)] border border-[#E5C993]/75"
              style={{
                background:
                  "radial-gradient(circle at 35% 30%, #DFC086 0%, #C8A46A 48%, #8F6D39 100%)",
              }}
              initial={false}
              animate={
                isOpening || isOpened
                  ? { scale: 1.28, opacity: 0, rotate: -14 }
                  : { scale: 1, opacity: 1, rotate: 0 }
              }
              transition={{
                duration: reducedMotion ? 0 : 0.24,
                ease: [0.4, 0, 0.2, 1],
              }}
            >
              <div className="w-[40px] h-[40px] rounded-full border border-[#6B4E23]/45 flex items-center justify-center">
                <svg
                  viewBox="0 0 24 24"
                  className="w-5 h-5"
                  fill={safeAccent}
                  opacity="0.88"
                >
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                </svg>
              </div>
            </motion.div>
          </div>
        </motion.button>

        {/* Pulsing hint under the envelope */}
        <motion.p
          className={`${
            isOpening || isOpened ? "" : "hint-pulse"
          } mt-8 text-sm font-medium text-[#F3EDE3]/90 tracking-wide text-center`}
          initial={false}
          animate={
            isOpening || isOpened ? { opacity: 0, y: 8 } : { opacity: 1, y: 0 }
          }
          transition={{ duration: reducedMotion ? 0 : 0.22 }}
        >
          اضغط على الظرف لتفتح الرسالة
        </motion.p>
      </div>
    </section>
  );
}
