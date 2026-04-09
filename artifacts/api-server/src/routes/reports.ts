import { Router, type IRouter } from "express";
import { gte, lte, and, sql } from "drizzle-orm";
import { db, ordersTable, orderItemsTable, menuItemsTable } from "@workspace/db";
import { GetDailyReportQueryParams, GetItemReportQueryParams } from "@workspace/api-zod";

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

router.get("/reports/daily", async (req, res): Promise<void> => {
  const query = GetDailyReportQueryParams.safeParse(req.query);
  const dateStr = (query.success && query.data.date) ? query.data.date : new Date().toISOString().split("T")[0];

  const start = new Date(dateStr + "T00:00:00.000Z");
  const end = new Date(dateStr + "T23:59:59.999Z");

  const orders = await db.select().from(ordersTable).where(
    and(gte(ordersTable.createdAt, start), lte(ordersTable.createdAt, end))
  );

  const orderIds = orders.map(o => o.id);
  const allItems = orderIds.length > 0
    ? await db.select().from(orderItemsTable)
    : [];

  const filteredItems = allItems.filter(i => orderIds.includes(i.orderId));
  const itemsByOrderId: Record<number, typeof orderItemsTable.$inferSelect[]> = {};
  for (const item of filteredItems) {
    if (!itemsByOrderId[item.orderId]) itemsByOrderId[item.orderId] = [];
    itemsByOrderId[item.orderId].push(item);
  }

  const totalSales = orders.reduce((sum, o) => sum + parseFloat(String(o.total)), 0);
  const cashSales = orders.filter(o => o.paymentMode === "cash").reduce((sum, o) => sum + parseFloat(String(o.total)), 0);
  const upiSales = orders.filter(o => o.paymentMode === "upi").reduce((sum, o) => sum + parseFloat(String(o.total)), 0);
  const cardSales = orders.filter(o => o.paymentMode === "card").reduce((sum, o) => sum + parseFloat(String(o.total)), 0);

  res.json({
    date: dateStr,
    totalSales: parseFloat(totalSales.toFixed(2)),
    totalOrders: orders.length,
    cashSales: parseFloat(cashSales.toFixed(2)),
    upiSales: parseFloat(upiSales.toFixed(2)),
    cardSales: parseFloat(cardSales.toFixed(2)),
    orders: orders.map(o => formatOrder(o, itemsByOrderId[o.id] || [])),
  });
});

router.get("/reports/items", async (req, res): Promise<void> => {
  const query = GetItemReportQueryParams.safeParse(req.query);
  const startDate = (query.success && query.data.startDate) ? query.data.startDate : null;
  const endDate = (query.success && query.data.endDate) ? query.data.endDate : null;

  let orderQuery = db.select({ id: ordersTable.id }).from(ordersTable);
  if (startDate && endDate) {
    orderQuery = orderQuery.where(
      and(
        gte(ordersTable.createdAt, new Date(startDate + "T00:00:00.000Z")),
        lte(ordersTable.createdAt, new Date(endDate + "T23:59:59.999Z"))
      )
    ) as typeof orderQuery;
  }
  const orders = await orderQuery;
  const orderIds = orders.map(o => o.id);

  if (orderIds.length === 0) {
    res.json([]);
    return;
  }

  const itemAgg = await db.select({
    menuItemId: orderItemsTable.menuItemId,
    menuItemName: orderItemsTable.menuItemName,
    totalQty: sql<number>`sum(${orderItemsTable.quantity})`.as("total_qty"),
    totalRevenue: sql<number>`sum(${orderItemsTable.subtotal})`.as("total_revenue"),
  }).from(orderItemsTable)
    .groupBy(orderItemsTable.menuItemId, orderItemsTable.menuItemName);

  const menuItems = await db.select().from(menuItemsTable);
  const menuMap: Record<number, string> = {};
  for (const m of menuItems) {
    menuMap[m.id] = m.category;
  }

  res.json(itemAgg.map(i => ({
    menuItemId: i.menuItemId,
    name: i.menuItemName,
    category: menuMap[i.menuItemId] || "Unknown",
    quantitySold: Number(i.totalQty),
    revenue: parseFloat(String(i.totalRevenue)),
  })).sort((a, b) => b.quantitySold - a.quantitySold));
});

export default router;
