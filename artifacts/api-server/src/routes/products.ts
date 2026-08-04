import { Router } from "express";
import { db, productsTable, productImagesTable, productVariantsTable, reviewsTable } from "@workspace/db";
import { eq, and, gte, lte, ilike, or, desc, asc, sql, inArray } from "drizzle-orm";
import { requireAdmin } from "../middlewares/auth";
import { CreateProductBody, UpdateProductBody, ListProductsQueryParams } from "@workspace/api-zod";

const router = Router();

async function buildProductCard(p: typeof productsTable.$inferSelect, images: typeof productImagesTable.$inferSelect[], variants: typeof productVariantsTable.$inferSelect[], avgRating: number, reviewCount: number) {
  const inStock = variants.length === 0 || variants.some(v => v.stock > 0);
  return {
    id: p.id,
    name: p.name,
    nameAr: p.nameAr,
    slug: p.slug,
    price: parseFloat(p.price),
    comparePrice: p.comparePrice ? parseFloat(p.comparePrice) : null,
    images: images.map(i => ({ id: i.id, url: i.url, altText: i.altText ?? null, sortOrder: i.sortOrder })),
    categoryId: p.categoryId ?? null,
    averageRating: avgRating,
    reviewCount,
    isNew: p.isNew,
    isBestSeller: p.isBestSeller,
    isFeatured: p.isFeatured,
    inStock,
  };
}

async function getProductCards(productIds: number[]) {
  if (productIds.length === 0) return [];
  const images = await db.select().from(productImagesTable).where(inArray(productImagesTable.productId, productIds)).orderBy(productImagesTable.sortOrder);
  const variants = await db.select().from(productVariantsTable).where(inArray(productVariantsTable.productId, productIds));
  const ratings = await db
    .select({ productId: reviewsTable.productId, avg: sql<string>`avg(${reviewsTable.rating})`, count: sql<string>`count(*)` })
    .from(reviewsTable)
    .where(inArray(reviewsTable.productId, productIds))
    .groupBy(reviewsTable.productId);
  return { images, variants, ratings };
}

router.get("/products/featured", async (_req, res): Promise<void> => {
  const products = await db.select().from(productsTable).where(eq(productsTable.isFeatured, true)).orderBy(desc(productsTable.createdAt)).limit(8);
  const ids = products.map(p => p.id);
  const { images, variants, ratings } = await getProductCards(ids) as any;
  const result = await Promise.all(products.map(p => {
    const pImages = (images || []).filter((i: any) => i.productId === p.id);
    const pVariants = (variants || []).filter((v: any) => v.productId === p.id);
    const ratingData = (ratings || []).find((r: any) => r.productId === p.id);
    return buildProductCard(p, pImages, pVariants, ratingData ? parseFloat(ratingData.avg) : 0, ratingData ? parseInt(ratingData.count) : 0);
  }));
  res.json(result);
});

router.get("/products/best-sellers", async (_req, res): Promise<void> => {
  const products = await db.select().from(productsTable).where(eq(productsTable.isBestSeller, true)).orderBy(desc(productsTable.createdAt)).limit(8);
  const ids = products.map(p => p.id);
  const { images, variants, ratings } = await getProductCards(ids) as any;
  const result = await Promise.all(products.map(p => {
    const pImages = (images || []).filter((i: any) => i.productId === p.id);
    const pVariants = (variants || []).filter((v: any) => v.productId === p.id);
    const ratingData = (ratings || []).find((r: any) => r.productId === p.id);
    return buildProductCard(p, pImages, pVariants, ratingData ? parseFloat(ratingData.avg) : 0, ratingData ? parseInt(ratingData.count) : 0);
  }));
  res.json(result);
});

router.get("/products/new-arrivals", async (_req, res): Promise<void> => {
  const products = await db.select().from(productsTable).where(eq(productsTable.isNew, true)).orderBy(desc(productsTable.createdAt)).limit(8);
  const ids = products.map(p => p.id);
  const { images, variants, ratings } = await getProductCards(ids) as any;
  const result = await Promise.all(products.map(p => {
    const pImages = (images || []).filter((i: any) => i.productId === p.id);
    const pVariants = (variants || []).filter((v: any) => v.productId === p.id);
    const ratingData = (ratings || []).find((r: any) => r.productId === p.id);
    return buildProductCard(p, pImages, pVariants, ratingData ? parseFloat(ratingData.avg) : 0, ratingData ? parseInt(ratingData.count) : 0);
  }));
  res.json(result);
});

router.get("/products", async (req, res): Promise<void> => {
  const parsed = ListProductsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { page = 1, limit = 24, categoryId, search, minPrice, maxPrice, sort = "newest", inStock } = parsed.data;
  const offset = (page - 1) * limit;

  const conditions = [];
  if (categoryId) conditions.push(eq(productsTable.categoryId, categoryId));
  if (search) conditions.push(or(ilike(productsTable.name, `%${search}%`), ilike(productsTable.nameAr, `%${search}%`)));
  if (minPrice !== undefined && minPrice !== null) conditions.push(gte(productsTable.price, String(minPrice)));
  if (maxPrice !== undefined && maxPrice !== null) conditions.push(lte(productsTable.price, String(maxPrice)));

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  let orderBy;
  switch (sort) {
    case "price_asc": orderBy = asc(productsTable.price); break;
    case "price_desc": orderBy = desc(productsTable.price); break;
    case "best_selling": orderBy = desc(productsTable.isBestSeller); break;
    default: orderBy = desc(productsTable.createdAt);
  }

  const [countResult] = await db.select({ count: sql<string>`count(*)` }).from(productsTable).where(where);
  const total = parseInt(countResult.count);
  const products = await db.select().from(productsTable).where(where).orderBy(orderBy).limit(limit).offset(offset);
  const ids = products.map(p => p.id);
  const { images, variants, ratings } = await getProductCards(ids) as any;

  let cards = await Promise.all(products.map(p => {
    const pImages = (images || []).filter((i: any) => i.productId === p.id);
    const pVariants = (variants || []).filter((v: any) => v.productId === p.id);
    const ratingData = (ratings || []).find((r: any) => r.productId === p.id);
    return buildProductCard(p, pImages, pVariants, ratingData ? parseFloat(ratingData.avg) : 0, ratingData ? parseInt(ratingData.count) : 0);
  }));

  if (inStock === true) cards = cards.filter(c => c.inStock);

  res.json({ items: cards, total, page, limit });
});

router.get("/products/:slug", async (req, res): Promise<void> => {
  const slug = Array.isArray(req.params.slug) ? req.params.slug[0] : req.params.slug;
  const [product] = await db.select().from(productsTable).where(eq(productsTable.slug, slug));
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  const [images, variants] = await Promise.all([
    db.select().from(productImagesTable).where(eq(productImagesTable.productId, product.id)).orderBy(productImagesTable.sortOrder),
    db.select().from(productVariantsTable).where(eq(productVariantsTable.productId, product.id)),
  ]);
  const [ratingRow] = await db
    .select({ avg: sql<string>`avg(${reviewsTable.rating})`, count: sql<string>`count(*)` })
    .from(reviewsTable)
    .where(eq(reviewsTable.productId, product.id));

  res.json({
    id: product.id,
    name: product.name,
    nameAr: product.nameAr,
    slug: product.slug,
    sku: product.sku ?? null,
    price: parseFloat(product.price),
    comparePrice: product.comparePrice ? parseFloat(product.comparePrice) : null,
    priceYemeni: product.priceYemeni ? parseFloat(product.priceYemeni) : null,
    priceSaudi: product.priceSaudi ? parseFloat(product.priceSaudi) : null,
    description: product.description,
    descriptionAr: product.descriptionAr,
    fabric: product.fabric ?? null,
    fabricAr: product.fabricAr ?? null,
    images: images.map(i => ({ id: i.id, url: i.url, altText: i.altText ?? null, sortOrder: i.sortOrder })),
    variants: variants.map(v => ({
      id: v.id, color: v.color ?? null, colorAr: v.colorAr ?? null, colorHex: v.colorHex ?? null,
      size: v.size ?? null, stock: v.stock, sku: v.sku,
    })),
    categoryId: product.categoryId ?? null,
    tags: product.tags ?? [],
    averageRating: ratingRow?.avg ? parseFloat(ratingRow.avg) : 0,
    reviewCount: ratingRow?.count ? parseInt(ratingRow.count) : 0,
    isNew: product.isNew,
    isBestSeller: product.isBestSeller,
    isFeatured: product.isFeatured,
    metaTitle: product.metaTitle ?? null,
    metaDescription: product.metaDescription ?? null,
    createdAt: product.createdAt.toISOString(),
  });
});

router.post("/products", requireAdmin, async (req, res): Promise<void> => {
  const parsed = ProductInput.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const d = parsed.data;
  const [product] = await db.insert(productsTable).values({
    name: d.name,
    nameAr: d.nameAr,
    slug: d.slug,
    sku: d.sku ?? null,
    price: String(d.price),
    comparePrice: d.comparePrice !== undefined && d.comparePrice !== null ? String(d.comparePrice) : null,
    priceYemeni: d.priceYemeni !== undefined && d.priceYemeni !== null ? String(d.priceYemeni) : null,
    priceSaudi: d.priceSaudi !== undefined && d.priceSaudi !== null ? String(d.priceSaudi) : null,
    description: d.description,
    descriptionAr: d.descriptionAr,
    fabric: d.fabric ?? null,
    fabricAr: d.fabricAr ?? null,
    categoryId: d.categoryId ?? null,
    tags: d.tags ?? [],
    isNew: d.isNew ?? false,
    isBestSeller: d.isBestSeller ?? false,
    isFeatured: d.isFeatured ?? false,
    metaTitle: d.metaTitle ?? null,
    metaDescription: d.metaDescription ?? null,
  }).returning();
  res.status(201).json({ ...product, images: [], variants: [], averageRating: 0, reviewCount: 0 });
});

router.patch("/products/:id/admin", requireAdmin, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  const parsed = ProductUpdate.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const d = parsed.data;
  const update: Record<string, unknown> = {};
  if (d.name !== undefined) update.name = d.name;
  if (d.nameAr !== undefined) update.nameAr = d.nameAr;
  if (d.slug !== undefined) update.slug = d.slug;
  if (d.price !== undefined) update.price = String(d.price);
  if (d.comparePrice !== undefined) update.comparePrice = d.comparePrice !== null ? String(d.comparePrice) : null;
  if (d.description !== undefined) update.description = d.description;
  if (d.descriptionAr !== undefined) update.descriptionAr = d.descriptionAr;
  if (d.fabric !== undefined) update.fabric = d.fabric;
  if (d.categoryId !== undefined) update.categoryId = d.categoryId;
  if (d.tags !== undefined) update.tags = d.tags;
  if (d.isNew !== undefined) update.isNew = d.isNew;
  if (d.isBestSeller !== undefined) update.isBestSeller = d.isBestSeller;
  if (d.isFeatured !== undefined) update.isFeatured = d.isFeatured;
  const [product] = await db.update(productsTable).set(update).where(eq(productsTable.id, id)).returning();
  if (!product) { res.status(404).json({ error: "Product not found" }); return; }
  res.json({ ...product, images: [], variants: [], averageRating: 0, reviewCount: 0 });
});

router.delete("/products/:id/admin", requireAdmin, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  await db.delete(productsTable).where(eq(productsTable.id, id));
  res.sendStatus(204);
});

export default router;
