import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { updateOrderStatusWithStock } from "@/lib/orders";
import { updateOrderStatusSchema } from "@/lib/validators";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Format JSON tidak valid." }, { status: 400 });
  }

  const parsed = updateOrderStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Status tidak valid." },
      { status: 400 }
    );
  }

  try {
    const order = await updateOrderStatusWithStock(id, parsed.data.status);
    return NextResponse.json({ order });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal memperbarui status.";
    if (message === "ORDER_NOT_FOUND") {
      return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
    }
    if (message.startsWith("INSUFFICIENT_STOCK:")) {
      const title = message.slice("INSUFFICIENT_STOCK:".length);
      return NextResponse.json(
        { error: `Stok "${title}" tidak cukup untuk mengaktifkan kembali pesanan ini.` },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
