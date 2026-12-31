"use server";

import { revalidatePath } from "next/cache";
import { isServerAdminAuthenticated } from "@/lib/admin-auth";
import {
  hasDirectDatabaseUrl,
  insertMediaDirect,
  updateLetterMediaDirect,
  updateLetterRowDirect,
  updateLoveReasonsDirect,
} from "@/lib/db";
import { LETTER_STORAGE_BUCKET } from "@/lib/defaults";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  letterSchema,
  validateUploadFile,
  type AssetKind,
} from "@/lib/validation";
import type {
  ActionResult,
  AdminLetterRow,
  LetterFormValues,
} from "@/types/letter";

export async function saveLetterAction(
  rawValues: LetterFormValues
): Promise<ActionResult<AdminLetterRow>> {
  try {
    const authed = await isServerAdminAuthenticated();
    if (!authed) {
      return { ok: false, error: "يرجى تسجيل الدخول أولاً" };
    }

    const parsed = letterSchema.safeParse(rawValues);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return {
        ok: false,
        error: firstIssue?.message ?? "يرجى مراجعة البيانات المدخلة",
      };
    }

    if (hasDirectDatabaseUrl()) {
      const updated = await updateLetterRowDirect(parsed.data);
      revalidatePath("/");
      revalidatePath("/edit");
      return { ok: true, data: updated };
    }

    const admin = createAdminSupabaseClient();
    const updatedAt = new Date().toISOString();

    const { data, error } = await admin
      .from("letter")
      .update({
        recipient_name: parsed.data.recipient_name,
        sender_name: parsed.data.sender_name,
        letter_text: parsed.data.letter_text,
        date_label: parsed.data.date_label,
        accent_color: parsed.data.accent_color,
        cover_photo_url: parsed.data.cover_photo_url || null,
        song_url: parsed.data.song_url || null,
        song_title: parsed.data.song_title || null,
        relationship_start_date:
          parsed.data.relationship_start_date || null,
        love_reasons: parsed.data.love_reasons,
        memories: parsed.data.memories,
        closing_message: parsed.data.closing_message || null,
        passcode_enabled: parsed.data.passcode_enabled,
        passcode_question:
          parsed.data.passcode_question || "متى كان أول لقاء بيننا؟",
        passcode_answer: parsed.data.passcode_answer || null,
        passcode_hint: parsed.data.passcode_hint || null,
        updated_at: updatedAt,
      })
      .eq("id", 1)
      .select("*")
      .single();

    if (error || !data) {
      return {
        ok: false,
        error: "تعذر حفظ التعديلات. تأكد من إعداد Supabase ومتغيرات البيئة.",
      };
    }

    revalidatePath("/");
    revalidatePath("/edit");

    return { ok: true, data: data as AdminLetterRow };
  } catch (err) {
    console.error("[saveLetterAction] Failed:", err);
    return {
      ok: false,
      error: "حدث خطأ غير متوقع أثناء الحفظ",
    };
  }
}

export async function saveLoveReasonsAction(
  reasons: string[]
): Promise<ActionResult<{ love_reasons: string[]; updated_at: string }>> {
  try {
    const authed = await isServerAdminAuthenticated();
    if (!authed) {
      return { ok: false, error: "يرجى تسجيل الدخول أولاً" };
    }

    const cleaned = reasons
      .map((r) => String(r).trim().slice(0, 160))
      .filter(Boolean)
      .slice(0, 10);

    if (hasDirectDatabaseUrl()) {
      const updated = await updateLoveReasonsDirect(cleaned);
      revalidatePath("/");
      revalidatePath("/edit");
      return {
        ok: true,
        data: {
          love_reasons: updated.love_reasons,
          updated_at: updated.updated_at,
        },
      };
    }

    const admin = createAdminSupabaseClient();
    const updatedAt = new Date().toISOString();
    const { error } = await admin
      .from("letter")
      .update({ love_reasons: cleaned, updated_at: updatedAt })
      .eq("id", 1);

    if (error) {
      console.error("[saveLoveReasonsAction] Supabase error:", error);
      return { ok: false, error: "تعذر حفظ الكروت في قاعدة البيانات" };
    }

    revalidatePath("/");
    revalidatePath("/edit");
    return { ok: true, data: { love_reasons: cleaned, updated_at: updatedAt } };
  } catch (err) {
    console.error("[saveLoveReasonsAction] Failed:", err);
    return { ok: false, error: "تعذر حفظ الكروت — تأكد من تشغيل setup_db.js" };
  }
}

export async function uploadLetterAssetAction(
  formData: FormData
): Promise<ActionResult<{ url: string; kind: AssetKind; updatedAt: string; songTitle?: string }>> {
  try {
    const authed = await isServerAdminAuthenticated();
    if (!authed) {
      return { ok: false, error: "يرجى تسجيل الدخول أولاً" };
    }

    const kindRaw = formData.get("kind");
    if (kindRaw !== "cover" && kindRaw !== "song") {
      return { ok: false, error: "نوع الملف غير صالح" };
    }
    const kind: AssetKind = kindRaw;

    const fileEntry = formData.get("file");
    if (!(fileEntry instanceof File)) {
      return { ok: false, error: "لم يتم اختيار أي ملف" };
    }

    const check = validateUploadFile(kind, fileEntry);
    if (!check.ok) {
      return { ok: false, error: check.error };
    }

    const buffer = Buffer.from(await fileEntry.arrayBuffer());
    const hasServiceKey = Boolean(
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
        process.env.SUPABASE_SERVICE_ROLE_KEY.trim() !== ""
    );

    let publicUrl: string | null = null;

    if (hasServiceKey) {
      const storagePath =
        kind === "cover"
          ? `cover/cover-${Date.now()}.${check.meta.extension}`
          : `song/song-${Date.now()}.${check.meta.extension}`;

      try {
        const admin = createAdminSupabaseClient();
        const { error: uploadError } = await admin.storage
          .from(LETTER_STORAGE_BUCKET)
          .upload(storagePath, buffer, {
            contentType: check.meta.contentType,
            upsert: true,
            cacheControl: "31536000",
          });

        if (!uploadError) {
          const { data: publicUrlData } = admin.storage
            .from(LETTER_STORAGE_BUCKET)
            .getPublicUrl(storagePath);
          publicUrl = publicUrlData.publicUrl;
        } else {
          console.warn(
            "[uploadLetterAssetAction] Storage upload failed, falling back to PostgreSQL:",
            uploadError.message
          );
        }
      } catch (storageErr) {
        console.warn(
          "[uploadLetterAssetAction] Storage exception, falling back to PostgreSQL:",
          storageErr
        );
      }
    }

    if (!publicUrl) {
      if (!hasDirectDatabaseUrl()) {
        return {
          ok: false,
          error:
            "تعذر رفع الملف. تأكد من إعداد DATABASE_URL أو SUPABASE_SERVICE_ROLE_KEY.",
        };
      }
      const mediaId = await insertMediaDirect(check.meta.contentType, buffer);
      publicUrl = `/api/media/${mediaId}`;
    }

    const updatedAt = new Date().toISOString();
    const cleanFileName = fileEntry.name.replace(/\.[^.]+$/, "").trim();
    let finalUpdatedAt = updatedAt;

    if (hasDirectDatabaseUrl()) {
      const updated =
        kind === "cover"
          ? await updateLetterMediaDirect({ cover_photo_url: publicUrl })
          : await updateLetterMediaDirect({
              song_url: publicUrl,
              song_title: cleanFileName ? cleanFileName.slice(0, 120) : "",
            });
      finalUpdatedAt = updated.updated_at;
    } else {
      const admin = createAdminSupabaseClient();
      const updatePayload =
        kind === "cover"
          ? { cover_photo_url: publicUrl, updated_at: updatedAt }
          : {
              song_url: publicUrl,
              ...(cleanFileName ? { song_title: cleanFileName.slice(0, 120) } : {}),
              updated_at: updatedAt,
            };

      const { error: dbError } = await admin
        .from("letter")
        .update(updatePayload)
        .eq("id", 1);

      if (dbError) {
        return {
          ok: false,
          error: "تم رفع الملف لكن تعذر تحديث رابط الرسالة في قاعدة البيانات",
        };
      }
    }

    revalidatePath("/");
    revalidatePath("/edit");

    return {
      ok: true,
      data: {
        url: publicUrl,
        kind,
        updatedAt: finalUpdatedAt,
        songTitle:
          kind === "song" && cleanFileName
            ? cleanFileName.slice(0, 120)
            : undefined,
      },
    };
  } catch (err) {
    console.error("[uploadLetterAssetAction] Failed:", err);
    const detail = err instanceof Error ? err.message : "";
    return {
      ok: false,
      error: detail
        ? `تعذر رفع الملف: ${detail.slice(0, 120)}`
        : "حدث خطأ غير متوقع أثناء رفع الملف",
    };
  }
}
