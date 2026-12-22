import { OrdersManager } from "@/components/admin/OrdersManager";
import { prisma } from "@/lib/db";
import { expireStaleOrders } from "@/lib/orders";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  await expireStaleOrders();

  const orders = await prisma.order.findMany({
    include: { items: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  const serialized = orders.map((order) => ({
    id: order.id,
    invoiceCode: order.invoiceCode,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    customerEmail: order.customerEmail,
    customerNote: order.customerNote,
    totalAmount: order.totalAmount,
    status: order.status,
    createdAt: order.createdAt.toISOString(),
    confirmedAt: order.confirmedAt ? order.confirmedAt.toISOString() : null,
    paidAt: order.paidAt ? order.paidAt.toISOString() : null,
    items: order.items.map((item) => ({
      id: item.id,
      productTitle: item.productTitle,
      unitPrice: item.unitPrice,
      qty: item.qty,
      lineTotal: item.lineTotal,
    })),
  }));

  return <OrdersManager initialOrders={serialized} />;
}
