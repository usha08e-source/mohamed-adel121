import "server-only";
import { Pool } from "pg";
import type {
  AdminLetterRow,
  LetterFormValues,
  LetterReply,
  LetterRow,
  MemoryItem,
} from "@/types/letter";

const globalForPg = globalThis as unknown as {
  __arabicLetterPgPool?: Pool;
  __arabicLetterSchemaEnsured?: boolean;
};

export function hasDirectDatabaseUrl(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim() !== "");
}

function getPool(): Pool {
  if (!globalForPg.__arabicLetterPgPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL is not configured");
    }
    globalForPg.__arabicLetterPgPool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 60000,
      connectionTimeoutMillis: 12000,
      keepAlive: true,
    });
  }
  return globalForPg.__arabicLetterPgPool;
}

async function ensureSchemaOnce(): Promise<void> {
  if (globalForPg.__arabicLetterSchemaEnsured) return;
  const pool = getPool();
  await pool.query(`
    ALTER TABLE public.letter
      ADD COLUMN IF NOT EXISTS relationship_start_date date,
      ADD COLUMN IF NOT EXISTS love_reasons jsonb NOT NULL DEFAULT '[]'::jsonb,
      ADD COLUMN IF NOT EXISTS memories jsonb NOT NULL DEFAULT '[]'::jsonb,
      ADD COLUMN IF NOT EXISTS closing_message text,
      ADD COLUMN IF NOT EXISTS passcode_enabled boolean NOT NULL DEFAULT false,
      ADD COLUMN IF NOT EXISTS passcode_question text NOT NULL DEFAULT 'متى كان أول لقاء بيننا؟',
      ADD COLUMN IF NOT EXISTS passcode_answer text,
      ADD COLUMN IF NOT EXISTS passcode_hint text;

    CREATE TABLE IF NOT EXISTS public.letter_media (
      id uuid PRIMARY KEY,
      content_type text NOT NULL,
      data bytea NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `);
  globalForPg.__arabicLetterSchemaEnsured = true;
}

function parseLoveReasons(value: unknown): string[] {
  let raw = value;
  if (typeof raw === "string" && raw.trim().startsWith("[")) {
    try {
      raw = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (Array.isArray(raw)) {
    return raw
      .filter((item): item is string => typeof item === "string")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function parseMemories(value: unknown): MemoryItem[] {
  let raw = value;
  if (typeof raw === "string" && raw.trim().startsWith("[")) {
    try {
      raw = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(raw)) return [];
  const items: MemoryItem[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as Record<string, unknown>;
    const id = typeof obj.id === "string" ? obj.id.trim() : "";
    const url = typeof obj.url === "string" ? obj.url.trim() : "";
    if (!id || !url) continue;
    items.push({
      id,
      url,
      caption: typeof obj.caption === "string" ? obj.caption.trim() : "",
      date:
        typeof obj.date === "string" && obj.date.trim() !== ""
          ? obj.date.trim()
          : null,
    });
  }
  return items;
}

function parseDateColumn(value: unknown): string | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, "0");
    const d = String(value.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  if (typeof value === "string" && value.trim() !== "") {
    return value.trim().slice(0, 10);
  }
  return null;
}

function mapPublicLetterRow(row: Record<string, unknown>): LetterRow {
  const updatedAtValue = row.updated_at;
  const updatedAtIso =
    updatedAtValue instanceof Date
      ? updatedAtValue.toISOString()
      : typeof updatedAtValue === "string"
        ? updatedAtValue
        : new Date().toISOString();

  return {
    id: Number(row.id),
    recipient_name: String(row.recipient_name ?? "حبيبتي"),
    sender_name: String(row.sender_name ?? "محمد"),
    letter_text: String(row.letter_text ?? ""),
    date_label: String(row.date_label ?? "١.١.٢٠٢٧"),
    cover_photo_url:
      typeof row.cover_photo_url === "string" ? row.cover_photo_url : null,
    song_url: typeof row.song_url === "string" ? row.song_url : null,
    song_title: typeof row.song_title === "string" ? row.song_title : null,
    accent_color: String(row.accent_color ?? "#4A1220"),
    relationship_start_date: parseDateColumn(row.relationship_start_date),
    love_reasons: parseLoveReasons(row.love_reasons),
    memories: parseMemories(row.memories),
    closing_message:
      typeof row.closing_message === "string" && row.closing_message.trim() !== ""
        ? row.closing_message
        : null,
    passcode_enabled: Boolean(row.passcode_enabled),
    passcode_question: String(row.passcode_question ?? "متى كان أول لقاء بيننا؟"),
    passcode_hint:
      typeof row.passcode_hint === "string" && row.passcode_hint.trim() !== ""
        ? row.passcode_hint
        : null,
    updated_at: updatedAtIso,
  };
}

function mapAdminLetterRow(row: Record<string, unknown>): AdminLetterRow {
  return {
    ...mapPublicLetterRow(row),
    passcode_answer:
      typeof row.passcode_answer === "string" && row.passcode_answer.trim() !== ""
        ? row.passcode_answer
        : null,
  };
}

const PUBLIC_SELECT_COLUMNS = `
  id, recipient_name, sender_name, letter_text, date_label,
  cover_photo_url, song_url, song_title, accent_color,
  relationship_start_date, love_reasons, memories, closing_message,
  passcode_enabled, passcode_question, passcode_hint, updated_at
`;

const ADMIN_SELECT_COLUMNS = `
  ${PUBLIC_SELECT_COLUMNS}, passcode_answer
`;

export async function getLetterRowDirect(): Promise<LetterRow | null> {
  const pool = getPool();
  const queryText = `SELECT ${PUBLIC_SELECT_COLUMNS}
     FROM public.letter
     WHERE id = 1
     LIMIT 1`;
  try {
    const result = await pool.query(queryText);
    const firstRow = result.rows[0] as Record<string, unknown> | undefined;
    return firstRow ? mapPublicLetterRow(firstRow) : null;
  } catch (err) {
    // Only run idempotent column migration if a column is actually missing (42703)
    const pgCode =
      typeof err === "object" && err !== null && "code" in err
        ? String((err as { code?: unknown }).code)
        : "";
    if (pgCode === "42703") {
      await ensureSchemaOnce();
      const retry = await pool.query(queryText);
      const retryRow = retry.rows[0] as Record<string, unknown> | undefined;
      return retryRow ? mapPublicLetterRow(retryRow) : null;
    }
    throw err;
  }
}

export async function getAdminLetterRowDirect(): Promise<AdminLetterRow | null> {
  await ensureSchemaOnce();
  const pool = getPool();
  const result = await pool.query(
    `SELECT ${ADMIN_SELECT_COLUMNS}
     FROM public.letter
     WHERE id = 1
     LIMIT 1`
  );
  const firstRow = result.rows[0] as Record<string, unknown> | undefined;
  return firstRow ? mapAdminLetterRow(firstRow) : null;
}

export async function getLetterPasscodeStateDirect(): Promise<{
  enabled: boolean;
  answer: string | null;
} | null> {
  await ensureSchemaOnce();
  const pool = getPool();
  const result = await pool.query(
    `SELECT passcode_enabled, passcode_answer
     FROM public.letter
     WHERE id = 1
     LIMIT 1`
  );
  const firstRow = result.rows[0] as
    | { passcode_enabled?: boolean; passcode_answer?: string | null }
    | undefined;
  if (!firstRow) return null;
  return {
    enabled: Boolean(firstRow.passcode_enabled),
    answer:
      typeof firstRow.passcode_answer === "string"
        ? firstRow.passcode_answer
        : null,
  };
}

export async function updateLetterRowDirect(
  values: LetterFormValues
): Promise<AdminLetterRow> {
  await ensureSchemaOnce();
  const pool = getPool();
  const cleanDate =
    values.relationship_start_date && values.relationship_start_date.trim() !== ""
      ? values.relationship_start_date.trim()
      : null;

  const result = await pool.query(
    `UPDATE public.letter
     SET recipient_name = $1,
         sender_name = $2,
         letter_text = $3,
         date_label = $4,
         accent_color = $5,
         cover_photo_url = $6,
         song_url = $7,
         song_title = $8,
         relationship_start_date = $9,
         love_reasons = $10::jsonb,
         memories = $11::jsonb,
         closing_message = $12,
         passcode_enabled = $13,
         passcode_question = $14,
         passcode_answer = $15,
         passcode_hint = $16,
         updated_at = now()
     WHERE id = 1
     RETURNING ${ADMIN_SELECT_COLUMNS}`,
    [
      values.recipient_name,
      values.sender_name,
      values.letter_text,
      values.date_label,
      values.accent_color,
      values.cover_photo_url || null,
      values.song_url || null,
      values.song_title || null,
      cleanDate,
      JSON.stringify(values.love_reasons),
      JSON.stringify(values.memories ?? []),
      values.closing_message || null,
      values.passcode_enabled,
      values.passcode_question || "متى كان أول لقاء بيننا؟",
      values.passcode_answer || null,
      values.passcode_hint || null,
    ]
  );
  const firstRow = result.rows[0] as Record<string, unknown> | undefined;
  if (!firstRow) {
    throw new Error("Letter row (id=1) not found");
  }
  return mapAdminLetterRow(firstRow);
}

export async function updateLoveReasonsDirect(
  reasons: string[]
): Promise<AdminLetterRow> {
  await ensureSchemaOnce();
  const pool = getPool();
  const result = await pool.query(
    `UPDATE public.letter
     SET love_reasons = $1::jsonb,
         updated_at = now()
     WHERE id = 1
     RETURNING ${ADMIN_SELECT_COLUMNS}`,
    [JSON.stringify(reasons)]
  );
  const firstRow = result.rows[0] as Record<string, unknown> | undefined;
  if (!firstRow) {
    throw new Error("Letter row (id=1) not found");
  }
  return mapAdminLetterRow(firstRow);
}

export async function updateMemoriesDirect(
  memories: MemoryItem[]
): Promise<AdminLetterRow> {
  await ensureSchemaOnce();
  const pool = getPool();
  const result = await pool.query(
    `UPDATE public.letter
     SET memories = $1::jsonb,
         updated_at = now()
     WHERE id = 1
     RETURNING ${ADMIN_SELECT_COLUMNS}`,
    [JSON.stringify(memories)]
  );
  const firstRow = result.rows[0] as Record<string, unknown> | undefined;
  if (!firstRow) {
    throw new Error("Letter row (id=1) not found");
  }
  return mapAdminLetterRow(firstRow);
}

export async function updateClosingMessageDirect(
  closingMessage: string | null
): Promise<AdminLetterRow> {
  await ensureSchemaOnce();
  const pool = getPool();
  const result = await pool.query(
    `UPDATE public.letter
     SET closing_message = $1,
         updated_at = now()
     WHERE id = 1
     RETURNING ${ADMIN_SELECT_COLUMNS}`,
    [closingMessage && closingMessage.trim() !== "" ? closingMessage.trim() : null]
  );
  const firstRow = result.rows[0] as Record<string, unknown> | undefined;
  if (!firstRow) {
    throw new Error("Letter row (id=1) not found");
  }
  return mapAdminLetterRow(firstRow);
}

export async function insertMediaDirect(
  contentType: string,
  data: Buffer
): Promise<string> {
  await ensureSchemaOnce();
  const pool = getPool();
  const mediaId = crypto.randomUUID();
  await pool.query(
    `INSERT INTO public.letter_media (id, content_type, data)
     VALUES ($1, $2, $3)`,
    [mediaId, contentType, data]
  );
  return mediaId;
}

export async function getMediaDirect(
  id: string
): Promise<{ contentType: string; data: Buffer } | null> {
  const pool = getPool();
  const result = await pool.query(
    `SELECT content_type, data FROM public.letter_media WHERE id = $1 LIMIT 1`,
    [id]
  );
  const row = result.rows[0] as
    | { content_type?: string; data?: Buffer }
    | undefined;
  if (!row?.data || !row.content_type) return null;
  return { contentType: row.content_type, data: row.data };
}

export async function deleteMediaDirect(id: string): Promise<void> {
  await ensureSchemaOnce();
  const pool = getPool();
  await pool.query(`DELETE FROM public.letter_media WHERE id = $1`, [id]);
}

export async function updateLetterMediaDirect(params: {
  cover_photo_url?: string;
  song_url?: string;
  song_title?: string;
}): Promise<AdminLetterRow> {
  await ensureSchemaOnce();
  const pool = getPool();
  const result =
    params.cover_photo_url !== undefined
      ? await pool.query(
          `UPDATE public.letter
           SET cover_photo_url = $1, updated_at = now()
           WHERE id = 1
           RETURNING ${ADMIN_SELECT_COLUMNS}`,
          [params.cover_photo_url]
        )
      : await pool.query(
          `UPDATE public.letter
           SET song_url = $1,
               song_title = COALESCE(NULLIF($2, ''), song_title),
               updated_at = now()
           WHERE id = 1
           RETURNING ${ADMIN_SELECT_COLUMNS}`,
          [params.song_url ?? null, params.song_title ?? ""]
        );

  const firstRow = result.rows[0] as Record<string, unknown> | undefined;
  if (!firstRow) {
    throw new Error("Letter row (id=1) not found");
  }
  return mapAdminLetterRow(firstRow);
}

export async function recordLetterViewDirect(
  userAgent: string | null
): Promise<void> {
  const pool = getPool();
  await pool.query(
    `INSERT INTO public.letter_views (user_agent) VALUES ($1)`,
    [userAgent]
  );
}

export async function getLetterViewsCountDirect(): Promise<number> {
  const pool = getPool();
  const result = await pool.query(
    `SELECT count(*)::int AS count FROM public.letter_views`
  );
  const row = result.rows[0] as { count?: number } | undefined;
  return Number(row?.count ?? 0);
}

export async function createLetterReplyDirect(
  replyText: string
): Promise<LetterReply> {
  const pool = getPool();
  const result = await pool.query(
    `INSERT INTO public.letter_replies (reply_text)
     VALUES ($1)
     RETURNING id, reply_text, created_at`,
    [replyText]
  );
  const row = result.rows[0] as Record<string, unknown> | undefined;
  if (!row) {
    throw new Error("Failed to insert reply");
  }
  return {
    id: Number(row.id),
    reply_text: String(row.reply_text ?? ""),
    created_at:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at ?? new Date().toISOString()),
  };
}

export async function listLetterRepliesDirect(): Promise<LetterReply[]> {
  const pool = getPool();
  const result = await pool.query(
    `SELECT id, reply_text, created_at
     FROM public.letter_replies
     ORDER BY created_at DESC
     LIMIT 50`
  );
  return result.rows.map((row) => {
    const r = row as Record<string, unknown>;
    return {
      id: Number(r.id),
      reply_text: String(r.reply_text ?? ""),
      created_at:
        r.created_at instanceof Date
          ? r.created_at.toISOString()
          : String(r.created_at ?? new Date().toISOString()),
    };
  });
}

export async function deleteLetterReplyDirect(id: number): Promise<void> {
  const pool = getPool();
  await pool.query(`DELETE FROM public.letter_replies WHERE id = $1`, [id]);
}

export async function getEditPageBundleDirect(): Promise<{
  letter: AdminLetterRow | null;
  viewsCount: number;
  replies: LetterReply[];
}> {
  await ensureSchemaOnce();
  const pool = getPool();
  const result = await pool.query(
    `SELECT
       (SELECT row_to_json(l) FROM (
         SELECT id, recipient_name, sender_name, letter_text, date_label,
                cover_photo_url, song_url, song_title, accent_color,
                relationship_start_date, love_reasons, memories, closing_message,
                passcode_enabled, passcode_question, passcode_hint, passcode_answer, updated_at
         FROM public.letter
         WHERE id = 1
         LIMIT 1
       ) l) AS letter_row,
       (SELECT count(*)::int FROM public.letter_views) AS views_count,
       (SELECT COALESCE(json_agg(r ORDER BY r.created_at DESC), '[]'::json)
        FROM (
          SELECT id, reply_text, created_at
          FROM public.letter_replies
          ORDER BY created_at DESC
          LIMIT 50
        ) r) AS replies_list`
  );

  const row = result.rows[0] as
    | {
        letter_row?: Record<string, unknown> | null;
        views_count?: number;
        replies_list?: unknown[];
      }
    | undefined;

  const rawReplies = Array.isArray(row?.replies_list) ? row.replies_list : [];
  const replies: LetterReply[] = rawReplies.map((item) => {
    const r = (item ?? {}) as Record<string, unknown>;
    return {
      id: Number(r.id),
      reply_text: String(r.reply_text ?? ""),
      created_at:
        r.created_at instanceof Date
          ? r.created_at.toISOString()
          : String(r.created_at ?? new Date().toISOString()),
    };
  });

  return {
    letter: row?.letter_row ? mapAdminLetterRow(row.letter_row) : null,
    viewsCount: Number(row?.views_count ?? 0),
    replies,
  };
}
