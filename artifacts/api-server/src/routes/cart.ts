import { Router } from "express";
import { db, cartSessionsTable, cartItemsTable, productsTable, productImagesTable, productVariantsTable } from "@workspace/db";
import { eq, and, inArray } from "drizzle-orm";
import { optionalAuth } from "../middlewares/auth";
import { AddCartItemBody, UpdateCartItemBody } from "@workspace/api-zod";

const router = Router();

function getSessionId(req: any): string {
  const sessionHeader = req.headers["x-session-id"];
  if (sessionHeader) return Array.isArray(sessionHeader) ? sessionHeader[0] : sessionHeader;
  return `guest-${req.ip ?? "unknown"}-${Date.now()}`;
}

async function getOrCreateCart(userId: number | null, sessionId: string) {
  const conditions = userId
    ? eq(cartSessionsTable.userId, userId)
    : eq(cartSessionsTable.sessionId, sessionId);
  const [cart] = await db.select().from(cartSessionsTable).where(conditions);
  if (cart) return cart;
  const [newCart] = await db.insert(cartSessionsTable).values({ userId, sessionId, discount: "0" }).returning();
  return newCart;
}

async function buildCartResponse(cart: typeof cartSessionsTable.$inferSelect) {
  const items = await db.select().from(cartItemsTable).where(eq(cartItemsTable.cartId, cart.id));
  if (items.length === 0) {
    return { items: [], subtotal: 0, itemCount: 0, discount: 0, couponCode: null, total: 0 };
  }
  const productIds = [...new Set(items.map(i => i.productId))];
  const [products, images] = await Promise.all([
    db.select().from(productsTable).where(inArray(productsTable.id, productIds)),
    db.select().from(productImagesTable).where(inArray(productImagesTable.productId, productIds)).orderBy(productImagesTable.sortOrder),
  ]);
  const variantIds = items.filter(i => i.variantId).map(i => i.variantId!);
  const variants = variantIds.length > 0
    ? await db.select().from(productVariantsTable).where(inArray(productVariantsTable.id, variantIds))
    : [];

  const cartItems = items.map(item => {
    const product = products.find(p => p.id === item.productId)!;
    const productImages = images.filter(i => i.productId === item.productId);
    const variant = item.variantId ? variants.find(v => v.id === item.variantId) : null;
    return {
      id: item.id,
      productId: item.productId,
      variantId: item.variantId ?? null,
      quantity: item.quantity,
      price: parseFloat(item.price),
      product: {
        id: product.id,
        name: product.name,
        nameAr: product.nameAr,
        slug: product.slug,
        price: parseFloat(product.price),
        comparePrice: product.comparePrice ? parseFloat(product.comparePrice) : null,
        images: productImages.map(i => ({ id: i.id, url: i.url, altText: i.altText ?? null, sortOrder: i.sortOrder })),
        categoryId: product.categoryId ?? null,
        averageRating: 0,
        reviewCount: 0,
        isNew: product.isNew,
        isBestSeller: product.isBestSeller,
        isFeatured: product.isFeatured,
        inStock: true,
      },
      variant: variant ? {
        id: variant.id,
        color: variant.color ?? null,
        colorAr: variant.colorAr ?? null,
        colorHex: variant.colorHex ?? null,
        size: variant.size ?? null,
      } : null,
    };
  });

  const subtotal = cartItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const discount = parseFloat(cart.discount ?? "0");
  const total = Math.max(0, subtotal - discount);

  return {
    items: cartItems,
    subtotal,
    itemCount: cartItems.reduce((sum, i) => sum + i.quantity, 0),
    discount,
    couponCode: cart.couponCode ?? null,
    total,
  };
}

router.get("/cart", optionalAuth, async (req, res): Promise<void> => {
  const userId = req.user?.id ?? null;
  const sessionId = getSessionId(req);
  const cart = await getOrCreateCart(userId, sessionId);
  res.json(await buildCartResponse(cart));
});

router.post("/cart/items", optionalAuth, async (req, res): Promise<void> => {
  const parsed = AddCartItemBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { productId, variantId, quantity } = parsed.data;
  const userId = req.user?.id ?? null;
  const sessionId = getSessionId(req);
  const cart = await getOrCreateCart(userId, sessionId);

  // Get current product price
  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, productId));
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  // Check if item already in cart
  const conditions = variantId !== null && variantId !== undefined
    ? and(eq(cartItemsTable.cartId, cart.id), eq(cartItemsTable.productId, productId), eq(cartItemsTable.variantId, variantId))
    : and(eq(cartItemsTable.cartId, cart.id), eq(cartItemsTable.productId, productId));
  const [existing] = await db.select().from(cartItemsTable).where(conditions);
  if (existing) {
    await db.update(cartItemsTable).set({ quantity: existing.quantity + quantity }).where(eq(cartItemsTable.id, existing.id));
  } else {
    await db.insert(cartItemsTable).values({
      cartId: cart.id,
      productId,
      variantId: variantId ?? null,
      quantity,
      price: product.price,
    });
  }
  res.json(await buildCartResponse(cart));
});

router.patch("/cart/items/:itemId", optionalAuth, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.itemId) ? req.params.itemId[0] : req.params.itemId;
  const itemId = parseInt(rawId, 10);
  const parsed = CartItemUpdate.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const userId = req.user?.id ?? null;
  const sessionId = getSessionId(req);
  const cart = await getOrCreateCart(userId, sessionId);
  await db.update(cartItemsTable).set({ quantity: parsed.data.quantity }).where(and(eq(cartItemsTable.id, itemId), eq(cartItemsTable.cartId, cart.id)));
  res.json(await buildCartResponse(cart));
});

router.delete("/cart/items/:itemId", optionalAuth, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.itemId) ? req.params.itemId[0] : req.params.itemId;
  const itemId = parseInt(rawId, 10);
  const userId = req.user?.id ?? null;
  const sessionId = getSessionId(req);
  const cart = await getOrCreateCart(userId, sessionId);
  await db.delete(cartItemsTable).where(and(eq(cartItemsTable.id, itemId), eq(cartItemsTable.cartId, cart.id)));
  res.json(await buildCartResponse(cart));
});

router.delete("/cart", optionalAuth, async (req, res): Promise<void> => {
  const userId = req.user?.id ?? null;
  const sessionId = getSessionId(req);
  const cart = await getOrCreateCart(userId, sessionId);
  await db.delete(cartItemsTable).where(eq(cartItemsTable.cartId, cart.id));
  res.sendStatus(204);
});

export default router;
