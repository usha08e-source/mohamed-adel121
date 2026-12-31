"use client";

import { useEffect, useRef, useState } from "react";
import { Howl } from "howler";
import { Play, Square } from "lucide-react";
import { toast } from "sonner";
import { normalizeHexColor, resolveDisplayMediaUrl } from "@/lib/validation";

interface TurntableStageProps {
  songUrl: string | null;
  songTitle: string | null;
  accentColor: string;
  reducedMotion: boolean;
  preview?: boolean;
  onPlayEngage?: () => void;
}

export function TurntableStage({
  songUrl,
  songTitle,
  accentColor,
  reducedMotion,
  preview = false,
  onPlayEngage,
}: TurntableStageProps) {
  const howlRef = useRef<Howl | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const safeAccent = normalizeHexColor(accentColor);
  const validSongUrl = resolveDisplayMediaUrl(songUrl, preview);
  const hasSong = Boolean(validSongUrl);

  // Clean up Howler instance when song changes or component unmounts
  useEffect(() => {
    return () => {
      if (howlRef.current) {
        howlRef.current.unload();
        howlRef.current = null;
      }
      setIsPlaying(false);
      setIsLoading(false);
    };
  }, [validSongUrl]);

  const handleTogglePlay = () => {
    if (!hasSong || !validSongUrl) return;

    onPlayEngage?.();

    if (preview) {
      toast.info("تشغيل الصوت متاح في صفحة الرسالة الحقيقية");
      setIsPlaying((prev) => !prev);
      return;
    }

    if (howlRef.current) {
      if (isPlaying) {
        howlRef.current.pause();
        setIsPlaying(false);
      } else {
        howlRef.current.play();
        setIsPlaying(true);
      }
      return;
    }

    setIsLoading(true);
    const sound = new Howl({
      src: [validSongUrl],
      format: ["mp3", "mpeg"],
      html5: true,
      loop: true,
      preload: true,
      onplay: () => {
        setIsLoading(false);
        setIsPlaying(true);
      },
      onpause: () => {
        setIsPlaying(false);
      },
      onstop: () => {
        setIsPlaying(false);
      },
      onend: () => {
        setIsPlaying(false);
      },
      onloaderror: (_id, err) => {
        console.warn("[TurntableStage] Audio load error:", err, validSongUrl);
        setIsLoading(false);
        setIsPlaying(false);
        howlRef.current?.unload();
        howlRef.current = null;
        toast.error("تعذر تحميل الأغنية الآن");
      },
      onplayerror: (_id, err) => {
        console.warn("[TurntableStage] Audio play error:", err, validSongUrl);
        setIsLoading(false);
        setIsPlaying(false);
        toast.error("اضغط مرة أخرى لتشغيل الأغنية");
      },
    });

    howlRef.current = sound;
    sound.play();
  };

  return (
    <section
      aria-label="مشغل الموسيقى"
      className="relative w-full px-5 pt-4 pb-12 flex flex-col items-center"
    >
      <div className="w-full rounded-[18px] bg-[#1C1614] border border-[#C8A46A]/35 p-6 shadow-[0_24px_60px_-18px_rgba(0,0,0,0.78)] flex flex-col items-center">
        {/* Turntable deck */}
        <div
          dir="ltr"
          className="relative w-[264px] h-[236px] rounded-[14px] bg-gradient-to-br from-[#2B201C] via-[#1E1715] to-[#130E0D] border border-[#C8A46A]/30 shadow-[inset_0_2px_10px_rgba(255,255,255,0.06),0_16px_34px_rgba(0,0,0,0.55)] flex items-center justify-start ps-5 overflow-hidden"
        >
          {/* Decorative corner screws */}
          <span
            aria-hidden="true"
            className="absolute top-3 start-3 w-2 h-2 rounded-full bg-[#C8A46A]/45"
          />
          <span
            aria-hidden="true"
            className="absolute top-3 end-3 w-2 h-2 rounded-full bg-[#C8A46A]/45"
          />
          <span
            aria-hidden="true"
            className="absolute bottom-3 start-3 w-2 h-2 rounded-full bg-[#C8A46A]/45"
          />
          <span
            aria-hidden="true"
            className="absolute bottom-3 end-3 w-2 h-2 rounded-full bg-[#C8A46A]/45"
          />

          {/* Vinyl platter + disc */}
          <div className="relative w-[196px] h-[196px] rounded-full bg-[#0F0C0B] p-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.65),0_0_0_1px_rgba(200,164,106,0.2)] flex items-center justify-center">
            <div
              className={`relative w-full h-full rounded-full vinyl-grooves flex items-center justify-center ${
                isPlaying && !reducedMotion ? "vinyl-spin" : ""
              }`}
            >
              {/* Gold centre label */}
              <div
                className="relative w-[68px] h-[68px] rounded-full border border-[#E5C993]/75 shadow-[inset_0_2px_6px_rgba(255,255,255,0.35),0_2px_10px_rgba(0,0,0,0.45)] flex items-center justify-center"
                style={{
                  background:
                    "radial-gradient(circle at 35% 30%, #DFC086 0%, #C8A46A 55%, #8C6A36 100%)",
                }}
              >
                <div
                  className="w-[54px] h-[54px] rounded-full border border-[#1E1B19]/25 flex flex-col items-center justify-start pt-1.5"
                  style={{ backgroundColor: "rgba(200,164,106,0.25)" }}
                >
                  <span
                    className="text-[7px] font-bold tracking-widest uppercase leading-none"
                    style={{ color: safeAccent }}
                  >
                    SIDE A
                  </span>
                </div>
                {/* Spindle hole */}
                <span className="absolute w-3 h-3 rounded-full bg-[#14100F] border border-[#F3EDE3]/35" />
              </div>
            </div>
          </div>

          {/* Tonearm assembly (rotated rounded rectangle) */}
          <div
            aria-hidden="true"
            className="absolute top-[22px] end-[18px] w-[42px] h-[42px] rounded-full bg-gradient-to-br from-[#3C312D] to-[#1A1412] border border-[#C8A46A]/55 shadow-lg flex items-center justify-center"
          >
            <div className="w-[18px] h-[18px] rounded-full bg-[#C8A46A] shadow-inner" />
            <div
              className="absolute top-[19px] start-[19px] w-[6px] h-[132px] origin-top rounded-full bg-gradient-to-b from-[#DFC086] via-[#C8A46A] to-[#8C6A36] shadow-[0_6px_14px_rgba(0,0,0,0.65)] transition-transform duration-700 ease-out"
              style={{
                transform: isPlaying ? "rotate(26deg)" : "rotate(8deg)",
              }}
            >
              {/* Cartridge head */}
              <div className="absolute -bottom-2 -start-[5px] w-[16px] h-[24px] rounded-[4px] bg-[#1E1B19] border border-[#C8A46A]/70 shadow-md" />
            </div>
          </div>
        </div>

        {/* Optional song title */}
        {hasSong && songTitle ? (
          <p className="mt-5 text-xs font-medium text-[#C8A46A] tracking-wide text-center line-clamp-1">
            {songTitle}
          </p>
        ) : null}

        {/* Play / Pause button OR «بدون موسيقى» caption */}
        {hasSong ? (
          <button
            type="button"
            onClick={handleTogglePlay}
            disabled={isLoading}
            className="focus-gold mt-5 inline-flex items-center justify-center gap-2.5 min-h-[46px] px-7 rounded-full text-sm font-semibold text-[#F3EDE3] border border-[#C8A46A]/65 shadow-[0_10px_28px_-10px_rgba(0,0,0,0.75)] transition-transform active:scale-[0.97] hover:brightness-110 cursor-pointer disabled:opacity-70"
            style={{ backgroundColor: safeAccent }}
          >
            {isPlaying ? (
              <>
                <Square className="w-4 h-4 fill-current" />
                <span>إيقاف</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>{isLoading ? "جاري التحميل..." : "اضغط هنا للاستماع"}</span>
              </>
            )}
          </button>
        ) : (
          <p className="mt-5 text-sm font-medium text-[#F3EDE3]/60">
            بدون موسيقى
          </p>
        )}
      </div>
    </section>
  );
}
