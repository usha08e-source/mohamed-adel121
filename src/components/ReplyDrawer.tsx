"use client";

import { useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, MessageCircleHeart, Send, X } from "lucide-react";
import { toast } from "sonner";
import { submitReplyAction } from "@/actions/replies";
import { toArabicDigits } from "@/lib/digits";
import { normalizeHexColor } from "@/lib/validation";

interface ReplyDrawerProps {
  accentColor: string;
  preview?: boolean;
}

export function ReplyDrawer({
  accentColor,
  preview = false,
}: ReplyDrawerProps) {
  const [open, setOpen] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [sentOnce, setSentOnce] = useState(false);

  const safeAccent = normalizeHexColor(accentColor);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const clean = replyText.trim();
    if (clean.length < 2) {
      toast.error("اكتبي جملة قصيرة قبل الإرسال");
      return;
    }

    if (preview) {
      toast.success("وصلني ردك ❤️");
      setSentOnce(true);
      setReplyText("");
      setOpen(false);
      return;
    }

    setIsSending(true);
    try {
      const result = await submitReplyAction(clean);
      if (!result.ok) {
        toast.error(result.error ?? "تعذر إرسال الرد الآن");
        return;
      }
      toast.success("وصلني ردك ❤️");
      setSentOnce(true);
      setReplyText("");
      setOpen(false);
    } catch {
      toast.error("تعذر إرسال الرد الآن");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="w-full px-5 pb-6 flex justify-center">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="focus-gold min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full border border-[#C8A46A]/55 bg-[#1C1614] px-6 text-sm font-semibold text-[#F3EDE3] shadow-lg transition-colors hover:border-[#C8A46A] cursor-pointer"
      >
        <MessageCircleHeart className="w-4 h-4 text-[#C8A46A]" />
        <span>{sentOnce ? "اكتبي رداً آخر" : "اكتبي لي ردك"}</span>
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/68 backdrop-blur-xs p-4"
            onClick={() => setOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="اكتبي لي ردك"
              initial={{ opacity: 0, y: 28, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.98 }}
              transition={{ duration: 0.25 }}
              className="paper-grain relative w-full max-w-[400px] rounded-[18px] bg-[#F3EDE3] text-[#1E1B19] p-6 shadow-[0_28px_70px_-15px_rgba(0,0,0,0.75)] border border-[#C8A46A]/55"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="إغلاق"
                className="focus-gold absolute top-4 end-4 w-9 h-9 rounded-full inline-flex items-center justify-center text-[#1E1B19]/60 hover:bg-[#1E1B19]/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <h3
                className="font-calligraphy text-[24px] leading-snug mb-1"
                style={{ color: safeAccent }}
              >
                اكتبي لي ردك
              </h3>
              <p className="text-xs text-[#1E1B19]/65 mb-4">
                كلمتك الصغيرة بتوصلني لوحدي وتفضل محفوظة عندي.
              </p>

              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <textarea
                    rows={4}
                    maxLength={500}
                    required
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="اكتبي ما تشعرين به الآن..."
                    className="focus-gold w-full rounded-[12px] border border-[#1E1B19]/20 bg-white p-3.5 text-sm leading-relaxed text-[#1E1B19] resize-none"
                  />
                  <div className="mt-1 flex justify-end text-[11px] text-[#1E1B19]/50">
                    {toArabicDigits(replyText.trim().length)} / {toArabicDigits(500)}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSending}
                  className="focus-gold w-full min-h-[46px] rounded-full text-sm font-bold text-[#F3EDE3] inline-flex items-center justify-center gap-2 border border-[#C8A46A]/65 transition-opacity hover:opacity-95 disabled:opacity-70 cursor-pointer"
                  style={{ backgroundColor: safeAccent }}
                >
                  {isSending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>جاري الإرسال...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>إرسال الرد</span>
                    </>
                  )}
                </button>
              </form>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
