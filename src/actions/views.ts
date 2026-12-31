"use server";

import { headers } from "next/headers";
import { hasDirectDatabaseUrl, recordLetterViewDirect } from "@/lib/db";
import { createAnonSupabaseClient } from "@/lib/supabase/anon";

export async function recordLetterViewAction(): Promise<void> {
  try {
    const headerList = await headers();
    const rawUserAgent = headerList.get("user-agent") ?? "";
    const userAgent = rawUserAgent.slice(0, 500) || null;

    if (hasDirectDatabaseUrl()) {
      await recordLetterViewDirect(userAgent);
      return;
    }

    const supabase = createAnonSupabaseClient();
    if (!supabase) return;

    await supabase.from("letter_views").insert({
      user_agent: userAgent,
    });
  } catch {
    // Analytics must never interrupt the gift experience.
  }
}
