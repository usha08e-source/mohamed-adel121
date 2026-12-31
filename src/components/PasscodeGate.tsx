"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { KeyRound, Loader2, Lock } from "lucide-react";
import { verifyPasscodeAction } from "@/actions/passcode";
import { DEFAULT_COVER_PHOTO_PATH } from "@/lib/defaults";
import { normalizeHexColor, resolveDisplayMediaUrl } from "@/lib/validation";

interface PasscodeGateProps {
  recipientName: string;
  question: string;
  hint: string | null;
  coverPhotoUrl: string | null;
  accentColor: string;
  reducedMotion: boolean;
  preview?: boolean;
  onUnlock: () => void;
}

export function PasscodeGate({
  recipientName,
  question,
  hint,
  coverPhotoUrl,
  accentColor,
  reducedMotion,
  preview = false,
  onUnlock,
}: PasscodeGateProps) {
  const [answer, setAnswer] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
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

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);

    if (preview) {
      onUnlock();
      return;
    }

    if (!answer.trim()) {
      setErrorMsg("يرجى كتابة الإجابة أولاً");
      setShakeKey((k) => k + 1);
      return;
    }

    setIsChecking(true);
    try {
      const result = await verifyPasscodeAction(answer);
      if (result.ok && result.data?.unlocked) {
        onUnlock();
        return;
      }
      setErrorMsg(result.error ?? "جرّبي مرة أخرى… أنا واثق إنك فاكرة");
      setShakeKey((k) => k + 1);
    } catch {
      setErrorMsg("حدث خطأ بسيط، حاولي مرة أخرى");
      setShakeKey((k) => k + 1);
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <section
      aria-label="قفل الرسالة"
      className="relative w-full min-h-[100dvh] flex items-center justify-center overflow-hidden bg-[#14100F] px-5"
      style={{ minHeight: preview ? "844px" : "100dvh" }}
    >
      {/* Background cover photo (dimmed & blurred slightly behind lock card) */}
      <div className="absolute inset-0 overflow-hidden">
        <Image
          src={displaySrc}
          alt="خلفية الرسالة"
          fill
          priority
          unoptimized={shouldBypassOptimizer}
          sizes="(max-width: 480px) 100vw, 480px"
          className="object-cover grayscale blur-[3px] scale-105 brightness-[0.42]"
          onError={() => setImageError(true)}
        />
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(circle at 50% 45%, ${safeAccent}55 0%, rgba(20,16,15,0.88) 72%)`,
          }}
        />
      </div>

      <motion.div
        key={shakeKey}
        initial={shakeKey > 0 && !reducedMotion ? { x: 0 } : { opacity: 0, y: 18 }}
        animate={
          shakeKey > 0 && !reducedMotion
            ? { x: [0, -8, 8, -5, 5, 0], opacity: 1, y: 0 }
            : { opacity: 1, y: 0 }
        }
        transition={{ duration: shakeKey > 0 ? 0.4 : 0.55 }}
        className="paper-grain relative z-10 w-full max-w-[360px] rounded-[16px] bg-[#F3EDE3] text-[#1E1B19] p-7 text-center shadow-[0_28px_70px_-18px_rgba(0,0,0,0.82)] border border-[#C8A46A]/55"
      >
        <div
          className="mx-auto mb-4 w-12 h-12 rounded-full flex items-center justify-center text-[#F3EDE3] shadow-lg border border-[#C8A46A]/70"
          style={{ backgroundColor: safeAccent }}
        >
          <Lock className="w-5 h-5" />
        </div>

        <p
          className="font-calligraphy text-[22px] leading-snug mb-1"
          style={{ color: safeAccent }}
        >
          رسالة خاصة إلى {recipientName}
        </p>
        <p className="text-sm text-[#1E1B19]/75 mb-5">{question}</p>

        <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
          <input
            type="text"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="اكتبي الإجابة هنا..."
            autoComplete="off"
            className="focus-gold w-full min-h-[46px] rounded-[10px] border border-[#1E1B19]/20 bg-white px-4 text-center text-sm font-medium text-[#1E1B19] placeholder:text-[#1E1B19]/40"
          />

          {errorMsg ? (
            <p
              role="alert"
              className="text-xs font-semibold text-[#4A1220] bg-[#4A1220]/10 rounded-[8px] px-3 py-2"
            >
              {errorMsg}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={isChecking}
            className="focus-gold w-full min-h-[46px] rounded-full text-sm font-bold text-[#F3EDE3] inline-flex items-center justify-center gap-2 border border-[#C8A46A]/65 shadow-md transition-opacity hover:opacity-95 disabled:opacity-70 cursor-pointer"
            style={{ backgroundColor: safeAccent }}
          >
            {isChecking ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>جاري التأكد...</span>
              </>
            ) : (
              <>
                <KeyRound className="w-4 h-4" />
                <span>{preview ? "تخطّي القفل (معاينة)" : "افتحي الرسالة"}</span>
              </>
            )}
          </button>
        </form>

        {hint ? (
          <div className="mt-4">
            {showHint ? (
              <p className="text-xs text-[#1E1B19]/65 leading-relaxed">
                تلميح: {hint}
              </p>
            ) : (
              <button
                type="button"
                onClick={() => setShowHint(true)}
                className="focus-gold min-h-[36px] text-xs font-semibold underline underline-offset-4 text-[#1E1B19]/60 hover:text-[#1E1B19] cursor-pointer"
              >
                أحتاج تلميحاً صغيراً
              </button>
            )}
          </div>
        ) : null}
      </motion.div>
    </section>
  );
}
