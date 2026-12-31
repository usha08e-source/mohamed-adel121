"use server";

import { revalidatePath } from "next/cache";
import { isServerAdminAuthenticated } from "@/lib/admin-auth";
import {
  deleteMediaDirect,
  getAdminLetterRowDirect,
  hasDirectDatabaseUrl,
  insertMediaDirect,
  updateClosingMessageDirect,
  updateMemoriesDirect,
} from "@/lib/db";
import { LETTER_STORAGE_BUCKET } from "@/lib/defaults";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { validateUploadFile } from "@/lib/validation";
import type { ActionResult, MemoryItem } from "@/types/letter";

export async function uploadMemoryPhotoAction(
  formData: FormData
): Promise<ActionResult<{ memories: MemoryItem[]; updatedAt: string }>> {
  try {
    const authed = await isServerAdminAuthenticated();
    if (!authed) {
      return { ok: false, error: "يرجى تسجيل الدخول أولاً" };
    }

    const fileEntry = formData.get("file");
    if (!(fileEntry instanceof File)) {
      return { ok: false, error: "لم يتم اختيار صورة" };
    }

    const check = validateUploadFile("cover", fileEntry);
    if (!check.ok) {
      return { ok: false, error: check.error };
    }

    const captionRaw = String(formData.get("caption") ?? "").trim().slice(0, 140);
    const dateRaw = String(formData.get("date") ?? "").trim().slice(0, 40);

    const buffer = Buffer.from(await fileEntry.arrayBuffer());

    let publicUrl: string;
    const hasServiceKey = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);

    if (hasDirectDatabaseUrl() && !hasServiceKey) {
      // Store directly in PostgreSQL bytea table and serve via /api/media/[id]
      const mediaId = await insertMediaDirect(check.meta.contentType, buffer);
      publicUrl = `/api/media/${mediaId}`;
    } else if (hasServiceKey) {
      const admin = createAdminSupabaseClient();
      const storagePath = `memories/mem-${Date.now()}.${check.meta.extension}`;
      const { error: uploadError } = await admin.storage
        .from(LETTER_STORAGE_BUCKET)
        .upload(storagePath, buffer, {
          contentType: check.meta.contentType,
          upsert: true,
          cacheControl: "31536000",
        });

      if (uploadError) {
        if (hasDirectDatabaseUrl()) {
          const mediaId = await insertMediaDirect(check.meta.contentType, buffer);
          publicUrl = `/api/media/${mediaId}`;
        } else {
          return { ok: false, error: "تعذر رفع الصورة الآن" };
        }
      } else {
        publicUrl = admin.storage
          .from(LETTER_STORAGE_BUCKET)
          .getPublicUrl(storagePath).data.publicUrl;
      }
    } else {
      return { ok: false, error: "تعذر رفع الصورة — تأكد من إعداد قاعدة البيانات" };
    }

    const newItem: MemoryItem = {
      id: `mem-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      url: publicUrl,
      caption: captionRaw,
      date: dateRaw || null,
    };

    if (hasDirectDatabaseUrl()) {
      const current = await getAdminLetterRowDirect();
      const existing = current?.memories ?? [];
      if (existing.length >= 15) {
        return { ok: false, error: "الحد الأقصى ١٥ صورة" };
      }
      const updated = await updateMemoriesDirect([...existing, newItem]);
      revalidatePath("/");
      revalidatePath("/edit");
      return {
        ok: true,
        data: { memories: updated.memories, updatedAt: updated.updated_at },
      };
    }

    const admin = createAdminSupabaseClient();
    const { data: rowData } = await admin
      .from("letter")
      .select("memories")
      .eq("id", 1)
      .single();
    const existing = Array.isArray(rowData?.memories)
      ? (rowData.memories as MemoryItem[])
      : [];
    if (existing.length >= 15) {
      return { ok: false, error: "الحد الأقصى ١٥ صورة" };
    }
    const nextMemories = [...existing, newItem];
    const updatedAt = new Date().toISOString();
    const { error: dbErr } = await admin
      .from("letter")
      .update({ memories: nextMemories, updated_at: updatedAt })
      .eq("id", 1);

    if (dbErr) {
      return { ok: false, error: "تم رفع الصورة لكن تعذر حفظها في القائمة" };
    }

    revalidatePath("/");
    revalidatePath("/edit");
    return { ok: true, data: { memories: nextMemories, updatedAt } };
  } catch (err) {
    console.error("[uploadMemoryPhotoAction] Failed:", err);
    const detail = err instanceof Error ? err.message : "";
    return {
      ok: false,
      error: detail
        ? `تعذر رفع الصورة: ${detail.slice(0, 120)}`
        : "حدث خطأ أثناء رفع الصورة",
    };
  }
}

export async function deleteMemoryAction(
  id: string
): Promise<ActionResult<{ memories: MemoryItem[]; updatedAt: string }>> {
  try {
    const authed = await isServerAdminAuthenticated();
    if (!authed) {
      return { ok: false, error: "يرجى تسجيل الدخول أولاً" };
    }

    if (hasDirectDatabaseUrl()) {
      const current = await getAdminLetterRowDirect();
      const existing = current?.memories ?? [];
      const target = existing.find((item) => item.id === id);
      const next = existing.filter((item) => item.id !== id);
      const updated = await updateMemoriesDirect(next);

      // Clean up binary media row if stored locally in PostgreSQL
      if (target?.url.startsWith("/api/media/")) {
        const mediaId = target.url.replace("/api/media/", "").trim();
        await deleteMediaDirect(mediaId).catch(() => {});
      }

      revalidatePath("/");
      revalidatePath("/edit");
      return {
        ok: true,
        data: { memories: updated.memories, updatedAt: updated.updated_at },
      };
    }

    const admin = createAdminSupabaseClient();
    const { data: rowData } = await admin
      .from("letter")
      .select("memories")
      .eq("id", 1)
      .single();
    const existing = Array.isArray(rowData?.memories)
      ? (rowData.memories as MemoryItem[])
      : [];
    const next = existing.filter((item) => item.id !== id);
    const updatedAt = new Date().toISOString();
    await admin
      .from("letter")
      .update({ memories: next, updated_at: updatedAt })
      .eq("id", 1);

    revalidatePath("/");
    revalidatePath("/edit");
    return { ok: true, data: { memories: next, updatedAt } };
  } catch (err) {
    console.error("[deleteMemoryAction] Failed:", err);
    return { ok: false, error: "تعذر حذف الصورة" };
  }
}

export async function saveClosingMessageAction(
  rawText: string
): Promise<ActionResult<{ closing_message: string | null; updatedAt: string }>> {
  try {
    const authed = await isServerAdminAuthenticated();
    if (!authed) {
      return { ok: false, error: "يرجى تسجيل الدخول أولاً" };
    }

    const clean = rawText.trim().slice(0, 600) || null;

    if (hasDirectDatabaseUrl()) {
      const updated = await updateClosingMessageDirect(clean);
      revalidatePath("/");
      revalidatePath("/edit");
      return {
        ok: true,
        data: {
          closing_message: updated.closing_message,
          updatedAt: updated.updated_at,
        },
      };
    }

    const admin = createAdminSupabaseClient();
    const updatedAt = new Date().toISOString();
    const { error } = await admin
      .from("letter")
      .update({ closing_message: clean, updated_at: updatedAt })
      .eq("id", 1);

    if (error) {
      return { ok: false, error: "تعذر حفظ الرسالة الأخيرة" };
    }

    revalidatePath("/");
    revalidatePath("/edit");
    return { ok: true, data: { closing_message: clean, updatedAt } };
  } catch (err) {
    console.error("[saveClosingMessageAction] Failed:", err);
    return { ok: false, error: "تعذر حفظ الرسالة الأخيرة" };
  }
}
