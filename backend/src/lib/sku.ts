import { prisma } from "./prisma.js";

const CATEGORY_CODES: Record<string, string> = {
  rings: "20",
  "mens-rings": "21",
  "womens-rings": "22",
  earrings: "31",
  "single-stone-earrings": "32",
  necklaces: "41",
  bracelets: "51",
  pendants: "61",
  "pendant-sets": "62",
  mangalsutra: "71",
  mens: "81",
  womens: "82",
  kids: "83",
};

export function categorySkuPrefix(category: string): string {
  const normalized = category.trim().toLowerCase();
  return CATEGORY_CODES[normalized] ?? "99";
}

export async function generateNextProductSku(category: string): Promise<string> {
  const code = categorySkuPrefix(category);
  const prefix = `AO-${code}-`;

  const existing = await prisma.product.findMany({
    where: { sku: { startsWith: prefix } },
    select: { sku: true },
  });
  const used = new Set(existing.map((p) => p.sku));

  // Generate a unique 4-digit number (1000-9999) for AO-<categoryCode>-<4digits>
  for (let attempt = 0; attempt < 100; attempt++) {
    const num = Math.floor(1000 + Math.random() * 9000);
    const candidate = `${prefix}${num}`;
    if (!used.has(candidate)) {
      return candidate;
    }
  }

  for (let num = 1000; num <= 9999; num++) {
    const candidate = `${prefix}${num}`;
    if (!used.has(candidate)) {
      return candidate;
    }
  }

  return `${prefix}${Date.now().toString().slice(-4)}`;
}
