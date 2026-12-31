import { cache } from "react";
import type { Metadata } from "next";
import { LetterExperience } from "@/components/LetterExperience";
import { getLetterRowDirect, hasDirectDatabaseUrl } from "@/lib/db";
import { createAnonSupabaseClient } from "@/lib/supabase/anon";
import type { LetterRow } from "@/types/letter";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const loadPublicLetter = cache(async (): Promise<LetterRow | null> => {
  // Prefer direct PostgreSQL when configured (bypasses self-hosted PostgREST PGRST002)
  if (hasDirectDatabaseUrl()) {
    try {
      const row = await getLetterRowDirect();
      if (row) return row;
      console.warn("[HomePage] No row with id=1 found in public.letter");
      return null;
    } catch (err) {
      console.warn("[HomePage] Direct PostgreSQL read failed:", err);
      // Wait briefly and retry once on transient cross-region timeout
      try {
        await new Promise((r) => setTimeout(r, 400));
        const retryRow = await getLetterRowDirect();
        if (retryRow) return retryRow;
      } catch (retryErr) {
        console.warn("[HomePage] Retry PostgreSQL read failed:", retryErr);
      }
    }
  }

  const supabase = createAnonSupabaseClient();
  if (!supabase) return null;

  try {
    const { data, error, status, statusText } = await supabase
      .from("letter")
      .select(
        "id, recipient_name, sender_name, letter_text, date_label, cover_photo_url, song_url, song_title, accent_color, relationship_start_date, love_reasons, memories, closing_message, passcode_enabled, passcode_question, passcode_hint, updated_at"
      )
      .eq("id", 1)
      .single();

    if (error || !data) {
      console.warn("[HomePage] Failed to load letter row:", {
        status,
        statusText,
        code: error?.code,
        message: error?.message,
        details: error?.details,
        hint: error?.hint,
      });
      return null;
    }

    return data as LetterRow;
  } catch (err) {
    console.warn("[HomePage] Unexpected error loading letter:", err);
    return null;
  }
});

export async function generateMetadata(): Promise<Metadata> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const letter = await loadPublicLetter();
  const title = letter ? `إلى ${letter.recipient_name}` : "رسالة لك";
  const description = letter
    ? `رسالة خاصة من ${letter.sender_name}`
    : "رسالة إلكترونية خاصة";

  const ogImages =
    letter?.cover_photo_url && letter.cover_photo_url.startsWith("http")
      ? [{ url: letter.cover_photo_url }]
      : undefined;

  return {
    metadataBase: new URL(siteUrl),
    title,
    description,
    robots: {
      index: false,
      follow: false,
      nocache: true,
    },
    openGraph: {
      title,
      description,
      type: "website",
      locale: "ar_EG",
      ...(ogImages ? { images: ogImages } : {}),
    },
    twitter: {
      card: ogImages ? "summary_large_image" : "summary",
      title,
      description,
      ...(ogImages ? { images: ogImages } : {}),
    },
  };
}

function FallbackCard() {
  return (
    <main className="min-h-dvh w-full bg-[#14100F] flex items-center justify-center p-6">
      <div className="w-full max-w-[400px] rounded-[14px] bg-[#F3EDE3] text-[#1E1B19] p-8 text-center shadow-[0_24px_60px_-15px_rgba(0,0,0,0.65)] border border-[#C8A46A]/45">
        <p className="font-calligraphy text-[26px] leading-relaxed text-[#4A1220]">
          الرسالة غير متاحة الآن
        </p>
        <p className="mt-3 text-sm text-[#1E1B19]/65">
          حاول فتح الرابط مرة أخرى بعد قليل.
        </p>
      </div>
    </main>
  );
}

export default async function HomePage() {
  const letter = await loadPublicLetter();
  if (!letter) {
    return <FallbackCard />;
  }

  return <LetterExperience letter={letter} />;
}
