import { prisma } from "./prisma.js";

type GenerateDescriptionInput = {
  imageUrl: string;
  name: string;
  category?: string;
  metal?: string;
  purity?: string;
  weightGrams?: string | number;
};

const GEMINI_MODEL = "gemini-3.5-flash-lite";

export function buildFallbackDescription(input: GenerateDescriptionInput): string {
  const metal = input.metal?.trim() || "fine gold";
  const purity = input.purity?.trim() ? `${input.purity.trim()} ` : "";
  const category = input.category?.trim().replace(/-/g, " ") || "jewelry";
  const templates = [
    `Crafted in ${purity}${metal.toLowerCase()}, the ${input.name} pairs refined craftsmanship with effortless everyday wearability. A timeless piece from our ${category} collection, finished by hand for lasting brilliance.`,
    `Designed in luminous ${purity}${metal.toLowerCase()}, the ${input.name} brings understated elegance to any look. Carefully balanced for comfort and shine, it stands out as a versatile highlight in our ${category} line.`,
    `Shaped in ${purity}${metal.toLowerCase()}, the ${input.name} blends clean modern lines with classic detailing. Made to layer or wear solo, this ${category} piece adds a polished touch from day to evening.`,
  ];
  const hash = Array.from(input.name).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return templates[hash % templates.length]!;
}

export async function generateProductDescriptionFromImage(
  input: GenerateDescriptionInput,
): Promise<{ description: string; source: "gemini" | "fallback" }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || !input.imageUrl?.trim()) {
    return { description: buildFallbackDescription(input), source: "fallback" };
  }

  try {
    const imgResponse = await fetch(input.imageUrl.trim(), {
      signal: AbortSignal.timeout(10_000),
    });
    if (!imgResponse.ok) {
      return { description: buildFallbackDescription(input), source: "fallback" };
    }

    const contentType =
      imgResponse.headers.get("content-type")?.split(";")[0]?.trim() ||
      "image/jpeg";
    if (!contentType.startsWith("image/")) {
      return { description: buildFallbackDescription(input), source: "fallback" };
    }

    const arrayBuffer = await imgResponse.arrayBuffer();
    const base64Data = Buffer.from(arrayBuffer).toString("base64");

    const details = [
      `Product name: ${input.name}`,
      input.category ? `Category: ${input.category}` : null,
      input.metal ? `Metal: ${input.metal}` : null,
      input.purity ? `Purity: ${input.purity}` : null,
      input.weightGrams ? `Weight: ${input.weightGrams} g` : null,
    ]
      .filter(Boolean)
      .join("\n");

    const prompt = [
      "Write a luxury e-commerce product description for Amit Ornaments based on this jewelry photo and details.",
      "Requirements:",
      "- Write 2 to 3 concise, elegant sentences (40 to 65 words total).",
      "- Describe only visible design details from the photo (shape, finish, stone setting, cutouts, clasp, or silhouette) plus the metal and purity.",
      "- Do not invent price, dimensions, or certifications not provided.",
      "- Write a unique description tailored specifically to what you see in this photo so it reads differently from other listings.",
      "- Return only the description text with no quotes, markdown, or headings.",
      "",
      details,
    ].join("\n");

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const aiResponse = await fetch(geminiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(20_000),
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: contentType,
                  data: base64Data,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.75,
          maxOutputTokens: 400,
        },
      }),
    });

    if (!aiResponse.ok) {
      const errText = await aiResponse.text().catch(() => "");
      console.warn(`[aiDescription] Gemini API ${aiResponse.status}: ${errText.slice(0, 200)}`);
      return { description: buildFallbackDescription(input), source: "fallback" };
    }

    const json = (await aiResponse.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    const text = json.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? "")
      .join("")
      .trim();

    if (!text) {
      return { description: buildFallbackDescription(input), source: "fallback" };
    }

    return { description: text, source: "gemini" };
  } catch {
    return { description: buildFallbackDescription(input), source: "fallback" };
  }
}

const VALID_CATEGORIES = new Set([
  "mens-rings",
  "womens-rings",
  "earrings",
  "single-stone-earrings",
  "necklaces",
  "bracelets",
  "pendants",
  "pendant-sets",
  "mangalsutra",
  "mens",
  "womens",
  "kids",
]);

export type AnalyzedImageDraft = {
  name: string;
  category: string;
  metal: "YELLOW_GOLD" | "ROSE_GOLD" | "WHITE_GOLD";
  alt: string;
  description: string;
  keywords: string[];
};

function normalizeMetal(raw: unknown): "YELLOW_GOLD" | "ROSE_GOLD" | "WHITE_GOLD" {
  const value = String(raw ?? "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "_");
  if (value.includes("ROSE")) return "ROSE_GOLD";
  if (value.includes("WHITE") || value.includes("SILVER") || value.includes("PLATINUM")) {
    return "WHITE_GOLD";
  }
  return "YELLOW_GOLD";
}

function normalizeCategory(raw: unknown): string {
  const value = String(raw ?? "").trim().toLowerCase();
  if (VALID_CATEGORIES.has(value)) return value;
  if (value.includes("single") && value.includes("earring")) return "single-stone-earrings";
  if (value.includes("pendant") && value.includes("set")) return "pendant-sets";
  if (value.includes("pendant")) return "pendants";
  if (value.includes("earring")) return "earrings";
  if (value.includes("necklace")) return "necklaces";
  if (value.includes("bracelet")) return "bracelets";
  if (value.includes("mangalsutra")) return "mangalsutra";
  if (value.includes("men") && value.includes("ring")) return "mens-rings";
  if (value.includes("ring")) return "womens-rings";
  return "earrings";
}

function slugifyText(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function ensureUniqueNameAndSlug(
  rawName: string,
  excludeNames: string[] = [],
): Promise<{ name: string; slug: string }> {
  const existing = await prisma.product.findMany({
    select: { name: true, slug: true },
  });

  const usedNames = new Set(
    [...existing.map((p) => p.name), ...excludeNames].map((n) =>
      n.trim().toLowerCase(),
    ),
  );
  const usedSlugs = new Set(
    [
      ...existing.map((p) => p.slug),
      ...excludeNames.map((n) => slugifyText(n)),
    ].map((s) => s.trim().toLowerCase()),
  );

  const baseName = rawName.trim() || "Fine Gold Jewelry";
  const baseSlug = slugifyText(baseName) || "fine-gold-jewelry";

  if (!usedNames.has(baseName.toLowerCase()) && !usedSlugs.has(baseSlug)) {
    return { name: baseName, slug: baseSlug };
  }

  const prefixes = ["Signature", "Classic", "Luxe", "Heritage", "Artisan", "Aura"];
  for (const prefix of prefixes) {
    const candidateName = `${prefix} ${baseName}`;
    const candidateSlug = slugifyText(candidateName);
    if (
      !usedNames.has(candidateName.toLowerCase()) &&
      !usedSlugs.has(candidateSlug)
    ) {
      return { name: candidateName, slug: candidateSlug };
    }
  }

  for (let i = 2; i < 1000; i++) {
    const candidateName = `${baseName} ${i}`;
    const candidateSlug = `${baseSlug}-${i}`;
    if (
      !usedNames.has(candidateName.toLowerCase()) &&
      !usedSlugs.has(candidateSlug)
    ) {
      return { name: candidateName, slug: candidateSlug };
    }
  }

  const suffix = Date.now().toString().slice(-4);
  return { name: `${baseName} ${suffix}`, slug: `${baseSlug}-${suffix}` };
}

export async function analyzeProductImage(
  imageUrl: string,
  options?: { excludeNames?: string[] },
): Promise<AnalyzedImageDraft & { slug: string }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured on the backend.");
  }

  const imgResponse = await fetch(imageUrl.trim(), {
    signal: AbortSignal.timeout(10_000),
  });
  if (!imgResponse.ok) {
    throw new Error(`Could not fetch image (${imgResponse.status}).`);
  }

  const contentType =
    imgResponse.headers.get("content-type")?.split(";")[0]?.trim() || "image/jpeg";
  if (!contentType.startsWith("image/")) {
    throw new Error("URL did not return a valid image.");
  }

  const arrayBuffer = await imgResponse.arrayBuffer();
  const base64Data = Buffer.from(arrayBuffer).toString("base64");

  const existingProducts = await prisma.product.findMany({
    select: { name: true },
    take: 60,
    orderBy: { createdAt: "desc" },
  });
  const avoidNames = [
    ...existingProducts.map((p) => p.name),
    ...(options?.excludeNames ?? []),
  ].slice(0, 60);

  const prompt = [
    "Analyze this jewelry product photo for Amit Ornaments and return JSON only.",
    "Fields required:",
    '- "name": short, unique, elegant product title (3 to 6 words).',
    '- "category": pick the best match from ONLY: "mens-rings", "womens-rings", "earrings", "single-stone-earrings", "necklaces", "bracelets", "pendants", "pendant-sets", "mangalsutra", "mens", "womens", "kids".',
    '- "metal": analyze the visible metal color carefully and pick ONLY one of: "YELLOW_GOLD" (warm yellow gold), "ROSE_GOLD" (pinkish/coppery rose gold), or "WHITE_GOLD" (silver/white gold/platinum tone).',
    '- "alt": concise image alt text (6 to 12 words).',
    '- "description": unique 2 to 3 sentence luxury e-commerce description (40 to 65 words) describing visible design details, finish, and metal color.',
    '- "keywords": array of 4 to 6 short design keywords.',
    avoidNames.length > 0
      ? `Do NOT reuse any of these existing product names: ${avoidNames.join(", ")}.`
      : "",
  ]
    .filter(Boolean)
    .join("\n");

  const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const aiResponse = await fetch(geminiUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(20_000),
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: contentType,
                data: base64Data,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.75,
        maxOutputTokens: 500,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!aiResponse.ok) {
    const errText = await aiResponse.text().catch(() => "");
    throw new Error(`Gemini API error (${aiResponse.status}): ${errText.slice(0, 160)}`);
  }

  const json = (await aiResponse.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const rawText = json.candidates?.[0]?.content?.parts
    ?.map((p) => p.text ?? "")
    .join("")
    .trim();

  if (!rawText) {
    throw new Error("AI did not return a response.");
  }

  const cleaned = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();
  const parsed = JSON.parse(cleaned) as Record<string, unknown>;

  const unique = await ensureUniqueNameAndSlug(
    String(parsed.name ?? "Fine Gold Jewelry"),
    options?.excludeNames ?? [],
  );

  return {
    name: unique.name,
    slug: unique.slug,
    category: normalizeCategory(parsed.category),
    metal: normalizeMetal(parsed.metal),
    alt: String(parsed.alt ?? unique.name).trim(),
    description: String(parsed.description ?? "").trim(),
    keywords: Array.isArray(parsed.keywords)
      ? parsed.keywords.map((k) => String(k).trim()).filter(Boolean).slice(0, 6)
      : [],
  };
}
