import { Router } from "express";
import { db, couponsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { ValidateCouponBody } from "@workspace/api-zod";

const router = Router();

router.post("/coupons/validate", async (req, res): Promise<void> => {
  const parsed = ValidateCouponBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { code, subtotal } = parsed.data;

  const [coupon] = await db.select().from(couponsTable).where(eq(couponsTable.code, code.toUpperCase()));
  if (!coupon || !coupon.isActive) {
    res.status(404).json({ error: "Invalid or expired coupon" });
    return;
  }
  if (coupon.expiresAt && coupon.expiresAt < new Date()) {
    res.status(404).json({ error: "Coupon has expired" });
    return;
  }
  if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
    res.status(404).json({ error: "Coupon usage limit reached" });
    return;
  }
  const minOrder = coupon.minOrderAmount ? parseFloat(coupon.minOrderAmount) : null;
  if (minOrder !== null && subtotal !== undefined && subtotal < minOrder) {
    res.status(400).json({ error: `Minimum order amount is ${minOrder}` });
    return;
  }

  const discountValue = parseFloat(coupon.discountValue);
  let discountAmount = 0;
  if (coupon.discountType === "percentage") {
    discountAmount = (subtotal ?? 0) * (discountValue / 100);
  } else {
    discountAmount = discountValue;
  }

  res.json({
    code: coupon.code,
    discountType: coupon.discountType,
    discountValue,
    discountAmount: Math.round(discountAmount * 100) / 100,
    minOrderAmount: coupon.minOrderAmount ? parseFloat(coupon.minOrderAmount) : null,
  });
});

export default router;
