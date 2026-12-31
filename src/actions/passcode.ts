"use server";

import {
  getLetterPasscodeStateDirect,
  hasDirectDatabaseUrl,
} from "@/lib/db";
import { normalizePasscodeAnswer } from "@/lib/digits";
import { createAnonSupabaseClient } from "@/lib/supabase/anon";
import { passcodeCheckSchema } from "@/lib/validation";
import type { ActionResult } from "@/types/letter";

export async function verifyPasscodeAction(
  attempt: string
): Promise<ActionResult<{ unlocked: boolean }>> {
  const parsed = passcodeCheckSchema.safeParse({ attempt });
  if (!parsed.success) {
    return { ok: false, error: "يرجى كتابة الإجابة أولاً" };
  }

  try {
    let enabled = false;
    let storedAnswer: string | null = null;

    if (hasDirectDatabaseUrl()) {
      const state = await getLetterPasscodeStateDirect();
      if (!state) {
        return { ok: false, error: "الرسالة غير متاحة الآن" };
      }
      enabled = state.enabled;
      storedAnswer = state.answer;
    } else {
      const supabase = createAnonSupabaseClient();
      if (!supabase) {
        return { ok: false, error: "الرسالة غير متاحة الآن" };
      }
      const { data, error } = await supabase
        .from("letter")
        .select("passcode_enabled, passcode_answer")
        .eq("id", 1)
        .single();
      if (error || !data) {
        return { ok: false, error: "الرسالة غير متاحة الآن" };
      }
      enabled = Boolean(data.passcode_enabled);
      storedAnswer =
        typeof data.passcode_answer === "string" ? data.passcode_answer : null;
    }

    if (!enabled || !storedAnswer || !storedAnswer.trim()) {
      return { ok: true, data: { unlocked: true } };
    }

    const expected = normalizePasscodeAnswer(storedAnswer);
    const actual = normalizePasscodeAnswer(parsed.data.attempt);

    if (expected === actual) {
      return { ok: true, data: { unlocked: true } };
    }

    return { ok: false, error: "جرّبي مرة أخرى… أنا واثق إنك فاكرة" };
  } catch {
    return { ok: false, error: "حدث خطأ بسيط، حاولي مرة أخرى" };
  }
}
