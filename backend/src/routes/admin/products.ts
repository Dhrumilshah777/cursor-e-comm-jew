import { Router } from "express";
import { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import {
  bulkImportAdminProducts,
  createAdminProduct,
  deleteAdminProduct,
  getAdminProductById,
  importGoogleSheetAdminProducts,
  listAdminProducts,
  permanentlyDeleteAdminProduct,
  updateAdminProduct,
} from "../../services/adminProducts.js";
import {
  analyzeProductImage,
  generateProductDescriptionFromImage,
} from "../../lib/aiDescription.js";

export const adminProductsRouter = Router();

adminProductsRouter.get("/", async (req, res) => {
  try {
    const products = await listAdminProducts({
      category: typeof req.query.category === "string" ? req.query.category : undefined,
      includeInactive: req.query.includeInactive !== "false",
    });
    res.json({ products });
  } catch (error) {
    console.error("GET /api/admin/products failed:", error);
    res.status(500).json({ error: "Failed to load products" });
  }
});

adminProductsRouter.get("/check-availability", async (req, res) => {
  const name = typeof req.query.name === "string" ? req.query.name.trim() : "";
  const slug = typeof req.query.slug === "string" ? req.query.slug.trim() : "";
  const excludeId =
    typeof req.query.excludeId === "string" ? req.query.excludeId.trim() : "";

  try {
    const [nameMatch, slugMatch] = await Promise.all([
      name
        ? prisma.product.findFirst({
            where: {
              name: { equals: name, mode: "insensitive" },
              ...(excludeId ? { id: { not: excludeId } } : {}),
            },
            select: { id: true },
          })
        : null,
      slug
        ? prisma.product.findFirst({
            where: {
              slug: slug.toLowerCase(),
              ...(excludeId ? { id: { not: excludeId } } : {}),
            },
            select: { id: true },
          })
        : null,
    ]);

    res.json({
      nameTaken: Boolean(nameMatch),
      slugTaken: Boolean(slugMatch),
    });
  } catch (error) {
    console.error("GET /api/admin/products/check-availability failed:", error);
    res.status(500).json({ error: "Failed to check availability" });
  }
});

adminProductsRouter.get("/:id", async (req, res) => {
  try {
    const product = await getAdminProductById(req.params.id);
    if (!product) {
      res.status(404).json({ error: "Product not found" });
      return;
    }
    res.json({ product });
  } catch (error) {
    console.error(`GET /api/admin/products/${req.params.id} failed:`, error);
    res.status(500).json({ error: "Failed to load product" });
  }
});

adminProductsRouter.post("/analyze-image", async (req, res) => {
  const imageUrl =
    typeof req.body?.imageUrl === "string" ? req.body.imageUrl.trim() : "";
  const excludeNames = Array.isArray(req.body?.excludeNames)
    ? req.body.excludeNames.map((n: unknown) => String(n))
    : [];
  if (!imageUrl) {
    res.status(400).json({ error: "imageUrl is required" });
    return;
  }

  try {
    const analysis = await analyzeProductImage(imageUrl, { excludeNames });
    res.json(analysis);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to analyze image";
    console.error("POST /api/admin/products/analyze-image failed:", error);
    res.status(400).json({ error: message });
  }
});

adminProductsRouter.post("/generate-description", async (req, res) => {
  const { imageUrl, name, category, metal, purity, weightGrams } = req.body ?? {};
  if (!imageUrl || !name) {
    res.status(400).json({ error: "imageUrl and name are required" });
    return;
  }

  try {
    const result = await generateProductDescriptionFromImage({
      imageUrl: String(imageUrl),
      name: String(name),
      category: typeof category === "string" ? category : undefined,
      metal: typeof metal === "string" ? metal : undefined,
      purity: typeof purity === "string" ? purity : undefined,
      weightGrams,
    });
    res.json(result);
  } catch (error) {
    console.error("POST /api/admin/products/generate-description failed:", error);
    res.status(500).json({ error: "Failed to generate description" });
  }
});

adminProductsRouter.post("/import-sheet", async (req, res) => {
  const sheetUrl = typeof req.body?.sheetUrl === "string" ? req.body.sheetUrl.trim() : "";
  if (!sheetUrl) {
    res.status(400).json({ error: "Google Sheet URL is required" });
    return;
  }

  try {
    const result = await importGoogleSheetAdminProducts(sheetUrl);
    res.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to import Google Sheet";
    console.error("POST /api/admin/products/import-sheet failed:", error);
    res.status(400).json({ error: message });
  }
});

adminProductsRouter.post("/bulk", async (req, res) => {
  const products = req.body?.products;
  if (!Array.isArray(products) || products.length === 0) {
    res.status(400).json({ error: "products array is required" });
    return;
  }

  try {
    const result = await bulkImportAdminProducts(products);
    res.json(result);
  } catch (error) {
    console.error("POST /api/admin/products/bulk failed:", error);
    res.status(500).json({ error: "Failed to import products" });
  }
});

adminProductsRouter.post("/", async (req, res) => {
  const { slug, name, category, image, alt } = req.body ?? {};
  if (!slug || !name || !category || !image || !alt) {
    res.status(400).json({ error: "Missing required product fields" });
    return;
  }

  try {
    const product = await createAdminProduct(req.body);
    res.status(201).json({ product });
  } catch (error) {
    if (error instanceof Error && error.message.includes("Fixed price")) {
      res.status(400).json({ error: error.message });
      return;
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      res.status(409).json({ error: "Slug or SKU already exists" });
      return;
    }
    console.error("POST /api/admin/products failed:", error);
    res.status(500).json({ error: "Failed to create product" });
  }
});

adminProductsRouter.patch("/:id", async (req, res) => {
  try {
    const product = await updateAdminProduct(req.params.id, req.body);
    if (!product) {
      res.status(404).json({ error: "Product not found" });
      return;
    }
    res.json({ product });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      res.status(409).json({ error: "Slug or SKU already exists" });
      return;
    }
    console.error(`PATCH /api/admin/products/${req.params.id} failed:`, error);
    res.status(500).json({ error: "Failed to update product" });
  }
});

adminProductsRouter.delete("/:id", async (req, res) => {
  try {
    if (req.query.permanent === "true") {
      const result = await permanentlyDeleteAdminProduct(req.params.id);
      res.json(result);
      return;
    }
    const product = await deleteAdminProduct(req.params.id);
    res.json({ product });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      res.status(404).json({ error: "Product not found" });
      return;
    }
    console.error(`DELETE /api/admin/products/${req.params.id} failed:`, error);
    res.status(500).json({ error: "Failed to delete product" });
  }
});
