import { Prisma } from "@prisma/client";
import { prisma } from "./db";
import type { OrderStatus } from "./constants";

type TxClient = Prisma.TransactionClient;

export async function restoreOrderStockTx(tx: TxClient, orderId: string): Promise<boolean> {
  // Conditional update guarantees idempotency even under concurrent requests
  const updated = await tx.order.updateMany({
    where: {
      id: orderId,
      stockRestored: false,
    },
    data: {
      stockRestored: true,
    },
  });

  if (updated.count === 0) return false;

  const items = await tx.orderItem.findMany({
    where: { orderId, stockTracked: true, productId: { not: null } },
  });

  for (const item of items) {
    if (!item.productId) continue;
    // Only restore if the product still tracks stock (stock !== null)
    await tx.product.updateMany({
      where: { id: item.productId, stock: { not: null } },
      data: { stock: { increment: item.qty } },
    });
  }

  return true;
}

export async function expireSingleOrderIfNeeded(orderId: string): Promise<boolean> {
  const now = new Date();
  return prisma.$transaction(async (tx) => {
    const expired = await tx.order.updateMany({
      where: {
        id: orderId,
        status: "PENDING",
        expiresAt: { lt: now },
      },
      data: {
        status: "EXPIRED",
      },
    });
    if (expired.count === 0) return false;
    await restoreOrderStockTx(tx, orderId);
    return true;
  });
}

export async function expireStaleOrders(): Promise<number> {
  const now = new Date();
  const candidates = await prisma.order.findMany({
    where: {
      status: "PENDING",
      expiresAt: { lt: now },
    },
    select: { id: true },
    take: 50,
  });

  let count = 0;
  for (const candidate of candidates) {
    const didExpire = await expireSingleOrderIfNeeded(candidate.id);
    if (didExpire) count += 1;
  }
  return count;
}

export async function updateOrderStatusWithStock(
  orderId: string,
  nextStatus: OrderStatus
) {
  return prisma.$transaction(async (tx) => {
    const current = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });
    if (!current) {
      throw new Error("ORDER_NOT_FOUND");
    }

    const releasingStatuses: OrderStatus[] = ["CANCELLED", "EXPIRED"];
    const activeStatuses: OrderStatus[] = ["PENDING", "WAITING_CONFIRMATION", "PAID"];

    const wasReleasing = releasingStatuses.includes(current.status as OrderStatus);
    const willRelease = releasingStatuses.includes(nextStatus);
    const willReactivate = wasReleasing && activeStatuses.includes(nextStatus);

    if (willRelease && !current.stockRestored) {
      await restoreOrderStockTx(tx, current.id);
    }

    if (willReactivate && current.stockRestored) {
      for (const item of current.items) {
        if (!item.stockTracked || !item.productId) continue;
        const product = await tx.product.findUnique({
          where: { id: item.productId },
          select: { id: true, stock: true, title: true },
        });
        if (product && product.stock !== null) {
          const dec = await tx.product.updateMany({
            where: { id: item.productId, stock: { gte: item.qty } },
            data: { stock: { decrement: item.qty } },
          });
          if (dec.count === 0) {
            throw new Error(`INSUFFICIENT_STOCK:${product.title}`);
          }
        }
      }
      await tx.order.update({
        where: { id: current.id },
        data: { stockRestored: false },
      });
    }

    const data: Prisma.OrderUpdateInput = {
      status: nextStatus,
    };

    if (nextStatus === "PAID" && !current.paidAt) {
      data.paidAt = new Date();
    }
    if (nextStatus === "WAITING_CONFIRMATION" && !current.confirmedAt) {
      data.confirmedAt = new Date();
    }

    return tx.order.update({
      where: { id: current.id },
      data,
      include: { items: true },
    });
  });
}
