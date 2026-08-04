import { Router } from "express";
import { db, wishlistItemsTable, productsTable, productImagesTable } from "@workspace/db";
import { eq, and, inArray } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

router.get("/wishlist", requireAuth, async (req, res): Promise<void> => {
  const items = await db.select().from(wishlistItemsTable).where(eq(wishlistItemsTable.userId, req.user!.id));
  if (items.length === 0) {
    res.json([]);
    return;
  }
  const productIds = items.map(i => i.productId);
  const [products, images] = await Promise.all([
    db.select().from(productsTable).where(inArray(productsTable.id, productIds)),
    db.select().from(productImagesTable).where(inArray(productImagesTable.productId, productIds)).orderBy(productImagesTable.sortOrder),
  ]);

  res.json(items.map(item => {
    const product = products.find(p => p.id === item.productId)!;
    const productImages = images.filter(i => i.productId === item.productId);
    return {
      id: item.id,
      productId: item.productId,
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
      addedAt: item.createdAt.toISOString(),
    };
  }));
});

router.post("/wishlist/:productId", requireAuth, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.productId) ? req.params.productId[0] : req.params.productId;
  const productId = parseInt(rawId, 10);

  const [existing] = await db.select().from(wishlistItemsTable).where(
    and(eq(wishlistItemsTable.userId, req.user!.id), eq(wishlistItemsTable.productId, productId))
  );
  if (existing) {
    const [product] = await db.select().from(productsTable).where(eq(productsTable.id, productId));
    const images = await db.select().from(productImagesTable).where(eq(productImagesTable.productId, productId)).orderBy(productImagesTable.sortOrder);
    res.json({
      id: existing.id,
      productId,
      product: {
        id: product.id, name: product.name, nameAr: product.nameAr, slug: product.slug,
        price: parseFloat(product.price), comparePrice: product.comparePrice ? parseFloat(product.comparePrice) : null,
        images: images.map(i => ({ id: i.id, url: i.url, altText: i.altText ?? null, sortOrder: i.sortOrder })),
        categoryId: product.categoryId ?? null, averageRating: 0, reviewCount: 0,
        isNew: product.isNew, isBestSeller: product.isBestSeller, isFeatured: product.isFeatured, inStock: true,
      },
      addedAt: existing.createdAt.toISOString(),
    });
    return;
  }

  const [item] = await db.insert(wishlistItemsTable).values({ userId: req.user!.id, productId }).returning();
  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, productId));
  const images = await db.select().from(productImagesTable).where(eq(productImagesTable.productId, productId)).orderBy(productImagesTable.sortOrder);
  res.json({
    id: item.id,
    productId,
    product: {
      id: product.id, name: product.name, nameAr: product.nameAr, slug: product.slug,
      price: parseFloat(product.price), comparePrice: product.comparePrice ? parseFloat(product.comparePrice) : null,
      images: images.map(i => ({ id: i.id, url: i.url, altText: i.altText ?? null, sortOrder: i.sortOrder })),
      categoryId: product.categoryId ?? null, averageRating: 0, reviewCount: 0,
      isNew: product.isNew, isBestSeller: product.isBestSeller, isFeatured: product.isFeatured, inStock: true,
    },
    addedAt: item.createdAt.toISOString(),
  });
});

router.delete("/wishlist/:productId", requireAuth, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.productId) ? req.params.productId[0] : req.params.productId;
  const productId = parseInt(rawId, 10);
  await db.delete(wishlistItemsTable).where(
    and(eq(wishlistItemsTable.userId, req.user!.id), eq(wishlistItemsTable.productId, productId))
  );
  res.sendStatus(204);
});

export default router;
