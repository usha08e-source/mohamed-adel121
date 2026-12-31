import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LetterEditor } from "@/components/LetterEditor";
import { isServerAdminAuthenticated } from "@/lib/admin-auth";
import {
  getEditPageBundleDirect,
  hasDirectDatabaseUrl,
} from "@/lib/db";
import { DEFAULT_ACCENT_COLOR, DEFAULT_LETTER_TEXT } from "@/lib/defaults";
import { createAnonSupabaseClient } from "@/lib/supabase/anon";
import type { AdminLetterRow, LetterReply } from "@/types/letter";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "تعديل الرسالة",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function EditPage() {
  const authed = await isServerAdminAuthenticated();
  if (!authed) {
    redirect("/login");
  }

  let letterData: AdminLetterRow | null = null;
  let viewsCount = 0;
  let replies: LetterReply[] = [];

  if (hasDirectDatabaseUrl()) {
    try {
      const bundle = await getEditPageBundleDirect();
      letterData = bundle.letter;
      viewsCount = bundle.viewsCount;
      replies = bundle.replies;
    } catch (err) {
      console.warn("[EditPage] Direct PostgreSQL read failed:", err);
    }
  } else {
    const supabase = createAnonSupabaseClient();
    if (supabase) {
      const [
        { data: supaLetter },
        { count: supaCount },
        { data: supaReplies },
      ] = await Promise.all([
        supabase
          .from("letter")
          .select(
            "id, recipient_name, sender_name, letter_text, date_label, cover_photo_url, song_url, song_title, accent_color, relationship_start_date, love_reasons, memories, closing_message, passcode_enabled, passcode_question, passcode_answer, passcode_hint, updated_at"
          )
          .eq("id", 1)
          .maybeSingle(),
        supabase
          .from("letter_views")
          .select("id", { count: "exact", head: true }),
        supabase
          .from("letter_replies")
          .select("id, reply_text, created_at")
          .order("created_at", { ascending: false })
          .limit(50),
      ]);
      letterData = (supaLetter as AdminLetterRow | null) ?? null;
      viewsCount = supaCount ?? 0;
      replies = (supaReplies as LetterReply[] | null) ?? [];
    }
  }

  const initialLetter: AdminLetterRow = letterData ?? {
    id: 1,
    recipient_name: "حبيبتي",
    sender_name: "محمد",
    letter_text: DEFAULT_LETTER_TEXT,
    date_label: "١.١.٢٠٢٧",
    cover_photo_url: null,
    song_url: null,
    song_title: null,
    accent_color: DEFAULT_ACCENT_COLOR,
    relationship_start_date: null,
    love_reasons: [],
    memories: [],
    closing_message: null,
    passcode_enabled: false,
    passcode_question: "متى كان أول لقاء بيننا؟",
    passcode_answer: null,
    passcode_hint: null,
    updated_at: new Date().toISOString(),
  };

  return (
    <LetterEditor
      initialLetter={initialLetter}
      viewsCount={viewsCount}
      initialReplies={replies}
    />
  );
}
