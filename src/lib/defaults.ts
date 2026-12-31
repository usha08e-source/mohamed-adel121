export const DEFAULT_COVER_PHOTO_PATH = "/images/cover-default.svg";
export const DEFAULT_ACCENT_COLOR = "#4A1220";
export const LETTER_STORAGE_BUCKET = "letter";

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB
export const MAX_AUDIO_BYTES = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const ALLOWED_AUDIO_MIME_TYPES = [
  "audio/mpeg",
  "audio/mp3",
] as const;

export const DEFAULT_LETTER_TEXT = `إلى حبيبتي،

في أول يوم من هذا العام لم أطلب شيئاً جديداً.
كل ما أريده أن يبقى هذا القلب على حاله،
وأن تكوني أول من يقرأ فرحي وآخر من يعرف تعبي.

كل عام وأنتِ البيت الذي أعود إليه،
والصوت الذي يجعل كل شيء أهون.`;
