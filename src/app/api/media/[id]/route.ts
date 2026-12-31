import { NextResponse } from "next/server";
import { getMediaDirect, hasDirectDatabaseUrl } from "@/lib/db";

export const dynamic = "force-dynamic";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (!hasDirectDatabaseUrl()) {
    return NextResponse.json(
      { error: "Media storage unavailable" },
      { status: 503 }
    );
  }

  try {
    const media = await getMediaDirect(id);
    if (!media) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const totalSize = media.data.byteLength;
    const rangeHeader = request.headers.get("range");

    // Support HTTP byte-range requests so iOS Safari / Howler play mp3 seamlessly
    if (rangeHeader) {
      const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
      if (match) {
        const start = match[1] ? Number(match[1]) : 0;
        const end = match[2] ? Number(match[2]) : totalSize - 1;
        const safeStart = Number.isFinite(start) && start >= 0 ? start : 0;
        const safeEnd =
          Number.isFinite(end) && end < totalSize ? end : totalSize - 1;

        if (safeStart <= safeEnd && safeStart < totalSize) {
          const chunk = media.data.subarray(safeStart, safeEnd + 1);
          return new NextResponse(new Uint8Array(chunk), {
            status: 206,
            headers: {
              "Content-Type": media.contentType,
              "Content-Range": `bytes ${safeStart}-${safeEnd}/${totalSize}`,
              "Content-Length": String(chunk.byteLength),
              "Accept-Ranges": "bytes",
              "Cache-Control": "public, max-age=31536000, immutable",
            },
          });
        }
      }
    }

    return new NextResponse(new Uint8Array(media.data), {
      status: 200,
      headers: {
        "Content-Type": media.contentType,
        "Content-Length": String(totalSize),
        "Accept-Ranges": "bytes",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (err) {
    console.error("[GET /api/media/[id]] Failed:", err);
    return NextResponse.json(
      { error: "Failed to load media" },
      { status: 500 }
    );
  }
}
