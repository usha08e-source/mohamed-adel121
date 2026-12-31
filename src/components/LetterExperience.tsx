"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { recordLetterViewAction } from "@/actions/views";
import { toArabicDigits } from "@/lib/digits";
import type { LetterFormValues, LetterRow } from "@/types/letter";
import { EnvelopeStage } from "./EnvelopeStage";
import { FinalMessage } from "./FinalMessage";
import { LetterStage } from "./LetterStage";
import { LoveReasons } from "./LoveReasons";
import { MemoriesCarousel } from "./MemoriesCarousel";
import { PasscodeGate } from "./PasscodeGate";
import { PetalsBurst } from "./PetalsBurst";
import { ReplyDrawer } from "./ReplyDrawer";
import { ShareFooter } from "./ShareFooter";
import { TurntableStage } from "./TurntableStage";

interface LetterExperienceProps {
  letter: LetterRow | LetterFormValues;
  preview?: boolean;
}

const SESSION_VIEW_KEY = "arabic_eletter_view_logged_v1";
const SESSION_UNLOCK_KEY = "arabic_eletter_unlocked_v1";

export function LetterExperience({
  letter,
  preview = false,
}: LetterExperienceProps) {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [isUnlocked, setIsUnlocked] = useState(!letter.passcode_enabled);
  const [isOpening, setIsOpening] = useState(false);
  const [isOpened, setIsOpened] = useState(false);
  const [showPetals, setShowPetals] = useState(false);
  const [stage, setStage] = useState<1 | 2 | 3>(1);

  const stage2Ref = useRef<HTMLDivElement | null>(null);
  const stage3Ref = useRef<HTMLDivElement | null>(null);

  // Sync passcode gate with sessionStorage (real mode) or toggle (preview mode)
  useEffect(() => {
    if (!letter.passcode_enabled) {
      setIsUnlocked(true);
      return;
    }
    if (preview) {
      setIsUnlocked(false);
      return;
    }
    try {
      if (window.sessionStorage.getItem(SESSION_UNLOCK_KEY) === "1") {
        setIsUnlocked(true);
      }
    } catch {
      // sessionStorage may be unavailable
    }
  }, [letter.passcode_enabled, preview]);

  // Respect prefers-reduced-motion: skip envelope animation and show open state (when unlocked)
  useEffect(() => {
    if (prefersReducedMotion && !preview && isUnlocked) {
      setIsOpened(true);
      setStage(2);
    }
  }, [prefersReducedMotion, preview, isUnlocked]);

  // Track which stage is currently in view for the counter pill
  useEffect(() => {
    if (!isOpened) return;

    const stage2El = stage2Ref.current;
    const stage3El = stage3Ref.current;
    if (!stage2El || !stage3El) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === stage3El && entry.isIntersecting) {
            setStage(3);
          } else if (
            entry.target === stage2El &&
            entry.isIntersecting &&
            entry.intersectionRatio > 0.35
          ) {
            setStage(2);
          }
        }
      },
      {
        threshold: [0.25, 0.45, 0.65],
      }
    );

    observer.observe(stage2El);
    observer.observe(stage3El);

    return () => observer.disconnect();
  }, [isOpened]);

  const logViewOncePerSession = () => {
    if (preview || typeof window === "undefined") return;
    try {
      if (window.sessionStorage.getItem(SESSION_VIEW_KEY) === "1") return;
      window.sessionStorage.setItem(SESSION_VIEW_KEY, "1");
    } catch {
      // sessionStorage might be unavailable in strict private mode
    }
    void recordLetterViewAction();
  };

  const handleUnlock = () => {
    setIsUnlocked(true);
    if (!preview && typeof window !== "undefined") {
      try {
        window.sessionStorage.setItem(SESSION_UNLOCK_KEY, "1");
      } catch {
        // ignore storage restrictions
      }
    }
  };

  const handleOpenEnvelope = () => {
    if (isOpening || isOpened) return;
    logViewOncePerSession();

    if (prefersReducedMotion) {
      setIsOpened(true);
      setStage(2);
      return;
    }

    setIsOpening(true);
    setShowPetals(true);
    setStage(2);

    window.setTimeout(() => {
      setIsOpened(true);
      setIsOpening(false);
      window.requestAnimationFrame(() => {
        stage2Ref.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
    }, 620);

    window.setTimeout(() => {
      setShowPetals(false);
    }, 6500);
  };

  const stageLabel = `${toArabicDigits(stage)} من ${toArabicDigits(3)}`;

  return (
    <div
      className={`relative w-full min-h-dvh bg-[#14100F] flex justify-center overflow-x-clip ${
        preview ? "min-h-[844px]" : ""
      }`}
    >
      {/* Gentle falling petals / gold sparkles right after opening */}
      <PetalsBurst
        active={showPetals}
        accentColor={letter.accent_color}
        reducedMotion={prefersReducedMotion}
      />

      <main className="relative w-full max-w-[480px] min-h-dvh bg-[#14100F] overflow-x-clip">
        {/* Optional romantic passcode lock before the envelope */}
        {!isUnlocked && letter.passcode_enabled ? (
          <PasscodeGate
            recipientName={letter.recipient_name}
            question={letter.passcode_question}
            hint={letter.passcode_hint}
            coverPhotoUrl={letter.cover_photo_url}
            accentColor={letter.accent_color}
            reducedMotion={prefersReducedMotion}
            preview={preview}
            onUnlock={handleUnlock}
          />
        ) : (
          <>
            {/* Counter pill «١ من ٣», updating per stage */}
            <div
              aria-live="polite"
              className={`${
                preview ? "sticky h-0 overflow-visible" : "fixed"
              } top-4 z-40 flex justify-center pointer-events-none w-full`}
            >
              <span className="inline-flex items-center px-3.5 py-1 h-7 rounded-full text-xs font-semibold tracking-wide bg-[#14100F]/72 backdrop-blur-md text-[#F3EDE3] border border-[#C8A46A]/45 shadow-lg">
                {stageLabel}
              </span>
            </div>

            {/* Stage 1: Envelope over cinematic black-and-white photo */}
            {!isOpened ? (
              <div>
                <EnvelopeStage
                  recipientName={letter.recipient_name}
                  senderName={letter.sender_name}
                  coverPhotoUrl={letter.cover_photo_url}
                  accentColor={letter.accent_color}
                  isOpened={isOpened}
                  isOpening={isOpening}
                  reducedMotion={prefersReducedMotion}
                  preview={preview}
                  onTapOpen={handleOpenEnvelope}
                />
              </div>
            ) : null}

            {/* Stage 2, Love Reasons, Stage 3, Reply & Share Footer */}
            {isOpened ? (
              <div className="w-full flex flex-col">
                <div ref={stage2Ref} className="scroll-mt-10">
                  <LetterStage
                    recipientName={letter.recipient_name}
                    senderName={letter.sender_name}
                    letterText={letter.letter_text}
                    dateLabel={letter.date_label}
                    accentColor={letter.accent_color}
                    relationshipStartDate={letter.relationship_start_date}
                    visible={isOpened}
                    reducedMotion={prefersReducedMotion}
                  />
                </div>

                {letter.love_reasons && letter.love_reasons.length > 0 ? (
                  <LoveReasons
                    reasons={letter.love_reasons}
                    accentColor={letter.accent_color}
                    reducedMotion={prefersReducedMotion}
                  />
                ) : null}

                <div ref={stage3Ref}>
                  <TurntableStage
                    songUrl={letter.song_url}
                    songTitle={letter.song_title}
                    accentColor={letter.accent_color}
                    reducedMotion={prefersReducedMotion}
                    preview={preview}
                    onPlayEngage={() => setStage(3)}
                  />
                </div>

                {letter.memories && letter.memories.length > 0 ? (
                  <MemoriesCarousel
                    memories={letter.memories}
                    accentColor={letter.accent_color}
                  />
                ) : null}

                {letter.closing_message ? (
                  <FinalMessage
                    message={letter.closing_message}
                    senderName={letter.sender_name}
                    accentColor={letter.accent_color}
                  />
                ) : null}

                <ReplyDrawer
                  accentColor={letter.accent_color}
                  preview={preview}
                />

                <ShareFooter
                  recipientName={letter.recipient_name}
                  preview={preview}
                />
              </div>
            ) : null}
          </>
        )}
      </main>
    </div>
  );
}
