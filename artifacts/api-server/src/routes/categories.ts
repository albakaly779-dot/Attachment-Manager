import { Router } from "express";
import { db, categoriesTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { requireAdmin } from "../middlewares/auth";
import {
  CreateCategoryBody,
  UpdateCategoryBody,
} from "@workspace/api-zod";

const router = Router();

router.get("/categories", async (_req, res): Promise<void> => {
  const cats = await db.select().from(categoriesTable).orderBy(categoriesTable.sortOrder);
  res.json(cats.map(c => ({
    id: c.id,
    name: c.name,
    nameAr: c.nameAr,
    slug: c.slug,
    description: c.description ?? null,
    descriptionAr: c.descriptionAr ?? null,
    imageUrl: c.imageUrl ?? null,
    parentId: c.parentId ?? null,
    isActive: c.isActive,
    sortOrder: c.sortOrder,
    productCount: 0,
  })));
});

router.post("/categories", requireAdmin, async (req, res): Promise<void> => {
  const parsed = CategoryInput.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [cat] = await db.insert(categoriesTable).values({
    name: parsed.data.name,
    nameAr: parsed.data.nameAr,
    slug: parsed.data.slug,
    description: parsed.data.description ?? null,
    descriptionAr: parsed.data.descriptionAr ?? null,
    imageUrl: parsed.data.imageUrl ?? null,
    parentId: parsed.data.parentId ?? null,
    isActive: parsed.data.isActive ?? true,
    sortOrder: parsed.data.sortOrder ?? 0,
  }).returning();
  res.status(201).json({ ...cat, productCount: 0 });
});

router.get("/categories/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  const [cat] = await db.select().from(categoriesTable).where(eq(categoriesTable.id, id));
  if (!cat) {
    res.status(404).json({ error: "Category not found" });
    return;
  }
  res.json({ ...cat, description: cat.description ?? null, descriptionAr: cat.descriptionAr ?? null, imageUrl: cat.imageUrl ?? null, parentId: cat.parentId ?? null, productCount: 0 });
});

router.patch("/categories/:id", requireAdmin, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  const parsed = CategoryUpdate.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const update: Record<string, unknown> = {};
  if (parsed.data.name !== undefined) update.name = parsed.data.name;
  if (parsed.data.nameAr !== undefined) update.nameAr = parsed.data.nameAr;
  if (parsed.data.slug !== undefined) update.slug = parsed.data.slug;
  if (parsed.data.description !== undefined) update.description = parsed.data.description;
  if (parsed.data.descriptionAr !== undefined) update.descriptionAr = parsed.data.descriptionAr;
  if (parsed.data.imageUrl !== undefined) update.imageUrl = parsed.data.imageUrl;
  if (parsed.data.parentId !== undefined) update.parentId = parsed.data.parentId;
  if (parsed.data.isActive !== undefined) update.isActive = parsed.data.isActive;
  if (parsed.data.sortOrder !== undefined) update.sortOrder = parsed.data.sortOrder;
  const [cat] = await db.update(categoriesTable).set(update).where(eq(categoriesTable.id, id)).returning();
  if (!cat) {
    res.status(404).json({ error: "Category not found" });
    return;
  }
  res.json({ ...cat, description: cat.description ?? null, descriptionAr: cat.descriptionAr ?? null, imageUrl: cat.imageUrl ?? null, parentId: cat.parentId ?? null, productCount: 0 });
});

router.delete("/categories/:id", requireAdmin, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  await db.delete(categoriesTable).where(eq(categoriesTable.id, id));
  res.sendStatus(204);
});

export default router;
