"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import {
  CalendarHeart,
  ExternalLink,
  Eye,
  Heart,
  ImagePlus,
  Images,
  Loader2,
  Lock,
  LogOut,
  MessageCircleHeart,
  Music,
  PenLine,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { logoutAction } from "@/actions/auth";
import {
  saveLetterAction,
  saveLoveReasonsAction,
  uploadLetterAssetAction,
} from "@/actions/letter";
import {
  deleteMemoryAction,
  saveClosingMessageAction,
  uploadMemoryPhotoAction,
} from "@/actions/memories";
import { deleteReplyAction } from "@/actions/replies";
import {
  ALLOWED_AUDIO_MIME_TYPES,
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_AUDIO_BYTES,
  MAX_IMAGE_BYTES,
} from "@/lib/defaults";
import { formatUpdatedAtArabic, toArabicDigits } from "@/lib/digits";
import { normalizeHexColor } from "@/lib/validation";
import type {
  AdminLetterRow,
  LetterFormValues,
  LetterReply,
} from "@/types/letter";
import { LetterExperience } from "./LetterExperience";

interface LetterEditorProps {
  initialLetter: AdminLetterRow;
  viewsCount: number;
  initialReplies: LetterReply[];
}

export function LetterEditor({
  initialLetter,
  viewsCount,
  initialReplies,
}: LetterEditorProps) {
  const [form, setForm] = useState<LetterFormValues>({
    recipient_name: initialLetter.recipient_name,
    sender_name: initialLetter.sender_name,
    letter_text: initialLetter.letter_text,
    date_label: initialLetter.date_label,
    cover_photo_url: initialLetter.cover_photo_url,
    song_url: initialLetter.song_url,
    song_title: initialLetter.song_title,
    accent_color: normalizeHexColor(initialLetter.accent_color),
    relationship_start_date: initialLetter.relationship_start_date,
    love_reasons: initialLetter.love_reasons ?? [],
    memories: initialLetter.memories ?? [],
    closing_message: initialLetter.closing_message ?? null,
    passcode_enabled: initialLetter.passcode_enabled,
    passcode_question: initialLetter.passcode_question,
    passcode_answer: initialLetter.passcode_answer,
    passcode_hint: initialLetter.passcode_hint,
  });

  const [replies, setReplies] = useState<LetterReply[]>(initialReplies);
  const [newReason, setNewReason] = useState("");
  const [memoryCaption, setMemoryCaption] = useState("");
  const [memoryDate, setMemoryDate] = useState("");
  const [isUploadingMemory, setIsUploadingMemory] = useState(false);
  const [deletingMemoryId, setDeletingMemoryId] = useState<string | null>(null);
  const [isSavingClosing, setIsSavingClosing] = useState(false);
  const [updatedAt, setUpdatedAt] = useState(initialLetter.updated_at);
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingReasons, setIsSavingReasons] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [isUploadingSong, setIsUploadingSong] = useState(false);
  const [deletingReplyId, setDeletingReplyId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<"edit" | "preview">("edit");

  const [localCoverPreview, setLocalCoverPreview] = useState<string | null>(null);
  const [localSongPreview, setLocalSongPreview] = useState<string | null>(null);

  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const songInputRef = useRef<HTMLInputElement | null>(null);
  const memoryInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (localCoverPreview) URL.revokeObjectURL(localCoverPreview);
    };
  }, [localCoverPreview]);

  useEffect(() => {
    return () => {
      if (localSongPreview) URL.revokeObjectURL(localSongPreview);
    };
  }, [localSongPreview]);

  const charCount = form.letter_text.trim().length;
  const charCountValid = charCount >= 40 && charCount <= 600;

  const previewLetter: LetterFormValues = {
    ...form,
    cover_photo_url: localCoverPreview ?? form.cover_photo_url,
    song_url: localSongPreview ?? form.song_url,
  };

  const handleFieldChange = <K extends keyof LetterFormValues>(
    field: K,
    value: LetterFormValues[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleAddReason = async () => {
    const clean = newReason.trim();
    if (!clean) return;
    if (form.love_reasons.length >= 10) {
      toast.error("الحد الأقصى ١٠ أسباب");
      return;
    }
    const nextReasons = [...form.love_reasons, clean.slice(0, 160)];
    handleFieldChange("love_reasons", nextReasons);
    setNewReason("");
    setIsSavingReasons(true);
    try {
      const res = await saveLoveReasonsAction(nextReasons);
      if (!res.ok || !res.data) {
        toast.error(res.error ?? "تعذر حفظ الكارت");
        return;
      }
      handleFieldChange("love_reasons", res.data.love_reasons);
      setUpdatedAt(res.data.updated_at);
      toast.success("تم حفظ الكارت ويظهر الآن في الموقع");
    } catch {
      toast.error("تعذر حفظ الكارت");
    } finally {
      setIsSavingReasons(false);
    }
  };

  const handleRemoveReason = async (index: number) => {
    const nextReasons = form.love_reasons.filter((_, idx) => idx !== index);
    handleFieldChange("love_reasons", nextReasons);
    setIsSavingReasons(true);
    try {
      const res = await saveLoveReasonsAction(nextReasons);
      if (!res.ok || !res.data) {
        toast.error(res.error ?? "تعذر حذف الكارت");
        return;
      }
      handleFieldChange("love_reasons", res.data.love_reasons);
      setUpdatedAt(res.data.updated_at);
      toast.success("تم حذف الكارت");
    } catch {
      toast.error("تعذر حذف الكارت");
    } finally {
      setIsSavingReasons(false);
    }
  };

  const handleUploadMemory = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const mime = file.type.toLowerCase();
    if (!(ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(mime)) {
      toast.error("صيغة الصورة غير مدعومة (jpg / png / webp فقط)");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("حجم الصورة يجب ألا يتجاوز 8 ميجابايت");
      return;
    }

    setIsUploadingMemory(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("caption", memoryCaption.trim());
      fd.append("date", memoryDate.trim());

      const res = await uploadMemoryPhotoAction(fd);
      if (!res.ok || !res.data) {
        toast.error(res.error ?? "تعذر رفع الصورة");
        return;
      }

      handleFieldChange("memories", res.data.memories);
      setUpdatedAt(res.data.updatedAt);
      setMemoryCaption("");
      setMemoryDate("");
      toast.success("تمت إضافة الصورة وتظهر الآن في الموقع");
    } catch {
      toast.error("حدث خطأ أثناء رفع الصورة");
    } finally {
      setIsUploadingMemory(false);
    }
  };

  const handleDeleteMemory = async (id: string) => {
    setDeletingMemoryId(id);
    try {
      const res = await deleteMemoryAction(id);
      if (!res.ok || !res.data) {
        toast.error(res.error ?? "تعذر حذف الصورة");
        return;
      }
      handleFieldChange("memories", res.data.memories);
      setUpdatedAt(res.data.updatedAt);
      toast.success("تم حذف الصورة");
    } catch {
      toast.error("تعذر حذف الصورة");
    } finally {
      setDeletingMemoryId(null);
    }
  };

  const handleSaveClosing = async () => {
    setIsSavingClosing(true);
    try {
      const res = await saveClosingMessageAction(form.closing_message ?? "");
      if (!res.ok || !res.data) {
        toast.error(res.error ?? "تعذر حفظ الرسالة الأخيرة");
        return;
      }
      handleFieldChange("closing_message", res.data.closing_message);
      setUpdatedAt(res.data.updatedAt);
      toast.success("تم حفظ الرسالة الأخيرة وتظهر الآن في الموقع");
    } catch {
      toast.error("تعذر حفظ الرسالة الأخيرة");
    } finally {
      setIsSavingClosing(false);
    }
  };

  const handleDeleteReply = async (id: number) => {
    setDeletingReplyId(id);
    try {
      const res = await deleteReplyAction(id);
      if (!res.ok) {
        toast.error(res.error ?? "تعذر حذف الرد");
        return;
      }
      setReplies((prev) => prev.filter((item) => item.id !== id));
      toast.success("تم حذف الرد");
    } catch {
      toast.error("تعذر حذف الرد");
    } finally {
      setDeletingReplyId(null);
    }
  };

  const handleFileUpload = async (
    kind: "cover" | "song",
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const mime = file.type.toLowerCase();

    if (kind === "cover") {
      if (!(ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(mime)) {
        toast.error("صيغة الصورة غير مدعومة (jpg / png / webp فقط)");
        return;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        toast.error("حجم الصورة يجب ألا يتجاوز 8 ميجابايت");
        return;
      }
      const nextPreview = URL.createObjectURL(file);
      if (localCoverPreview) URL.revokeObjectURL(localCoverPreview);
      setLocalCoverPreview(nextPreview);
      setIsUploadingCover(true);
    } else {
      if (!(ALLOWED_AUDIO_MIME_TYPES as readonly string[]).includes(mime)) {
        toast.error("صيغة الصوت غير مدعومة (mp3 فقط)");
        return;
      }
      if (file.size > MAX_AUDIO_BYTES) {
        toast.error("حجم الأغنية يجب ألا يتجاوز 10 ميجابايت");
        return;
      }
      const nextPreview = URL.createObjectURL(file);
      if (localSongPreview) URL.revokeObjectURL(localSongPreview);
      setLocalSongPreview(nextPreview);
      const inferredTitle = file.name.replace(/\.[^.]+$/, "").trim();
      if (inferredTitle && !form.song_title) {
        handleFieldChange("song_title", inferredTitle.slice(0, 120));
      }
      setIsUploadingSong(true);
    }

    try {
      const fd = new FormData();
      fd.append("kind", kind);
      fd.append("file", file);

      const res = await uploadLetterAssetAction(fd);
      if (!res.ok || !res.data) {
        toast.error(res.error ?? "تعذر رفع الملف");
        if (kind === "cover") {
          setLocalCoverPreview(null);
        } else {
          setLocalSongPreview(null);
        }
        return;
      }

      const uploaded = res.data;
      if (kind === "cover") {
        setForm((prev) => ({ ...prev, cover_photo_url: uploaded.url }));
        setLocalCoverPreview(null);
        toast.success("تم رفع صورة الغلاف");
      } else {
        setForm((prev) => ({
          ...prev,
          song_url: uploaded.url,
          song_title: prev.song_title || uploaded.songTitle || null,
        }));
        setLocalSongPreview(null);
        toast.success("تم رفع الأغنية");
      }
      setUpdatedAt(uploaded.updatedAt);
    } catch {
      toast.error("حدث خطأ أثناء رفع الملف");
      if (kind === "cover") {
        setLocalCoverPreview(null);
      } else {
        setLocalSongPreview(null);
      }
    } finally {
      if (kind === "cover") setIsUploadingCover(false);
      else setIsUploadingSong(false);
    }
  };

  const handleSave = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!charCountValid) {
      toast.error("نص الرسالة يجب أن يكون بين 40 و 600 حرف");
      return;
    }

    setIsSaving(true);
    try {
      const pendingReason = newReason.trim();
      const reasonsToSave =
        pendingReason && form.love_reasons.length < 10
          ? [...form.love_reasons, pendingReason.slice(0, 160)]
          : form.love_reasons;

      const payload: LetterFormValues = {
        ...form,
        love_reasons: reasonsToSave,
      };

      const result = await saveLetterAction(payload);
      if (!result.ok || !result.data) {
        toast.error(result.error ?? "تعذر الحفظ");
        return;
      }

      setNewReason("");
      setUpdatedAt(result.data.updated_at);
      setForm({
        recipient_name: result.data.recipient_name,
        sender_name: result.data.sender_name,
        letter_text: result.data.letter_text,
        date_label: result.data.date_label,
        cover_photo_url: result.data.cover_photo_url,
        song_url: result.data.song_url,
        song_title: result.data.song_title,
        accent_color: normalizeHexColor(result.data.accent_color),
        relationship_start_date: result.data.relationship_start_date,
        love_reasons: result.data.love_reasons ?? [],
        memories: result.data.memories ?? [],
        closing_message: result.data.closing_message ?? null,
        passcode_enabled: result.data.passcode_enabled,
        passcode_question: result.data.passcode_question,
        passcode_answer: result.data.passcode_answer,
        passcode_hint: result.data.passcode_hint,
      });
      toast.success("تم الحفظ");
    } catch {
      toast.error("حدث خطأ أثناء الحفظ");
    } finally {
      setIsSaving(false);
    }
  };

  const inputClass =
    "focus-gold w-full min-h-[46px] rounded-[12px] border border-[#1E1B19]/18 bg-[#FAF7F2] px-3.5 text-base text-[#1E1B19]";

  return (
    <div className="min-h-dvh bg-[#E6DFD3] sm:py-6 flex justify-center overflow-x-clip">
      {/* Single mobile-first app shell on ALL screen sizes */}
      <div className="relative w-full max-w-[480px] min-h-dvh sm:min-h-0 sm:rounded-[28px] bg-[#F3EDE3] text-[#1E1B19] sm:shadow-[0_24px_70px_-24px_rgba(30,27,25,0.45)] sm:border sm:border-[#4A1220]/12 flex flex-col overflow-x-clip">
        {/* Compact sticky mobile header */}
        <header className="sticky top-0 z-30 border-b border-[#4A1220]/10 bg-[#F3EDE3]/95 backdrop-blur-md sm:rounded-t-[28px] px-4 pt-3.5 pb-3 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full bg-[#4A1220] text-[#F3EDE3] flex items-center justify-center shrink-0">
                <PenLine className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base font-bold text-[#4A1220] leading-tight truncate">
                  تعديل الرسالة
                </h1>
                <p className="text-[11px] text-[#1E1B19]/60 truncate">
                  آخر تعديل: {formatUpdatedAtArabic(updatedAt)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <Link
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="افتح الرسالة"
                title="افتح الرسالة"
                className="focus-gold w-11 h-11 rounded-full border border-[#4A1220]/20 bg-white inline-flex items-center justify-center text-[#4A1220] hover:bg-[#4A1220]/5"
              >
                <ExternalLink className="w-4 h-4" />
              </Link>

              <form action={logoutAction}>
                <button
                  type="submit"
                  aria-label="تسجيل الخروج"
                  title="تسجيل الخروج"
                  className="focus-gold w-11 h-11 rounded-full border border-[#1E1B19]/15 bg-white inline-flex items-center justify-center text-[#1E1B19]/75 hover:bg-[#1E1B19]/5 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>

          {/* Compact stats pills */}
          <div className="flex items-center gap-2 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[#4A1220] border border-[#4A1220]/10">
              <span>عدد المشاهدات:</span>
              <strong>{toArabicDigits(viewsCount)}</strong>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[#4A1220] border border-[#4A1220]/10">
              <span>الردود:</span>
              <strong>{toArabicDigits(replies.length)}</strong>
            </span>
          </div>

          {/* Always-visible segmented tabs */}
          <div className="grid grid-cols-2 gap-1.5 rounded-full bg-white p-1 border border-[#4A1220]/12">
            <button
              type="button"
              onClick={() => setActiveTab("edit")}
              className={`focus-gold min-h-[40px] rounded-full text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === "edit"
                  ? "bg-[#4A1220] text-[#F3EDE3] shadow-sm"
                  : "text-[#1E1B19]/70"
              }`}
            >
              <PenLine className="w-4 h-4" />
              <span>تعديل</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("preview")}
              className={`focus-gold min-h-[40px] rounded-full text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === "preview"
                  ? "bg-[#4A1220] text-[#F3EDE3] shadow-sm"
                  : "text-[#1E1B19]/70"
              }`}
            >
              <Eye className="w-4 h-4" />
              <span>معاينة</span>
            </button>
          </div>
        </header>

        {/* TAB 1: Mobile-first edit stack */}
        {activeTab === "edit" ? (
          <div className="flex-1 flex flex-col">
            <form
              id="letter-edit-form"
              onSubmit={handleSave}
              className="px-4 pt-4 pb-6 space-y-4"
            >
              {/* Basic letter card */}
              <div className="rounded-[18px] bg-white p-4 border border-[#4A1220]/10 shadow-sm space-y-4">
                <div>
                  <label
                    htmlFor="field-recipient"
                    className="block text-sm font-bold text-[#1E1B19] mb-1.5"
                  >
                    اسم المرسل إليه
                  </label>
                  <input
                    id="field-recipient"
                    type="text"
                    maxLength={60}
                    required
                    value={form.recipient_name}
                    onChange={(e) =>
                      handleFieldChange("recipient_name", e.target.value)
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="field-sender"
                    className="block text-sm font-bold text-[#1E1B19] mb-1.5"
                  >
                    اسمك
                  </label>
                  <input
                    id="field-sender"
                    type="text"
                    maxLength={60}
                    required
                    value={form.sender_name}
                    onChange={(e) =>
                      handleFieldChange("sender_name", e.target.value)
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="field-letter-text"
                      className="block text-sm font-bold text-[#1E1B19]"
                    >
                      نص الرسالة
                    </label>
                    <span
                      className={`text-xs font-semibold ${
                        charCountValid ? "text-[#4A1220]" : "text-rose-700"
                      }`}
                    >
                      {toArabicDigits(charCount)} / {toArabicDigits(600)}
                    </span>
                  </div>
                  <textarea
                    id="field-letter-text"
                    rows={6}
                    maxLength={600}
                    required
                    value={form.letter_text}
                    onChange={(e) =>
                      handleFieldChange("letter_text", e.target.value)
                    }
                    className="focus-gold w-full rounded-[12px] border border-[#1E1B19]/18 bg-[#FAF7F2] p-3.5 text-base leading-relaxed text-[#1E1B19] resize-y"
                  />
                  {!charCountValid ? (
                    <p className="mt-1 text-xs text-rose-700 font-medium">
                      يجب أن يكون النص بين ٤٠ و ٦٠٠ حرف.
                    </p>
                  ) : null}
                </div>

                <div>
                  <label
                    htmlFor="field-date"
                    className="block text-sm font-bold text-[#1E1B19] mb-1.5"
                  >
                    التاريخ
                  </label>
                  <input
                    id="field-date"
                    type="text"
                    maxLength={40}
                    required
                    value={form.date_label}
                    onChange={(e) =>
                      handleFieldChange("date_label", e.target.value)
                    }
                    placeholder="١.١.٢٠٢٧"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="field-color"
                    className="block text-sm font-bold text-[#1E1B19] mb-1.5"
                  >
                    اللون
                  </label>
                  <div className="flex items-center gap-2.5">
                    <input
                      id="field-color"
                      type="color"
                      value={normalizeHexColor(form.accent_color)}
                      onChange={(e) =>
                        handleFieldChange("accent_color", e.target.value)
                      }
                      className="focus-gold h-[46px] w-[56px] rounded-[12px] border border-[#1E1B19]/18 bg-[#FAF7F2] p-1 cursor-pointer shrink-0"
                    />
                    <input
                      type="text"
                      dir="ltr"
                      aria-label="كود اللون"
                      value={form.accent_color}
                      onChange={(e) =>
                        handleFieldChange("accent_color", e.target.value)
                      }
                      className={`${inputClass} font-mono text-start`}
                    />
                  </div>
                </div>
              </div>

              {/* Days together */}
              <div className="rounded-[18px] bg-white p-4 border border-[#4A1220]/10 shadow-sm space-y-2.5">
                <label
                  htmlFor="field-start-date"
                  className="flex items-center gap-2 text-sm font-bold text-[#4A1220]"
                >
                  <CalendarHeart className="w-4 h-4" />
                  <span>تاريخ بدايتكم معاً (عدّاد الأيام)</span>
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="field-start-date"
                    type="date"
                    value={form.relationship_start_date ?? ""}
                    onChange={(e) =>
                      handleFieldChange(
                        "relationship_start_date",
                        e.target.value || null
                      )
                    }
                    className={inputClass}
                  />
                  {form.relationship_start_date ? (
                    <button
                      type="button"
                      onClick={() =>
                        handleFieldChange("relationship_start_date", null)
                      }
                      className="focus-gold min-h-[46px] px-3 rounded-[12px] border border-[#1E1B19]/15 text-xs font-semibold text-[#1E1B19]/70 shrink-0 cursor-pointer"
                    >
                      إزالة
                    </button>
                  ) : null}
                </div>
              </div>

              {/* Passcode lock */}
              <div className="rounded-[18px] bg-white p-4 border border-[#4A1220]/10 shadow-sm space-y-3">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <span className="flex items-center gap-2 text-sm font-bold text-[#4A1220]">
                    <Lock className="w-4 h-4" />
                    <span>قفل الرسالة بسؤال رومانسي</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={form.passcode_enabled}
                    onChange={(e) =>
                      handleFieldChange("passcode_enabled", e.target.checked)
                    }
                    className="h-5 w-5 accent-[#4A1220] cursor-pointer"
                  />
                </label>

                {form.passcode_enabled ? (
                  <div className="space-y-3 pt-1">
                    <div>
                      <label
                        htmlFor="field-pass-q"
                        className="block text-xs font-semibold text-[#1E1B19]/75 mb-1"
                      >
                        السؤال
                      </label>
                      <input
                        id="field-pass-q"
                        type="text"
                        maxLength={140}
                        value={form.passcode_question}
                        onChange={(e) =>
                          handleFieldChange("passcode_question", e.target.value)
                        }
                        placeholder="متى كان أول لقاء بيننا؟"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="field-pass-a"
                        className="block text-xs font-semibold text-[#1E1B19]/75 mb-1"
                      >
                        الإجابة الصحيحة (سرية)
                      </label>
                      <input
                        id="field-pass-a"
                        type="text"
                        maxLength={80}
                        value={form.passcode_answer ?? ""}
                        onChange={(e) =>
                          handleFieldChange(
                            "passcode_answer",
                            e.target.value || null
                          )
                        }
                        placeholder="مثال: 14/2 أو قهوة"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="field-pass-h"
                        className="block text-xs font-semibold text-[#1E1B19]/75 mb-1"
                      >
                        تلميح صغير (اختياري)
                      </label>
                      <input
                        id="field-pass-h"
                        type="text"
                        maxLength={120}
                        value={form.passcode_hint ?? ""}
                        onChange={(e) =>
                          handleFieldChange(
                            "passcode_hint",
                            e.target.value || null
                          )
                        }
                        placeholder="في شهر فبراير…"
                        className={inputClass}
                      />
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Cover photo & Song */}
              <div className="rounded-[18px] bg-white p-4 border border-[#4A1220]/10 shadow-sm space-y-5">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#4A1220]">
                      صورة الغلاف
                    </span>
                    <span className="text-[11px] text-[#1E1B19]/50">
                      حتى ٨ ميجابايت
                    </span>
                  </div>

                  <input
                    ref={coverInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => handleFileUpload("cover", e)}
                  />

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isUploadingCover}
                      onClick={() => coverInputRef.current?.click()}
                      className="focus-gold flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 rounded-[12px] border border-[#4A1220]/25 bg-[#FAF7F2] px-4 text-sm font-semibold text-[#4A1220] cursor-pointer disabled:opacity-60"
                    >
                      {isUploadingCover ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <ImagePlus className="w-4 h-4" />
                      )}
                      <span>
                        {isUploadingCover ? "جاري الرفع..." : "رفع صورة جديدة"}
                      </span>
                    </button>

                    {form.cover_photo_url ? (
                      <button
                        type="button"
                        onClick={() => handleFieldChange("cover_photo_url", null)}
                        aria-label="إزالة صورة الغلاف"
                        className="focus-gold w-[46px] h-[46px] rounded-[12px] border border-[#1E1B19]/15 inline-flex items-center justify-center text-[#1E1B19]/65 hover:text-rose-700 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="pt-4 border-t border-[#1E1B19]/10 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#4A1220]">
                      الأغنية
                    </span>
                    <span className="text-[11px] text-[#1E1B19]/50">
                      mp3 — حتى ١٠ ميجابايت
                    </span>
                  </div>

                  <input
                    ref={songInputRef}
                    type="file"
                    accept="audio/mpeg,audio/mp3,.mp3"
                    className="hidden"
                    onChange={(e) => handleFileUpload("song", e)}
                  />

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isUploadingSong}
                      onClick={() => songInputRef.current?.click()}
                      className="focus-gold flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 rounded-[12px] border border-[#4A1220]/25 bg-[#FAF7F2] px-4 text-sm font-semibold text-[#4A1220] cursor-pointer disabled:opacity-60"
                    >
                      {isUploadingSong ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Music className="w-4 h-4" />
                      )}
                      <span>
                        {isUploadingSong ? "جاري الرفع..." : "رفع ملف mp3"}
                      </span>
                    </button>

                    {form.song_url ? (
                      <button
                        type="button"
                        onClick={() => {
                          handleFieldChange("song_url", null);
                          handleFieldChange("song_title", null);
                        }}
                        aria-label="إزالة الأغنية"
                        className="focus-gold w-[46px] h-[46px] rounded-[12px] border border-[#1E1B19]/15 inline-flex items-center justify-center text-[#1E1B19]/65 hover:text-rose-700 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    ) : null}
                  </div>

                  <input
                    id="field-song-title"
                    type="text"
                    maxLength={120}
                    value={form.song_title ?? ""}
                    onChange={(e) =>
                      handleFieldChange("song_title", e.target.value || null)
                    }
                    placeholder="اسم الأغنية (اختياري)"
                    className={inputClass}
                  />
                </div>
              </div>
            </form>

            {/* Instant auto-save cards section */}
            <div className="px-4 pb-24 space-y-4">
              {/* Love reasons flip cards */}
              <div className="rounded-[18px] bg-white p-4 border border-[#4A1220]/10 shadow-sm space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 text-sm font-bold text-[#4A1220]">
                    <Heart className="w-4 h-4" />
                    <span>كروت «أسباب بحبك»</span>
                  </h2>
                  <span className="text-xs font-semibold text-[#1E1B19]/50">
                    {toArabicDigits(form.love_reasons.length)} / {toArabicDigits(10)}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={160}
                    value={newReason}
                    onChange={(e) => setNewReason(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void handleAddReason();
                      }
                    }}
                    placeholder="اكتب سبباً قصيراً..."
                    className={inputClass}
                  />
                  <button
                    type="button"
                    disabled={isSavingReasons}
                    onClick={handleAddReason}
                    className="focus-gold min-h-[46px] px-4 rounded-[12px] bg-[#4A1220] text-[#F3EDE3] text-sm font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    {isSavingReasons ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Plus className="w-4 h-4" />
                    )}
                    <span>إضافة</span>
                  </button>
                </div>

                {form.love_reasons.length > 0 ? (
                  <ul className="space-y-2">
                    {form.love_reasons.map((reason, idx) => (
                      <li
                        key={`${idx}-${reason.slice(0, 10)}`}
                        className="flex items-center justify-between gap-2 rounded-[12px] bg-[#FAF7F2] border border-[#4A1220]/10 px-3 py-2.5 text-sm"
                      >
                        <span className="text-[#1E1B19] leading-snug">
                          <strong className="text-[#4A1220] me-1.5">
                            {toArabicDigits(idx + 1)}.
                          </strong>
                          {reason}
                        </span>
                        <button
                          type="button"
                          disabled={isSavingReasons}
                          onClick={() => handleRemoveReason(idx)}
                          aria-label="حذف السبب"
                          className="focus-gold w-9 h-9 rounded-full inline-flex items-center justify-center text-[#1E1B19]/50 hover:text-rose-700 shrink-0 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>

              {/* Horizontal memories gallery */}
              <div className="rounded-[18px] bg-white p-4 border border-[#4A1220]/10 shadow-sm space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 text-sm font-bold text-[#4A1220]">
                    <Images className="w-4 h-4" />
                    <span>ذكرياتنا (صور أفقية)</span>
                  </h2>
                  <span className="text-xs font-semibold text-[#1E1B19]/50">
                    {toArabicDigits(form.memories.length)} / {toArabicDigits(15)}
                  </span>
                </div>

                <input
                  type="text"
                  maxLength={140}
                  value={memoryCaption}
                  onChange={(e) => setMemoryCaption(e.target.value)}
                  placeholder="تعليق صغير تحت الصورة (اختياري)"
                  className={inputClass}
                />
                <input
                  type="text"
                  maxLength={40}
                  value={memoryDate}
                  onChange={(e) => setMemoryDate(e.target.value)}
                  placeholder="التاريخ (مثال: ١٤.٢.٢٠٢٦)"
                  className={inputClass}
                />

                <input
                  ref={memoryInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleUploadMemory}
                />

                <button
                  type="button"
                  disabled={isUploadingMemory || form.memories.length >= 15}
                  onClick={() => memoryInputRef.current?.click()}
                  className="focus-gold w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#4A1220] text-sm font-bold text-[#F3EDE3] cursor-pointer disabled:opacity-60"
                >
                  {isUploadingMemory ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ImagePlus className="w-4 h-4" />
                  )}
                  <span>
                    {isUploadingMemory ? "جاري رفع الصورة..." : "إضافة صورة للذكريات"}
                  </span>
                </button>

                {form.memories.length > 0 ? (
                  <div className="flex gap-2.5 overflow-x-auto pb-1 pt-1">
                    {form.memories.map((item) => (
                      <div
                        key={item.id}
                        className="relative shrink-0 w-[112px] rounded-[12px] bg-[#FAF7F2] border border-[#4A1220]/12 p-1"
                      >
                        <div className="relative w-full aspect-[4/5] rounded-[8px] overflow-hidden bg-[#1E1B19]/10">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.url}
                            alt={item.caption || "ذكرى"}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            disabled={deletingMemoryId === item.id}
                            onClick={() => handleDeleteMemory(item.id)}
                            aria-label="حذف الصورة"
                            className="focus-gold absolute top-1 end-1 w-8 h-8 rounded-full bg-black/65 text-white inline-flex items-center justify-center cursor-pointer disabled:opacity-50"
                          >
                            {deletingMemoryId === item.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                        {item.caption ? (
                          <p className="mt-1 text-[10px] font-medium text-[#1E1B19] line-clamp-1">
                            {item.caption}
                          </p>
                        ) : null}
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>

              {/* Final closing message */}
              <div className="rounded-[18px] bg-white p-4 border border-[#4A1220]/10 shadow-sm space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 text-sm font-bold text-[#4A1220]">
                    <Sparkles className="w-4 h-4" />
                    <span>الرسالة الأخيرة (بعد الصور)</span>
                  </h2>
                  <span className="text-[11px] text-[#1E1B19]/50">
                    {toArabicDigits((form.closing_message ?? "").trim().length)} /{" "}
                    {toArabicDigits(600)}
                  </span>
                </div>
                <textarea
                  rows={4}
                  maxLength={600}
                  value={form.closing_message ?? ""}
                  onChange={(e) =>
                    handleFieldChange("closing_message", e.target.value || null)
                  }
                  placeholder="وفي النهاية… شكراً لأنك موجودة في حياتي."
                  className="focus-gold w-full rounded-[12px] border border-[#1E1B19]/18 bg-[#FAF7F2] p-3.5 text-base leading-relaxed text-[#1E1B19] resize-y"
                />
                <button
                  type="button"
                  disabled={isSavingClosing}
                  onClick={handleSaveClosing}
                  className="focus-gold w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-[#4A1220] text-sm font-bold text-[#F3EDE3] cursor-pointer disabled:opacity-60"
                >
                  {isSavingClosing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  <span>حفظ الرسالة الأخيرة</span>
                </button>
              </div>

              {/* Replies inbox */}
              <div className="rounded-[18px] bg-white p-4 border border-[#4A1220]/10 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-sm font-bold text-[#4A1220]">
                    <MessageCircleHeart className="w-4 h-4" />
                    <span>ردودها عليك</span>
                  </h2>
                  <span className="text-xs font-semibold text-[#1E1B19]/50">
                    {toArabicDigits(replies.length)}
                  </span>
                </div>

                {replies.length === 0 ? (
                  <p className="text-xs text-[#1E1B19]/55">
                    لا توجد ردود بعد.
                  </p>
                ) : (
                  <ul className="space-y-2.5">
                    {replies.map((reply) => (
                      <li
                        key={reply.id}
                        className="rounded-[12px] bg-[#FAF7F2] border border-[#4A1220]/10 p-3 flex items-start justify-between gap-2.5"
                      >
                        <div className="min-w-0">
                          <p className="text-sm text-[#1E1B19] leading-relaxed whitespace-pre-wrap break-words">
                            {reply.reply_text}
                          </p>
                          <time className="mt-1.5 block text-[11px] text-[#1E1B19]/50">
                            {formatUpdatedAtArabic(reply.created_at)}
                          </time>
                        </div>
                        <button
                          type="button"
                          disabled={deletingReplyId === reply.id}
                          onClick={() => handleDeleteReply(reply.id)}
                          aria-label="حذف الرد"
                          className="focus-gold w-9 h-9 rounded-full inline-flex items-center justify-center text-[#1E1B19]/45 hover:text-rose-700 shrink-0 cursor-pointer"
                        >
                          {deletingReplyId === reply.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Sticky bottom Save bar under the thumb */}
            <div className="sticky bottom-0 z-30 border-t border-[#4A1220]/12 bg-[#F3EDE3]/95 backdrop-blur-md p-3 sm:rounded-b-[28px]">
              <button
                type="submit"
                form="letter-edit-form"
                disabled={isSaving || !charCountValid}
                className="focus-gold w-full min-h-[48px] rounded-full bg-[#4A1220] text-[#F3EDE3] text-sm font-bold inline-flex items-center justify-center gap-2 shadow-lg shadow-[#4A1220]/25 hover:opacity-95 disabled:opacity-60 cursor-pointer"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>جاري الحفظ...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>حفظ</span>
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          /* TAB 2: Full-width mobile live preview */
          <div className="flex-1 bg-[#14100F] sm:rounded-b-[28px] overflow-hidden">
            <LetterExperience letter={previewLetter} preview />
          </div>
        )}
      </div>
    </div>
  );
}
