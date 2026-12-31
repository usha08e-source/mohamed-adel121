const ARABIC_INDIC_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"] as const;

export function toArabicDigits(input: string | number): string {
  return String(input).replace(/\d/g, (digit) => {
    const idx = Number(digit);
    return ARABIC_INDIC_DIGITS[idx] ?? digit;
  });
}

export function toWesternDigits(input: string): string {
  return input.replace(/[٠-٩]/g, (digit) => {
    const idx = ARABIC_INDIC_DIGITS.indexOf(
      digit as (typeof ARABIC_INDIC_DIGITS)[number]
    );
    return idx === -1 ? digit : String(idx);
  });
}

export function normalizePasscodeAnswer(input: string): string {
  return toWesternDigits(input)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي");
}

export function formatUpdatedAtArabic(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return toArabicDigits(isoString);
  }
  try {
    return new Intl.DateTimeFormat("ar-EG", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(date);
  } catch {
    return toArabicDigits(date.toLocaleString("en-GB"));
  }
}

export function calculateDaysSince(isoDate: string | null | undefined): number | null {
  if (!isoDate) return null;
  const trimmed = isoDate.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!year || !month || !day) return null;

  const start = new Date(year, month - 1, day);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = today.getTime() - start.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  return diffDays >= 0 ? diffDays : null;
}

export function formatDaysTogetherArabic(days: number): string {
  if (days === 0) return "اليوم هو أول يوم لنا معاً";
  if (days === 1) return "منذ يوم واحد وأنتِ أجمل ما حدث لي";
  if (days === 2) return "منذ يومين وأنتِ أجمل ما حدث لي";
  const mod100 = days % 100;
  const unit = mod100 >= 3 && mod100 <= 10 ? "أيام" : "يوماً";
  return `منذ ${toArabicDigits(days)} ${unit} وأنتِ أجمل ما حدث لي`;
}
