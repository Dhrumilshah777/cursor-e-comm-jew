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
