import type {
  GoldPurity,
  MakingChargeKind,
  MetalType,
  Product,
} from "../generated/prisma/client.js";
import { invalidateCachedProducts } from "../lib/cache.js";
import { prisma } from "../lib/prisma.js";
import { mapProductToDto } from "../lib/productMapper.js";
import {
  calculateProductPricePaise,
  makingChargeFromDb,
  metalToDb,
  purityFromDb,
  purityToDb,
} from "../lib/pricing.js";
import { generateNextProductSku } from "../lib/sku.js";
import { generateProductDescriptionFromImage } from "../lib/aiDescription.js";

export type AdminProductInput = {
  slug: string;
  name: string;
  category: string;
  image: string;
  alt: string;
  metal: MetalType | string;
  purity: GoldPurity | string;
  weightGrams: string | number;
  grossWeightGrams?: string | number | null;
  stoneWeightGrams?: string | number | null;
  sku?: string;
  ringSize?: string | null;
  description: string;
  gallery?: string[];
  makingChargeKind?: MakingChargeKind | string;
  makingChargeValue?: number | string;
  gstPercent?: number;
  fixedPriceRupees?: number | null;
  stockCount?: number;
  lowStockThreshold?: number;
  bothMenAndWomen?: boolean;
  isActive?: boolean;
};

function parseMakingChargeKind(kind?: string): MakingChargeKind {
  return kind === "FIXED" || kind === "fixed" ? "FIXED" : "PERCENTAGE";
}

function buildProductData(input: AdminProductInput, sku: string) {
  const metal = typeof input.metal === "string" && !input.metal.includes("_")
    ? metalToDb(input.metal)
    : (input.metal as MetalType);
  const purity =
    typeof input.purity === "string" && input.purity.startsWith("KT_")
      ? (input.purity as GoldPurity)
      : purityToDb(String(input.purity));
  const grossWeightNum =
    input.grossWeightGrams !== undefined &&
    input.grossWeightGrams !== null &&
    input.grossWeightGrams !== ""
      ? Number(input.grossWeightGrams)
      : null;
  const stoneWeightNum =
    input.stoneWeightGrams !== undefined &&
    input.stoneWeightGrams !== null &&
    input.stoneWeightGrams !== ""
      ? Number(input.stoneWeightGrams)
      : null;

  const grossWeightGrams =
    grossWeightNum !== null && !Number.isNaN(grossWeightNum) && grossWeightNum > 0
      ? grossWeightNum.toFixed(2)
      : null;
  const stoneWeightGrams =
    stoneWeightNum !== null && !Number.isNaN(stoneWeightNum) && stoneWeightNum >= 0
      ? stoneWeightNum.toFixed(2)
      : null;

  const computedNet =
    grossWeightNum !== null &&
    !Number.isNaN(grossWeightNum) &&
    grossWeightNum > 0 &&
    stoneWeightNum !== null &&
    !Number.isNaN(stoneWeightNum)
      ? Math.max(0.01, grossWeightNum - stoneWeightNum)
      : Number(input.weightGrams || 1);

  const weightGrams = (
    Number(input.weightGrams) > 0 && grossWeightGrams === null
      ? Number(input.weightGrams)
      : grossWeightGrams !== null && stoneWeightGrams !== null
        ? computedNet
        : Number(input.weightGrams || grossWeightNum || 1)
  ).toFixed(2);
  const makingChargeKind = parseMakingChargeKind(input.makingChargeKind);
  const makingChargeValue = Number(input.makingChargeValue ?? 7);
  const gstPercent = input.gstPercent ?? 3;
  const gallery =
    input.gallery && input.gallery.length > 0
      ? input.gallery
      : [input.image];

  const fixedPriceRupees =
    input.fixedPriceRupees !== undefined && input.fixedPriceRupees !== null
      ? Number(input.fixedPriceRupees)
      : null;

  if (
    fixedPriceRupees !== null &&
    (Number.isNaN(fixedPriceRupees) || fixedPriceRupees < 1500)
  ) {
    throw new Error("Fixed price must be at least ₹1,500");
  }

  const fixedPricePaise =
    fixedPriceRupees !== null ? Math.round(fixedPriceRupees * 100) : null;

  const pricePaise =
    fixedPricePaise ??
    calculateProductPricePaise({
      weightGrams: { toString: () => weightGrams },
      purity,
      makingChargeKind,
      makingChargeValue: { toString: () => String(makingChargeValue) },
      gstPercent,
    });

  const stockCount = Math.max(0, Math.floor(Number(input.stockCount ?? 1)));
  const lowStockThreshold = Math.max(
    0,
    Math.floor(Number(input.lowStockThreshold ?? 2)),
  );

  return {
    slug: input.slug.trim(),
    name: input.name.trim(),
    category: input.category.trim(),
    image: input.image.trim(),
    alt: input.alt.trim(),
    metal,
    purity,
    weightGrams,
    grossWeightGrams,
    stoneWeightGrams,
    sku,
    ringSize: input.ringSize?.trim() || null,
    description: input.description.trim(),
    gallery,
    makingChargeKind,
    makingChargeValue,
    gstPercent,
    fixedPricePaise,
    stockCount,
    lowStockThreshold,
    bothMenAndWomen: Boolean(input.bothMenAndWomen),
    isActive: input.isActive ?? true,
    pricePaise,
  };
}

function toAdminProductDto(product: Product) {
  return {
    ...mapProductToDto(product),
    fixedPricePaise: product.fixedPricePaise,
    fixedPriceRupees:
      product.fixedPricePaise != null ? Math.round(product.fixedPricePaise / 100) : null,
    bothMenAndWomen: product.bothMenAndWomen,
    isActive: product.isActive,
    makingChargeKind: product.makingChargeKind,
    makingChargeValue: Number.parseFloat(product.makingChargeValue.toString()),
    gstPercent: product.gstPercent,
    pricePaise: product.pricePaise,
    metalCode: product.metal,
    purityCode: product.purity,
    weightGrams: Number.parseFloat(product.weightGrams.toString()),
    grossWeightGrams:
      product.grossWeightGrams != null
        ? Number.parseFloat(product.grossWeightGrams.toString())
        : null,
    stoneWeightGrams:
      product.stoneWeightGrams != null
        ? Number.parseFloat(product.stoneWeightGrams.toString())
        : null,
    makingCharge: makingChargeFromDb(
      product.makingChargeKind,
      product.makingChargeValue,
    ),
    stockCount: product.stockCount,
    lowStockThreshold: product.lowStockThreshold,
    lowStock: product.stockCount > 0 && product.stockCount <= product.lowStockThreshold,
  };
}

export async function listAdminProducts(filters: {
  category?: string;
  includeInactive?: boolean;
}) {
  const products = await prisma.product.findMany({
    where: {
      ...(filters.category ? { category: filters.category } : {}),
      ...(filters.includeInactive === false ? { isActive: true } : {}),
    },
    orderBy: { updatedAt: "desc" },
  });

  return products.map(toAdminProductDto);
}

export async function getAdminProductById(id: string) {
  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) return null;
  return toAdminProductDto(product);
}

export async function createAdminProduct(data: AdminProductInput & { id?: string }) {
  const sku =
    data.sku?.trim() || (await generateNextProductSku(data.category));
  let description = data.description?.trim() || "";
  if (!description && data.image?.trim()) {
    const generated = await generateProductDescriptionFromImage({
      imageUrl: data.image,
      name: data.name,
      category: data.category,
      metal: typeof data.metal === "string" ? data.metal : undefined,
      purity: typeof data.purity === "string" ? data.purity : undefined,
      weightGrams: data.weightGrams,
    });
    description = generated.description;
  }
  const payload = buildProductData({ ...data, description }, sku);
  const product = await prisma.product.create({
    data: {
      id: data.id,
      ...payload,
    },
  });
  await invalidateCachedProducts();
  return toAdminProductDto(product);
}

export async function updateAdminProduct(id: string, data: Partial<AdminProductInput>) {
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) return null;

  const merged: AdminProductInput = {
    slug: data.slug ?? existing.slug,
    name: data.name ?? existing.name,
    category: data.category ?? existing.category,
    image: data.image ?? existing.image,
    alt: data.alt ?? existing.alt,
    metal: data.metal ?? existing.metal,
    purity: data.purity ?? existing.purity,
    weightGrams: data.weightGrams ?? existing.weightGrams.toString(),
    grossWeightGrams:
      data.grossWeightGrams !== undefined
        ? data.grossWeightGrams
        : existing.grossWeightGrams?.toString() ?? null,
    stoneWeightGrams:
      data.stoneWeightGrams !== undefined
        ? data.stoneWeightGrams
        : existing.stoneWeightGrams?.toString() ?? null,
    sku: data.sku ?? existing.sku,
    ringSize: data.ringSize !== undefined ? data.ringSize : existing.ringSize,
    description: data.description ?? existing.description,
    gallery: data.gallery ?? existing.gallery,
    makingChargeKind: data.makingChargeKind ?? existing.makingChargeKind,
    makingChargeValue:
      data.makingChargeValue ?? existing.makingChargeValue.toString(),
    gstPercent: data.gstPercent ?? existing.gstPercent,
    fixedPriceRupees:
      data.fixedPriceRupees !== undefined
        ? data.fixedPriceRupees
        : existing.fixedPricePaise != null
          ? existing.fixedPricePaise / 100
          : null,
    stockCount: data.stockCount ?? existing.stockCount,
    lowStockThreshold: data.lowStockThreshold ?? existing.lowStockThreshold,
    bothMenAndWomen: data.bothMenAndWomen ?? existing.bothMenAndWomen,
    isActive: data.isActive ?? existing.isActive,
  };

  const payload = buildProductData(merged, existing.sku);
  const product = await prisma.product.update({
    where: { id },
    data: payload,
  });
  await invalidateCachedProducts();
  return toAdminProductDto(product);
}

export async function deleteAdminProduct(id: string) {
  const product = await prisma.product.update({
    where: { id },
    data: { isActive: false },
  });
  await invalidateCachedProducts();
  return toAdminProductDto(product);
}

export async function permanentlyDeleteAdminProduct(id: string) {
  await prisma.product.delete({
    where: { id },
  });
  await invalidateCachedProducts();
  return { ok: true as const, id };
}

function slugifyName(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function bulkImportAdminProducts(items: AdminProductInput[]) {
  let created = 0;
  let skipped = 0;
  const skippedItems: { row: number; name: string; slug: string; reason: string }[] = [];
  const errors: { row: number; message: string }[] = [];

  for (let i = 0; i < items.length; i++) {
    const raw = items[i]!;
    const rowNum = i + 2; // 1-based Excel row assuming header on row 1
    try {
      const name = String(raw.name ?? "").trim();
      const category = String(raw.category ?? "").trim();
      const image = String(raw.image ?? "").trim();
      let description = String(raw.description ?? "").trim();

      if (!name || !category || !image) {
        errors.push({
          row: rowNum,
          message: `${name ? `"${name}": ` : ""}Missing required field (name, category, or image)`,
        });
        continue;
      }

      const slug = (raw.slug ? String(raw.slug) : slugifyName(name))
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/^-|-$/g, "");

      if (!slug) {
        errors.push({ row: rowNum, message: `"${name}": Could not generate valid slug` });
        continue;
      }

      const existing = await prisma.product.findUnique({ where: { slug } });
      if (existing) {
        skipped++;
        skippedItems.push({
          row: rowNum,
          name,
          slug,
          reason: `Slug "${slug}" already exists in database`,
        });
        continue;
      }

      const sku = raw.sku?.trim() || (await generateNextProductSku(category));

      if (!description) {
        const generated = await generateProductDescriptionFromImage({
          imageUrl: image,
          name,
          category,
          metal: typeof raw.metal === "string" ? raw.metal : "Yellow Gold",
          purity: typeof raw.purity === "string" ? raw.purity : "18KT",
          weightGrams: raw.weightGrams ?? 1,
        });
        description = generated.description;
      }

      const normalizedInput: AdminProductInput = {
        ...raw,
        slug,
        name,
        category,
        image,
        alt: raw.alt?.trim() || name,
        description,
        metal: raw.metal || "Yellow Gold",
        purity: raw.purity || "18KT",
        weightGrams: raw.weightGrams ?? 1,
        makingChargeKind: "PERCENTAGE",
        makingChargeValue: raw.makingChargeValue ?? 7,
        gstPercent: raw.gstPercent ?? 3,
        stockCount: raw.stockCount ?? 1,
        lowStockThreshold: raw.lowStockThreshold ?? 2,
        bothMenAndWomen: Boolean(raw.bothMenAndWomen),
        isActive: raw.isActive ?? true,
      };

      const data = buildProductData(normalizedInput, sku);
      await prisma.product.create({ data });
      created++;
    } catch (err) {
      errors.push({
        row: rowNum,
        message: err instanceof Error ? err.message : "Failed to import row",
      });
    }
  }

  if (created > 0) {
    await invalidateCachedProducts();
  }

  return {
    created,
    skipped,
    failed: errors.length,
    skippedItems,
    errors: errors.slice(0, 50),
  };
}

function parseCsvRecords(csv: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < csv.length; i++) {
    const ch = csv[i]!;
    const next = csv[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\r" && next === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      i++;
    } else if (ch === "\n" || ch === "\r") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  if (rows.length < 2) return [];
  const headers = rows[0]!.map((h) => h.trim());
  const records: Record<string, string>[] = [];

  for (let r = 1; r < rows.length; r++) {
    const values = rows[r]!;
    if (values.every((v) => !v.trim())) continue;
    const obj: Record<string, string> = {};
    for (let c = 0; c < headers.length; c++) {
      const key = headers[c];
      if (key) obj[key] = values[c] ?? "";
    }
    records.push(obj);
  }
  return records;
}

function parseBoolValue(value: string | undefined, fallback: boolean): boolean {
  if (!value) return fallback;
  const v = value.trim().toLowerCase();
  if (["true", "yes", "1", "y"].includes(v)) return true;
  if (["false", "no", "0", "n"].includes(v)) return false;
  return fallback;
}

export async function importGoogleSheetAdminProducts(sheetUrl: string) {
  const idMatch = sheetUrl.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (!idMatch?.[1]) {
    throw new Error(
      "Invalid Google Sheets URL. Expected a link containing /spreadsheets/d/<ID>.",
    );
  }
  const sheetId = idMatch[1];
  const gidMatch = sheetUrl.match(/[?#&]gid=(\d+)/);
  const gid = gidMatch?.[1] ?? "0";
  const exportUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&gid=${gid}`;

  const response = await fetch(exportUrl, { redirect: "follow" });
  const contentType = response.headers.get("content-type") ?? "";
  if (!response.ok || contentType.includes("text/html")) {
    throw new Error(
      "Could not access Google Sheet. Set Share → General access to 'Anyone with the link (Viewer)'.",
    );
  }

  const csvText = await response.text();
  const rawRows = parseCsvRecords(csvText);
  if (rawRows.length === 0) {
    throw new Error("The Google Sheet has no product rows.");
  }

  const products: AdminProductInput[] = rawRows.map((row) => {
    const image = (row.image ?? "").trim();
    const extraGallery = (row.gallery ?? "")
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter((u) => u && u !== image);

    return {
      name: (row.name ?? "").trim(),
      slug: (row.slug ?? "").trim(),
      sku: (row.sku ?? "").trim() || undefined,
      category: (row.category ?? "").trim(),
      metal: (row.metal ?? "Yellow Gold").trim() || "Yellow Gold",
      purity: (row.purity ?? "18KT").trim() || "18KT",
      weightGrams: row.weightGrams ? Number(row.weightGrams) : 1,
      image,
      alt: (row.alt ?? row.name ?? "").trim(),
      gallery: image ? [image, ...extraGallery] : extraGallery,
      description: (row.description ?? "").trim(),
      makingChargeKind: "PERCENTAGE",
      makingChargeValue: row.makingChargeValue ? Number(row.makingChargeValue) : 7,
      gstPercent: row.gstPercent ? Number(row.gstPercent) : 3,
      stockCount: row.stockCount ? Number(row.stockCount) : 1,
      lowStockThreshold: row.lowStockThreshold ? Number(row.lowStockThreshold) : 2,
      bothMenAndWomen: parseBoolValue(row.bothMenAndWomen, false),
      isActive: parseBoolValue(row.isActive, true),
      ringSize: (row.ringSize ?? "").trim() || undefined,
    };
  });

  return bulkImportAdminProducts(products);
}
