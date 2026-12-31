"use server";

import { revalidatePath } from "next/cache";
import { isServerAdminAuthenticated } from "@/lib/admin-auth";
import {
  createLetterReplyDirect,
  deleteLetterReplyDirect,
  hasDirectDatabaseUrl,
} from "@/lib/db";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createAnonSupabaseClient } from "@/lib/supabase/anon";
import { replySchema } from "@/lib/validation";
import type { ActionResult, LetterReply } from "@/types/letter";

export async function submitReplyAction(
  rawText: string
): Promise<ActionResult<LetterReply>> {
  const parsed = replySchema.safeParse({ reply_text: rawText });
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "اكتبي جملة قصيرة قبل الإرسال",
    };
  }

  try {
    if (hasDirectDatabaseUrl()) {
      const created = await createLetterReplyDirect(parsed.data.reply_text);
      revalidatePath("/edit");
      return { ok: true, data: created };
    }

    const supabase = createAnonSupabaseClient();
    if (!supabase) {
      return { ok: false, error: "تعذر إرسال الرد الآن" };
    }

    const { data, error } = await supabase
      .from("letter_replies")
      .insert({ reply_text: parsed.data.reply_text })
      .select("id, reply_text, created_at")
      .single();

    if (error || !data) {
      return { ok: false, error: "تعذر إرسال الرد الآن" };
    }

    revalidatePath("/edit");
    return { ok: true, data: data as LetterReply };
  } catch {
    return { ok: false, error: "تعذر إرسال الرد الآن" };
  }
}

export async function deleteReplyAction(id: number): Promise<ActionResult> {
  if (!Number.isInteger(id) || id <= 0) {
    return { ok: false, error: "معرّف غير صالح" };
  }

  try {
    const authed = await isServerAdminAuthenticated();
    if (!authed) {
      return { ok: false, error: "يرجى تسجيل الدخول أولاً" };
    }

    if (hasDirectDatabaseUrl()) {
      await deleteLetterReplyDirect(id);
      revalidatePath("/edit");
      return { ok: true };
    }

    const admin = createAdminSupabaseClient();
    const { error } = await admin.from("letter_replies").delete().eq("id", id);
    if (error) {
      return { ok: false, error: "تعذر حذف الرد" };
    }

    revalidatePath("/edit");
    return { ok: true };
  } catch {
    return { ok: false, error: "تعذر حذف الرد" };
  }
}
