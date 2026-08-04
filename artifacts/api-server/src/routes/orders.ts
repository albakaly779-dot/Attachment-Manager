import { Router } from "express";
import { db, ordersTable, orderItemsTable, cartSessionsTable, cartItemsTable, productsTable, productImagesTable } from "@workspace/db";
import { eq, and, desc, sql, inArray } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import { CreateOrderBody, ListOrdersQueryParams } from "@workspace/api-zod";

const router = Router();

function generateOrderNumber(): string {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `RD-${ts}-${rand}`;
}

function formatOrder(order: any, items: any[]) {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    items: items.map(i => ({
      id: i.id,
      productId: i.productId,
      productName: i.productName,
      productNameAr: i.productNameAr,
      variantInfo: i.variantInfo ?? null,
      quantity: i.quantity,
      price: parseFloat(i.price),
      imageUrl: i.imageUrl ?? null,
    })),
    shippingAddress: order.shippingAddress,
    subtotal: parseFloat(order.subtotal),
    shippingCost: parseFloat(order.shippingCost ?? "0"),
    discount: parseFloat(order.discount ?? "0"),
    total: parseFloat(order.total),
    paymentMethod: order.paymentMethod,
    couponCode: order.couponCode ?? null,
    notes: order.notes ?? null,
    trackingNumber: order.trackingNumber ?? null,
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  };
}

router.get("/orders", requireAuth, async (req, res): Promise<void> => {
  const parsed = ListOrdersQueryParams.safeParse(req.query);
  const page = parsed.success ? (parsed.data.page ?? 1) : 1;
  const limit = parsed.success ? (parsed.data.limit ?? 10) : 10;
  const offset = (page - 1) * limit;

  const [countRow] = await db.select({ count: sql<string>`count(*)` }).from(ordersTable).where(eq(ordersTable.userId, req.user!.id));
  const total = parseInt(countRow.count);
  const orders = await db.select().from(ordersTable).where(eq(ordersTable.userId, req.user!.id)).orderBy(desc(ordersTable.createdAt)).limit(limit).offset(offset);

  const orderIds = orders.map(o => o.id);
  const items = orderIds.length > 0
    ? await db.select().from(orderItemsTable).where(inArray(orderItemsTable.orderId, orderIds))
    : [];

  res.json({
    items: orders.map(o => formatOrder(o, items.filter(i => i.orderId === o.id))),
    total,
    page,
    limit,
  });
});

router.post("/orders", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { shippingAddress, paymentMethod, couponCode, notes } = parsed.data;

  // Get user's cart
  const [cart] = await db.select().from(cartSessionsTable).where(eq(cartSessionsTable.userId, req.user!.id));
  if (!cart) {
    res.status(400).json({ error: "Cart is empty" });
    return;
  }
  const cartItems = await db.select().from(cartItemsTable).where(eq(cartItemsTable.cartId, cart.id));
  if (cartItems.length === 0) {
    res.status(400).json({ error: "Cart is empty" });
    return;
  }

  const productIds = cartItems.map(i => i.productId);
  const products = await db.select().from(productsTable).where(inArray(productsTable.id, productIds));
  const images = await db.select().from(productImagesTable).where(inArray(productImagesTable.productId, productIds)).orderBy(productImagesTable.sortOrder);

  const subtotal = cartItems.reduce((sum, item) => sum + parseFloat(item.price) * item.quantity, 0);
  const discount = parseFloat(cart.discount ?? "0");
  const shippingCost = 0;
  const total = Math.max(0, subtotal - discount + shippingCost);

  const [order] = await db.insert(ordersTable).values({
    orderNumber: generateOrderNumber(),
    userId: req.user!.id,
    status: "pending",
    shippingAddress: shippingAddress as any,
    subtotal: String(subtotal),
    shippingCost: String(shippingCost),
    discount: String(discount),
    total: String(total),
    paymentMethod,
    couponCode: couponCode ?? null,
    notes: notes ?? null,
  }).returning();

  const orderItemsData = cartItems.map(item => {
    const product = products.find(p => p.id === item.productId)!;
    const image = images.find(i => i.productId === item.productId);
    return {
      orderId: order.id,
      productId: item.productId,
      productName: product.name,
      productNameAr: product.nameAr,
      variantInfo: null,
      quantity: item.quantity,
      price: item.price,
      imageUrl: image?.url ?? null,
    };
  });

  const insertedItems = await db.insert(orderItemsTable).values(orderItemsData).returning();

  // Clear cart
  await db.delete(cartItemsTable).where(eq(cartItemsTable.cartId, cart.id));
  await db.update(cartSessionsTable).set({ couponCode: null, discount: "0" }).where(eq(cartSessionsTable.id, cart.id));

  res.status(201).json(formatOrder(order, insertedItems));
});

router.get("/orders/:id", requireAuth, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  const [order] = await db.select().from(ordersTable).where(and(eq(ordersTable.id, id), eq(ordersTable.userId, req.user!.id)));
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }
  const items = await db.select().from(orderItemsTable).where(eq(orderItemsTable.orderId, id));
  res.json(formatOrder(order, items));
});

router.post("/orders/:id/cancel", requireAuth, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  const [order] = await db.select().from(ordersTable).where(and(eq(ordersTable.id, id), eq(ordersTable.userId, req.user!.id)));
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }
  if (!["pending", "confirmed"].includes(order.status)) {
    res.status(400).json({ error: "Order cannot be cancelled at this stage" });
    return;
  }
  const [updated] = await db.update(ordersTable).set({ status: "cancelled" }).where(eq(ordersTable.id, id)).returning();
  const items = await db.select().from(orderItemsTable).where(eq(orderItemsTable.orderId, id));
  res.json(formatOrder(updated, items));
});

export default router;
