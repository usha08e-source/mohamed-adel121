"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { toArabicDigits } from "@/lib/digits";
import { normalizeHexColor } from "@/lib/validation";
import type { MemoryItem } from "@/types/letter";

interface MemoriesCarouselProps {
  memories: MemoryItem[];
  accentColor: string;
}

export function MemoriesCarousel({
  memories,
  accentColor,
}: MemoriesCarouselProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [selected, setSelected] = useState<MemoryItem | null>(null);

  const safeAccent = normalizeHexColor(accentColor);
  const validMemories = memories.filter((m) => m.url && m.url.trim() !== "");
  if (validMemories.length === 0) return null;

  const handleScroll = () => {
    const el = scrollerRef.current;
    if (!el) return;
    const cardWidth = el.clientWidth * 0.84 + 14;
    const rawIdx = Math.round(Math.abs(el.scrollLeft) / cardWidth);
    const clamped = Math.max(0, Math.min(validMemories.length - 1, rawIdx));
    setActiveIndex(clamped);
  };

  const scrollToIndex = (nextIdx: number) => {
    const el = scrollerRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(validMemories.length - 1, nextIdx));
    const cards = el.querySelectorAll<HTMLElement>("[data-memory-card]");
    const target = cards[clamped];
    if (target) {
      target.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "center",
      });
    }
    setActiveIndex(clamped);
  };

  return (
    <section
      aria-label="صور وذكريات"
      className="relative w-full pt-4 pb-10 flex flex-col items-center"
    >
      <div className="flex items-center gap-3 w-full px-5 mb-2">
        <span className="h-px flex-1 bg-[#C8A46A]/35" />
        <h2 className="font-calligraphy text-[22px] text-[#F3EDE3] whitespace-nowrap">
          ذكرياتنا الجميلة
        </h2>
        <span className="h-px flex-1 bg-[#C8A46A]/35" />
      </div>

      {validMemories.length > 1 ? (
        <p className="text-xs text-[#F3EDE3]/55 mb-5 text-center px-5">
          اسحبي الصور يميناً ويساراً لتتصفّحيها
        </p>
      ) : (
        <div className="mb-4" />
      )}

      {/* Horizontal snap-scroll track */}
      <div className="relative w-full">
        <div
          ref={scrollerRef}
          onScroll={handleScroll}
          className="flex gap-3.5 overflow-x-auto snap-x snap-mandatory px-6 pb-3 scroll-smooth"
          style={{
            scrollbarWidth: "none",
            WebkitOverflowScrolling: "touch",
          }}
        >
          {validMemories.map((item, idx) => (
            <button
              key={item.id}
              data-memory-card
              type="button"
              onClick={() => setSelected(item)}
              className="focus-gold paper-grain shrink-0 w-[82%] max-w-[300px] snap-center rounded-[14px] bg-[#F3EDE3] p-3 pb-5 shadow-[0_22px_50px_-16px_rgba(0,0,0,0.75)] border border-[#C8A46A]/45 text-center cursor-pointer transition-transform active:scale-[0.99]"
            >
              <div className="relative w-full aspect-[4/5] rounded-[9px] overflow-hidden bg-[#1E1B19]/10">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.url}
                  alt={item.caption || `ذكرى ${toArabicDigits(idx + 1)}`}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>

              {item.caption ? (
                <p className="font-calligraphy mt-3.5 text-[18px] leading-relaxed text-[#1E1B19] line-clamp-2 px-1">
                  {item.caption}
                </p>
              ) : null}

              {item.date ? (
                <time className="mt-1 block text-[11px] font-medium tracking-[0.16em] text-[#1E1B19]/55">
                  {toArabicDigits(item.date)}
                </time>
              ) : null}
            </button>
          ))}
        </div>

        {/* Arrow controls + pagination dots */}
        {validMemories.length > 1 ? (
          <div className="mt-3 px-5 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => scrollToIndex(activeIndex - 1)}
              disabled={activeIndex === 0}
              aria-label="الصورة السابقة"
              className="focus-gold w-10 h-10 rounded-full border border-[#C8A46A]/45 bg-[#1C1614] text-[#F3EDE3] inline-flex items-center justify-center transition-opacity disabled:opacity-30 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2">
              {validMemories.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToIndex(idx)}
                  aria-label={`الذهاب إلى الصورة ${toArabicDigits(idx + 1)}`}
                  className="focus-gold h-2 rounded-full transition-all cursor-pointer"
                  style={{
                    width: activeIndex === idx ? "22px" : "8px",
                    backgroundColor:
                      activeIndex === idx ? "#C8A46A" : "rgba(243,237,227,0.28)",
                  }}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => scrollToIndex(activeIndex + 1)}
              disabled={activeIndex === validMemories.length - 1}
              aria-label="الصورة التالية"
              className="focus-gold w-10 h-10 rounded-full border border-[#C8A46A]/45 bg-[#1C1614] text-[#F3EDE3] inline-flex items-center justify-center transition-opacity disabled:opacity-30 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        ) : null}
      </div>

      {/* Lightbox modal */}
      <AnimatePresence>
        {selected ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/88 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setSelected(null)}
          >
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="إغلاق الصورة"
              className="focus-gold fixed top-5 end-5 z-10 w-11 h-11 rounded-full bg-[#1E1B19]/85 border border-[#C8A46A]/55 text-[#F3EDE3] inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="paper-grain w-full max-w-[390px] rounded-[16px] bg-[#F3EDE3] p-3 pb-5 border border-[#C8A46A]/55 shadow-2xl text-center"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-full max-h-[68vh] overflow-hidden rounded-[10px] bg-[#14100F]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selected.url}
                  alt={selected.caption || "ذكرى"}
                  className="w-full h-full max-h-[68vh] object-contain"
                />
              </div>
              {selected.caption ? (
                <p
                  className="font-calligraphy mt-4 text-[20px] leading-relaxed"
                  style={{ color: safeAccent }}
                >
                  {selected.caption}
                </p>
              ) : null}
              {selected.date ? (
                <time className="mt-1 block text-xs tracking-[0.18em] text-[#1E1B19]/60">
                  {toArabicDigits(selected.date)}
                </time>
              ) : null}
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
