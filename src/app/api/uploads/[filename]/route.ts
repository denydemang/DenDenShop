import { open, stat } from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import {
  getImageContentType,
  getUploadDir,
  isVideoFilename,
  parseHttpByteRange,
  sanitizeUploadFilename,
} from "@/lib/uploads";

async function readByteSlice(
  filePath: string,
  start: number,
  length: number
): Promise<Uint8Array> {
  const handle = await open(filePath, "r");
  try {
    const buffer = Buffer.alloc(length);
    await handle.read(buffer, 0, length, start);
    return buffer;
  } finally {
    await handle.close();
  }
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  const safeName = sanitizeUploadFilename(filename);
  if (!safeName) {
    return NextResponse.json({ error: "Nama file tidak valid." }, { status: 400 });
  }

  const uploadDir = getUploadDir();
  const filePath = path.join(uploadDir, safeName);

  if (!filePath.startsWith(uploadDir + path.sep)) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  let fileSize = 0;
  try {
    const info = await stat(filePath);
    if (!info.isFile()) {
      return NextResponse.json({ error: "File tidak ditemukan." }, { status: 404 });
    }
    fileSize = info.size;
  } catch {
    return NextResponse.json({ error: "File tidak ditemukan." }, { status: 404 });
  }

  const baseHeaders: Record<string, string> = {
    "Content-Type": getImageContentType(safeName),
    "Content-Disposition": `inline; filename="${safeName}"`,
    "X-Content-Type-Options": "nosniff",
    "Accept-Ranges": "bytes",
    "Content-Security-Policy": "default-src 'none'; img-src 'self'; media-src 'self'; sandbox",
    "Cache-Control": "public, max-age=31536000, immutable",
  };

  const rangeHeader = req.headers.get("range");
  if (isVideoFilename(safeName) || rangeHeader) {
    const range = parseHttpByteRange(rangeHeader, fileSize);
    if (range === "invalid") {
      return new NextResponse(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${fileSize}` },
      });
    }
    if (range) {
      const chunkLength = range.end - range.start + 1;
      const chunk = await readByteSlice(filePath, range.start, chunkLength);
      return new NextResponse(Buffer.from(chunk), {
        status: 206,
        headers: {
          ...baseHeaders,
          "Content-Range": `bytes ${range.start}-${range.end}/${fileSize}`,
          "Content-Length": String(chunkLength),
        },
      });
    }
  }

  const fullData = await readByteSlice(filePath, 0, fileSize);
  return new NextResponse(Buffer.from(fullData), {
    status: 200,
    headers: {
      ...baseHeaders,
      "Content-Length": String(fileSize),
    },
  });
}
