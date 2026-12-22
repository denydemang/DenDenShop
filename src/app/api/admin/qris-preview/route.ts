import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { generateDynamicQris, inspectQris, renderQrisDataUrl } from "@/lib/qris";
import { qrisPreviewSchema } from "@/lib/validators";

export async function POST(req: NextRequest) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Format JSON tidak valid." }, { status: 400 });
  }

  const parsed = qrisPreviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data preview QRIS tidak valid." },
      { status: 400 }
    );
  }

  try {
    const info = inspectQris(parsed.data.qrisStaticString);
    if (!info.valid) {
      return NextResponse.json(
        {
          error: `CRC QRIS tidak valid (terbaca ${info.crcProvided}, seharusnya ${info.crcCalculated}).`,
        },
        { status: 400 }
      );
    }

    const dynamicPayload = generateDynamicQris(
      parsed.data.qrisStaticString,
      parsed.data.amount
    );
    const dataUrl = await renderQrisDataUrl(dynamicPayload);

    return NextResponse.json({
      info,
      amount: parsed.data.amount,
      dynamicPayload,
      dataUrl,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memproses string QRIS." },
      { status: 400 }
    );
  }
}
