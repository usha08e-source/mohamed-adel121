import { z } from "zod";
import {
  ALLOWED_AUDIO_MIME_TYPES,
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_AUDIO_BYTES,
  MAX_IMAGE_BYTES,
} from "./defaults";

const hexColorRegex = /^#[0-9a-fA-F]{6}$/;
const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

function isSafeMediaUrl(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed === "") return true;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export const letterSchema = z
  .object({
    recipient_name: z
      .string()
      .trim()
      .min(1, "يرجى إدخال اسم المرسل إليه")
      .max(60, "الاسم طويل جداً (الحد الأقصى 60 حرفاً)"),
    sender_name: z
      .string()
      .trim()
      .min(1, "يرجى إدخال اسمك")
      .max(60, "الاسم طويل جداً (الحد الأقصى 60 حرفاً)"),
    letter_text: z
      .string()
      .trim()
      .min(40, "نص الرسالة يجب أن يكون 40 حرفاً على الأقل")
      .max(600, "نص الرسالة يجب ألا يتجاوز 600 حرف"),
    date_label: z
      .string()
      .trim()
      .min(1, "يرجى إدخال التاريخ")
      .max(40, "التاريخ طويل جداً"),
    accent_color: z
      .string()
      .trim()
      .regex(hexColorRegex, "صيغة اللون غير صالحة"),
    cover_photo_url: z
      .string()
      .trim()
      .nullable()
      .refine((val) => val === null || isSafeMediaUrl(val), "رابط الصورة غير صالح"),
    song_url: z
      .string()
      .trim()
      .nullable()
      .refine((val) => val === null || isSafeMediaUrl(val), "رابط الأغنية غير صالح"),
    song_title: z
      .string()
      .trim()
      .max(120, "عنوان الأغنية طويل جداً")
      .nullable(),
    relationship_start_date: z
      .string()
      .trim()
      .nullable()
      .refine(
        (val) => val === null || val === "" || isoDateRegex.test(val),
        "صيغة تاريخ البداية غير صالحة"
      ),
    love_reasons: z
      .array(z.string().trim().min(1).max(160))
      .max(10, "الحد الأقصى ١٠ أسباب"),
    memories: z
      .array(
        z.object({
          id: z.string().trim().min(1).max(80),
          url: z
            .string()
            .trim()
            .min(1)
            .refine((val) => isSafeMediaUrl(val), "رابط الصورة غير صالح"),
          caption: z.string().trim().max(140),
          date: z.string().trim().max(40).nullable(),
        })
      )
      .max(15, "الحد الأقصى ١٥ صورة")
      .default([]),
    closing_message: z
      .string()
      .trim()
      .max(600, "الرسالة الأخيرة يجب ألا تتجاوز 600 حرف")
      .nullable()
      .default(null),
    passcode_enabled: z.boolean(),
    passcode_question: z
      .string()
      .trim()
      .max(140, "السؤال طويل جداً"),
    passcode_answer: z
      .string()
      .trim()
      .max(80, "الإجابة طويلة جداً")
      .nullable(),
    passcode_hint: z
      .string()
      .trim()
      .max(120, "التلميح طويل جداً")
      .nullable(),
  })
  .superRefine((val, ctx) => {
    if (val.passcode_enabled) {
      if (!val.passcode_question.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "يرجى كتابة سؤال القفل",
          path: ["passcode_question"],
        });
      }
      if (!val.passcode_answer || !val.passcode_answer.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "يرجى كتابة إجابة القفل لتفعيله",
          path: ["passcode_answer"],
        });
      }
    }
  });

export const replySchema = z.object({
  reply_text: z
    .string()
    .trim()
    .min(2, "اكتبي جملة قصيرة قبل الإرسال")
    .max(500, "الرسالة طويلة جداً (الحد الأقصى 500 حرف)"),
});

export const passcodeCheckSchema = z.object({
  attempt: z.string().trim().min(1, "يرجى كتابة الإجابة").max(80),
});

export const loginSchema = z.object({
  email: z.string().trim().email("بيانات الدخول غير صحيحة"),
  password: z.string().min(1, "بيانات الدخول غير صحيحة"),
});

export type AssetKind = "cover" | "song";

export interface ValidatedFileMeta {
  extension: string;
  contentType: string;
}

export function validateUploadFile(
  kind: AssetKind,
  file: File
): { ok: true; meta: ValidatedFileMeta } | { ok: false; error: string } {
  if (!file || file.size === 0) {
    return { ok: false, error: "الملف فارغ" };
  }

  if (kind === "cover") {
    if (file.size > MAX_IMAGE_BYTES) {
      return { ok: false, error: "حجم الصورة يجب ألا يتجاوز 8 ميجابايت" };
    }
    const mime = file.type.toLowerCase();
    if (!(ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(mime)) {
      return { ok: false, error: "صيغة الصورة غير مدعومة (jpg / png / webp فقط)" };
    }
    const extMap: Record<string, string> = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
    };
    return {
      ok: true,
      meta: {
        extension: extMap[mime] ?? "jpg",
        contentType: mime,
      },
    };
  }

  if (file.size > MAX_AUDIO_BYTES) {
    return { ok: false, error: "حجم الأغنية يجب ألا يتجاوز 10 ميجابايت" };
  }
  const mime = file.type.toLowerCase();
  const isMp3Ext = file.name.toLowerCase().endsWith(".mp3");
  if (
    !(ALLOWED_AUDIO_MIME_TYPES as readonly string[]).includes(mime) &&
    !(isMp3Ext && (mime === "" || mime === "application/octet-stream" || mime.includes("mpeg") || mime.includes("mp3")))
  ) {
    return { ok: false, error: "صيغة الصوت غير مدعومة (mp3 فقط)" };
  }
  return {
    ok: true,
    meta: {
      extension: "mp3",
      contentType: "audio/mpeg",
    },
  };
}

export function normalizeHexColor(value: string | null | undefined): string {
  if (!value) return "#4A1220";
  const trimmed = value.trim();
  return hexColorRegex.test(trimmed) ? trimmed : "#4A1220";
}

export function resolveDisplayMediaUrl(
  url: string | null | undefined,
  allowBlob = false
): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (trimmed === "") return null;
  if (allowBlob && trimmed.startsWith("blob:")) return trimmed;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return trimmed;
    }
    return null;
  } catch {
    return null;
  }
}
