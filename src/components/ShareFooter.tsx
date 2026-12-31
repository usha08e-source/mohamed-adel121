"use client";

import { Copy, Share2 } from "lucide-react";
import { toast } from "sonner";

interface ShareFooterProps {
  recipientName: string;
  preview?: boolean;
}

export function ShareFooter({
  recipientName,
  preview = false,
}: ShareFooterProps) {
  const getCurrentUrl = () => {
    if (typeof window === "undefined") return "";
    return window.location.origin;
  };

  const handleCopy = async () => {
    if (preview) {
      toast.success("تم نسخ الرابط");
      return;
    }

    const url = window.location.href || getCurrentUrl();
    try {
      await navigator.clipboard.writeText(url);
      toast.success("تم نسخ الرابط");
    } catch {
      const temp = document.createElement("textarea");
      temp.value = url;
      temp.setAttribute("readonly", "true");
      temp.style.position = "fixed";
      temp.style.opacity = "0";
      document.body.appendChild(temp);
      temp.select();
      document.execCommand("copy");
      document.body.removeChild(temp);
      toast.success("تم نسخ الرابط");
    }
  };

  const handleShare = async () => {
    if (preview) {
      toast.info("المشاركة متاحة من صفحة الرسالة");
      return;
    }

    const url = window.location.href || getCurrentUrl();
    const shareText = `رسالة خاصة إلى ${recipientName}`;

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: shareText,
          text: shareText,
          url,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
      }
    }

    const waUrl = `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${url}`)}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <footer className="w-full px-5 pt-2 pb-12 flex flex-col items-center gap-5">
      <div className="flex items-center justify-center gap-3 w-full">
        <button
          type="button"
          onClick={handleCopy}
          className="focus-gold flex-1 max-w-[170px] min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full border border-[#C8A46A]/45 bg-[#1E1917] px-4 text-sm font-medium text-[#F3EDE3] transition-colors hover:border-[#C8A46A] hover:bg-[#2A221F] cursor-pointer"
        >
          <Copy className="w-4 h-4 text-[#C8A46A]" />
          <span>انسخ الرابط</span>
        </button>
        <button
          type="button"
          onClick={handleShare}
          className="focus-gold flex-1 max-w-[170px] min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full border border-[#C8A46A]/45 bg-[#1E1917] px-4 text-sm font-medium text-[#F3EDE3] transition-colors hover:border-[#C8A46A] hover:bg-[#2A221F] cursor-pointer"
        >
          <Share2 className="w-4 h-4 text-[#C8A46A]" />
          <span>شارك</span>
        </button>
      </div>

      <p className="text-xs text-[#F3EDE3]/45 tracking-wide">صُنعت بـ ❤️</p>
    </footer>
  );
}
