import { Router } from "express";
import { db, ordersTable, orderItemsTable, usersTable, productsTable, productImagesTable } from "@workspace/db";
import { eq, desc, gte, sql, and, ilike, or, inArray } from "drizzle-orm";
import { requireAdmin } from "../middlewares/auth";
import { UpdateOrderStatusBody, ListAdminOrdersQueryParams, ListAdminCustomersQueryParams, ListAdminProductsQueryParams } from "@workspace/api-zod";

const router = Router();

router.get("/admin/stats", requireAdmin, async (_req, res): Promise<void> => {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

  const [totalRevRow] = await db.select({ total: sql<string>`coalesce(sum(${ordersTable.total}),0)` }).from(ordersTable).where(eq(ordersTable.status, "delivered"));
  const [thisMonthRev] = await db.select({ total: sql<string>`coalesce(sum(${ordersTable.total}),0)` }).from(ordersTable).where(and(eq(ordersTable.status, "delivered"), gte(ordersTable.createdAt, startOfMonth)));
  const [lastMonthRev] = await db.select({ total: sql<string>`coalesce(sum(${ordersTable.total}),0)` }).from(ordersTable).where(and(eq(ordersTable.status, "delivered"), gte(ordersTable.createdAt, startOfLastMonth)));

  const [totalOrdersRow] = await db.select({ count: sql<string>`count(*)` }).from(ordersTable);
  const [thisMonthOrders] = await db.select({ count: sql<string>`count(*)` }).from(ordersTable).where(gte(ordersTable.createdAt, startOfMonth));
  const [lastMonthOrders] = await db.select({ count: sql<string>`count(*)` }).from(ordersTable).where(gte(ordersTable.createdAt, startOfLastMonth));

  const [totalCustRow] = await db.select({ count: sql<string>`count(*)` }).from(usersTable).where(eq(usersTable.role, "customer"));
  const [thisMonthCust] = await db.select({ count: sql<string>`count(*)` }).from(usersTable).where(and(eq(usersTable.role, "customer"), gte(usersTable.createdAt, startOfMonth)));
  const [lastMonthCust] = await db.select({ count: sql<string>`count(*)` }).from(usersTable).where(and(eq(usersTable.role, "customer"), gte(usersTable.createdAt, startOfLastMonth)));

  const [totalProdsRow] = await db.select({ count: sql<string>`count(*)` }).from(productsTable);
  const [pendingRow] = await db.select({ count: sql<string>`count(*)` }).from(ordersTable).where(eq(ordersTable.status, "pending"));

  function calcGrowth(current: number, previous: number): number {
    if (previous === 0) return current > 0 ? 100 : 0;
    return Math.round(((current - previous) / previous) * 100);
  }

  const thisRevNum = parseFloat(thisMonthRev.total);
  const lastRevNum = parseFloat(lastMonthRev.total);
  const thisOrdNum = parseInt(thisMonthOrders.count);
  const lastOrdNum = parseInt(lastMonthOrders.count);
  const thisCustNum = parseInt(thisMonthCust.count);
  const lastCustNum = parseInt(lastMonthCust.count);

  res.json({
    totalRevenue: parseFloat(totalRevRow.total),
    totalOrders: parseInt(totalOrdersRow.count),
    totalCustomers: parseInt(totalCustRow.count),
    totalProducts: parseInt(totalProdsRow.count),
    pendingOrders: parseInt(pendingRow.count),
    revenueGrowth: calcGrowth(thisRevNum, lastRevNum),
    ordersGrowth: calcGrowth(thisOrdNum, lastOrdNum),
    customersGrowth: calcGrowth(thisCustNum, lastCustNum),
  });
});

router.get("/admin/analytics", requireAdmin, async (_req, res): Promise<void> => {
  const days = 30;
  const result = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split("T")[0];
    const start = new Date(dateStr + "T00:00:00Z");
    const end = new Date(dateStr + "T23:59:59Z");
    const [row] = await db
      .select({ revenue: sql<string>`coalesce(sum(${ordersTable.total}),0)`, orders: sql<string>`count(*)` })
      .from(ordersTable)
      .where(and(gte(ordersTable.createdAt, start), sql`${ordersTable.createdAt} <= ${end}`));
    result.push({ date: dateStr, revenue: parseFloat(row.revenue), orders: parseInt(row.orders) });
  }
  res.json(result);
});

router.get("/admin/top-products", requireAdmin, async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      productId: orderItemsTable.productId,
      productName: orderItemsTable.productName,
      productNameAr: orderItemsTable.productNameAr,
      totalSold: sql<string>`sum(${orderItemsTable.quantity})`,
      revenue: sql<string>`sum(${orderItemsTable.price} * ${orderItemsTable.quantity})`,
    })
    .from(orderItemsTable)
    .groupBy(orderItemsTable.productId, orderItemsTable.productName, orderItemsTable.productNameAr)
    .orderBy(desc(sql`sum(${orderItemsTable.quantity})`))
    .limit(10);

  const productIds = rows.map(r => r.productId);
  const images = productIds.length > 0
    ? await db.select().from(productImagesTable).where(inArray(productImagesTable.productId, productIds)).orderBy(productImagesTable.sortOrder)
    : [];

  res.json(rows.map(r => {
    const img = images.find(i => i.productId === r.productId);
    return {
      id: r.productId,
      name: r.productName,
      nameAr: r.productNameAr,
      imageUrl: img?.url ?? null,
      totalSold: parseInt(r.totalSold),
      revenue: parseFloat(r.revenue),
    };
  }));
});

router.get("/admin/customers", requireAdmin, async (req, res): Promise<void> => {
  const parsed = ListAdminCustomersQueryParams.safeParse(req.query);
  const page = parsed.success ? (parsed.data.page ?? 1) : 1;
  const limit = parsed.success ? (parsed.data.limit ?? 20) : 20;
  const search = parsed.success ? parsed.data.search : null;
  const offset = (page - 1) * limit;

  const where = search
    ? and(eq(usersTable.role, "customer"), or(ilike(usersTable.name, `%${search}%`), ilike(usersTable.email, `%${search}%`)))
    : eq(usersTable.role, "customer");

  const [countRow] = await db.select({ count: sql<string>`count(*)` }).from(usersTable).where(where);
  const customers = await db.select().from(usersTable).where(where).orderBy(desc(usersTable.createdAt)).limit(limit).offset(offset);
  const custIds = customers.map(c => c.id);

  const orderStats = custIds.length > 0
    ? await db
        .select({ userId: ordersTable.userId, orderCount: sql<string>`count(*)`, totalSpent: sql<string>`coalesce(sum(${ordersTable.total}),0)` })
        .from(ordersTable)
        .where(inArray(ordersTable.userId, custIds))
        .groupBy(ordersTable.userId)
    : [];

  res.json({
    items: customers.map(c => {
      const stats = orderStats.find(s => s.userId === c.id);
      return {
        id: c.id,
        name: c.name,
        email: c.email,
        phone: c.phone ?? null,
        orderCount: stats ? parseInt(stats.orderCount) : 0,
        totalSpent: stats ? parseFloat(stats.totalSpent) : 0,
        createdAt: c.createdAt.toISOString(),
      };
    }),
    total: parseInt(countRow.count),
    page,
    limit,
  });
});

router.get("/admin/orders", requireAdmin, async (req, res): Promise<void> => {
  const parsed = ListAdminOrdersQueryParams.safeParse(req.query);
  const page = parsed.success ? (parsed.data.page ?? 1) : 1;
  const limit = parsed.success ? (parsed.data.limit ?? 20) : 20;
  const status = parsed.success ? parsed.data.status : null;
  const search = parsed.success ? parsed.data.search : null;
  const offset = (page - 1) * limit;

  const conditions = [];
  if (status) conditions.push(eq(ordersTable.status, status));
  if (search) conditions.push(ilike(ordersTable.orderNumber, `%${search}%`));
  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [countRow] = await db.select({ count: sql<string>`count(*)` }).from(ordersTable).where(where);
  const orders = await db.select().from(ordersTable).where(where).orderBy(desc(ordersTable.createdAt)).limit(limit).offset(offset);
  const orderIds = orders.map(o => o.id);
  const items = orderIds.length > 0 ? await db.select().from(orderItemsTable).where(inArray(orderItemsTable.orderId, orderIds)) : [];

  res.json({
    items: orders.map(o => ({
      id: o.id,
      orderNumber: o.orderNumber,
      status: o.status,
      items: items.filter(i => i.orderId === o.id).map(i => ({
        id: i.id, productId: i.productId, productName: i.productName, productNameAr: i.productNameAr,
        variantInfo: i.variantInfo ?? null, quantity: i.quantity, price: parseFloat(i.price), imageUrl: i.imageUrl ?? null,
      })),
      shippingAddress: o.shippingAddress,
      subtotal: parseFloat(o.subtotal),
      shippingCost: parseFloat(o.shippingCost ?? "0"),
      discount: parseFloat(o.discount ?? "0"),
      total: parseFloat(o.total),
      paymentMethod: o.paymentMethod,
      couponCode: o.couponCode ?? null,
      notes: o.notes ?? null,
      trackingNumber: o.trackingNumber ?? null,
      createdAt: o.createdAt.toISOString(),
      updatedAt: o.updatedAt.toISOString(),
    })),
    total: parseInt(countRow.count),
    page,
    limit,
  });
});

router.patch("/admin/orders/:id/status", requireAdmin, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  const parsed = UpdateOrderStatusBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const update: Record<string, unknown> = { status: parsed.data.status };
  if (parsed.data.trackingNumber !== undefined) update.trackingNumber = parsed.data.trackingNumber;
  const [order] = await db.update(ordersTable).set(update).where(eq(ordersTable.id, id)).returning();
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }
  const items = await db.select().from(orderItemsTable).where(eq(orderItemsTable.orderId, id));
  res.json({
    id: order.id, orderNumber: order.orderNumber, status: order.status,
    items: items.map(i => ({
      id: i.id, productId: i.productId, productName: i.productName, productNameAr: i.productNameAr,
      variantInfo: i.variantInfo ?? null, quantity: i.quantity, price: parseFloat(i.price), imageUrl: i.imageUrl ?? null,
    })),
    shippingAddress: order.shippingAddress,
    subtotal: parseFloat(order.subtotal), shippingCost: parseFloat(order.shippingCost ?? "0"),
    discount: parseFloat(order.discount ?? "0"), total: parseFloat(order.total),
    paymentMethod: order.paymentMethod, couponCode: order.couponCode ?? null,
    notes: order.notes ?? null, trackingNumber: order.trackingNumber ?? null,
    createdAt: order.createdAt.toISOString(), updatedAt: order.updatedAt.toISOString(),
  });
});

router.get("/admin/products", requireAdmin, async (req, res): Promise<void> => {
  const parsed = ListAdminProductsQueryParams.safeParse(req.query);
  const page = parsed.success ? (parsed.data.page ?? 1) : 1;
  const limit = parsed.success ? (parsed.data.limit ?? 20) : 20;
  const search = parsed.success ? parsed.data.search : null;
  const categoryId = parsed.success ? parsed.data.categoryId : null;
  const offset = (page - 1) * limit;

  const conditions = [];
  if (search) conditions.push(or(ilike(productsTable.name, `%${search}%`), ilike(productsTable.nameAr, `%${search}%`)));
  if (categoryId) conditions.push(eq(productsTable.categoryId, categoryId));
  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [countRow] = await db.select({ count: sql<string>`count(*)` }).from(productsTable).where(where);
  const products = await db.select().from(productsTable).where(where).orderBy(desc(productsTable.createdAt)).limit(limit).offset(offset);
  const productIds = products.map(p => p.id);
  const images = productIds.length > 0 ? await db.select().from(productImagesTable).where(inArray(productImagesTable.productId, productIds)).orderBy(productImagesTable.sortOrder) : [];

  res.json({
    items: products.map(p => ({
      id: p.id, name: p.name, nameAr: p.nameAr, slug: p.slug,
      price: parseFloat(p.price),
      comparePrice: p.comparePrice ? parseFloat(p.comparePrice) : null,
      images: images.filter(i => i.productId === p.id).map(i => ({ id: i.id, url: i.url, altText: i.altText ?? null, sortOrder: i.sortOrder })),
      categoryId: p.categoryId ?? null, averageRating: 0, reviewCount: 0,
      isNew: p.isNew, isBestSeller: p.isBestSeller, isFeatured: p.isFeatured, inStock: true,
    })),
    total: parseInt(countRow.count),
    page,
    limit,
  });
});

export default router;
