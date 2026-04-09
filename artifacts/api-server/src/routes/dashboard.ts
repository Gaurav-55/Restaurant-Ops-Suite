import { Router, type IRouter } from "express";
import { gte, lte, and, sql } from "drizzle-orm";
import { db, ordersTable, orderItemsTable, inventoryTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const today = new Date();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const todayEnd = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59, 999);

  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - 6);
  weekStart.setHours(0, 0, 0, 0);

  const todayOrders = await db.select().from(ordersTable).where(
    and(gte(ordersTable.createdAt, todayStart), lte(ordersTable.createdAt, todayEnd))
  );

  const weekOrders = await db.select().from(ordersTable).where(
    and(gte(ordersTable.createdAt, weekStart), lte(ordersTable.createdAt, todayEnd))
  );

  const todaySales = todayOrders.reduce((sum, o) => sum + parseFloat(String(o.total)), 0);
  const weekSales = weekOrders.reduce((sum, o) => sum + parseFloat(String(o.total)), 0);

  const todayOrderIds = todayOrders.map(o => o.id);
  let topItems: { name: string; quantity: number; revenue: number }[] = [];

  if (todayOrderIds.length > 0) {
    const itemAgg = await db.select({
      menuItemName: orderItemsTable.menuItemName,
      totalQty: sql<number>`sum(${orderItemsTable.quantity})`.as("total_qty"),
      totalRevenue: sql<number>`sum(${orderItemsTable.subtotal})`.as("total_revenue"),
    }).from(orderItemsTable)
      .groupBy(orderItemsTable.menuItemName);

    topItems = itemAgg
      .map(i => ({
        name: i.menuItemName,
        quantity: Number(i.totalQty),
        revenue: parseFloat(String(i.totalRevenue)),
      }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);
  }

  const inventory = await db.select().from(inventoryTable);
  const lowStockAlerts = inventory.filter(
    i => parseFloat(String(i.currentStock)) <= parseFloat(String(i.minimumStock))
  ).length;

  res.json({
    todaySales: parseFloat(todaySales.toFixed(2)),
    todayOrders: todayOrders.length,
    topItems,
    lowStockAlerts,
    weekSales: parseFloat(weekSales.toFixed(2)),
    weekOrders: weekOrders.length,
  });
});

export default router;
