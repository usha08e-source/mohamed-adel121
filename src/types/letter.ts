export interface MemoryItem {
  id: string;
  url: string;
  caption: string;
  date: string | null;
}

export interface LetterRow {
  id: number;
  recipient_name: string;
  sender_name: string;
  letter_text: string;
  date_label: string;
  cover_photo_url: string | null;
  song_url: string | null;
  song_title: string | null;
  accent_color: string;
  relationship_start_date: string | null;
  love_reasons: string[];
  memories: MemoryItem[];
  closing_message: string | null;
  passcode_enabled: boolean;
  passcode_question: string;
  passcode_hint: string | null;
  updated_at: string;
}

export interface AdminLetterRow extends LetterRow {
  passcode_answer: string | null;
}

export interface LetterFormValues {
  recipient_name: string;
  sender_name: string;
  letter_text: string;
  date_label: string;
  cover_photo_url: string | null;
  song_url: string | null;
  song_title: string | null;
  accent_color: string;
  relationship_start_date: string | null;
  love_reasons: string[];
  memories: MemoryItem[];
  closing_message: string | null;
  passcode_enabled: boolean;
  passcode_question: string;
  passcode_answer: string | null;
  passcode_hint: string | null;
}

export interface LetterReply {
  id: number;
  reply_text: string;
  created_at: string;
}

export interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
}
