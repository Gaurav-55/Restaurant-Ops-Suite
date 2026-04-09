import { Router, type IRouter } from "express";
import { eq, gte, lte, and } from "drizzle-orm";
import { db, ordersTable, orderItemsTable, menuItemsTable } from "@workspace/db";
import {
  ListOrdersQueryParams,
  CreateOrderBody,
  GetOrderParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function formatOrder(order: typeof ordersTable.$inferSelect, items: (typeof orderItemsTable.$inferSelect)[]) {
  return {
    ...order,
    subtotal: parseFloat(String(order.subtotal)),
    tax: parseFloat(String(order.tax)),
    total: parseFloat(String(order.total)),
    createdAt: order.createdAt.toISOString(),
    items: items.map(i => ({
      ...i,
      unitPrice: parseFloat(String(i.unitPrice)),
      subtotal: parseFloat(String(i.subtotal)),
    })),
  };
}

router.get("/orders", async (req, res): Promise<void> => {
  const query = ListOrdersQueryParams.safeParse(req.query);
  let orders;
  if (query.success && query.data.date) {
    const dateStr = query.data.date;
    const start = new Date(dateStr + "T00:00:00.000Z");
    const end = new Date(dateStr + "T23:59:59.999Z");
    orders = await db.select().from(ordersTable).where(and(gte(ordersTable.createdAt, start), lte(ordersTable.createdAt, end)));
  } else {
    orders = await db.select().from(ordersTable).orderBy(ordersTable.createdAt);
  }
  const orderIds = orders.map(o => o.id);
  if (orderIds.length === 0) {
    res.json([]);
    return;
  }
  const allItems = await db.select().from(orderItemsTable).where(
    orderIds.length === 1
      ? eq(orderItemsTable.orderId, orderIds[0])
      : orderIds.reduce((acc: ReturnType<typeof eq>[], id) => [...acc, eq(orderItemsTable.orderId, id)], []).reduce((a, b) => a)
  );
  const itemsByOrderId: Record<number, typeof orderItemsTable.$inferSelect[]> = {};
  for (const item of allItems) {
    if (!itemsByOrderId[item.orderId]) itemsByOrderId[item.orderId] = [];
    itemsByOrderId[item.orderId].push(item);
  }
  res.json(orders.map(o => formatOrder(o, itemsByOrderId[o.id] || [])));
});

router.post("/orders", async (req, res): Promise<void> => {
  const parsed = CreateOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { items, paymentMode, notes } = parsed.data;

  let subtotal = 0;
  const enrichedItems: { menuItemId: number; menuItemName: string; quantity: number; unitPrice: number; subtotal: number }[] = [];

  for (const item of items) {
    const [menuItem] = await db.select().from(menuItemsTable).where(eq(menuItemsTable.id, item.menuItemId));
    if (!menuItem) {
      res.status(400).json({ error: `Menu item ${item.menuItemId} not found` });
      return;
    }
    const price = parseFloat(String(menuItem.price));
    const itemSubtotal = price * item.quantity;
    subtotal += itemSubtotal;
    enrichedItems.push({
      menuItemId: menuItem.id,
      menuItemName: menuItem.name,
      quantity: item.quantity,
      unitPrice: price,
      subtotal: itemSubtotal,
    });
    if (menuItem.stockQuantity !== null && menuItem.stockQuantity !== undefined) {
      await db.update(menuItemsTable).set({
        stockQuantity: Math.max(0, menuItem.stockQuantity - item.quantity),
      }).where(eq(menuItemsTable.id, menuItem.id));
    }
  }

  const tax = parseFloat((subtotal * 0.05).toFixed(2));
  const total = parseFloat((subtotal + tax).toFixed(2));
  const orderNumber = `ORD-${Date.now()}`;

  const [order] = await db.insert(ordersTable).values({
    orderNumber,
    subtotal: String(subtotal),
    tax: String(tax),
    total: String(total),
    paymentMode,
    notes: notes ?? null,
    status: "completed",
  }).returning();

  const insertedItems = await db.insert(orderItemsTable).values(
    enrichedItems.map(i => ({
      orderId: order.id,
      menuItemId: i.menuItemId,
      menuItemName: i.menuItemName,
      quantity: i.quantity,
      unitPrice: String(i.unitPrice),
      subtotal: String(i.subtotal),
    }))
  ).returning();

  res.status(201).json(formatOrder(order, insertedItems));
});

router.get("/orders/:id", async (req, res): Promise<void> => {
  const params = GetOrderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [order] = await db.select().from(ordersTable).where(eq(ordersTable.id, params.data.id));
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }
  const items = await db.select().from(orderItemsTable).where(eq(orderItemsTable.orderId, order.id));
  res.json(formatOrder(order, items));
});

export default router;
