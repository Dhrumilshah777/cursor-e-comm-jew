"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { IoRefreshOutline } from "react-icons/io5";
import {
  adminCategorySlugs,
  collectionSlugs,
  collections,
} from "@/data/collections";
import {
  calculatePriceBreakup,
  formatINR,
  type GoldPurity,
  type ProductMakingCharge,
} from "@/lib/pricing";
import {
  analyzeAdminProductImage,
  bulkImportAdminProducts,
  checkAdminProductAvailability,
  createAdminProduct,
  fetchAdminGoldRates,
  fetchAdminProductById,
  generateAdminProductDescription,
  updateAdminProduct,
  type AdminGoldRates,
  type AdminProduct,
  type AdminProductPayload,
  type BulkImportResult,
} from "@/lib/adminApi";

const METAL_OPTIONS = [
  { value: "YELLOW_GOLD", label: "Yellow Gold" },
  { value: "ROSE_GOLD", label: "Rose Gold" },
  { value: "WHITE_GOLD", label: "White Gold" },
] as const;

const PURITY_OPTIONS = [
  { value: "KT_9", label: "9KT" },
  { value: "KT_12", label: "12KT" },
  { value: "KT_14", label: "14KT" },
  { value: "KT_18", label: "18KT" },
  { value: "KT_22", label: "22KT" },
] as const;

function purityLabelToGold(code: string): GoldPurity {
  if (code === "KT_9") return "9kt";
  if (code === "KT_12") return "12kt";
  if (code === "KT_14") return "14kt";
  if (code === "KT_22") return "22kt";
  return "18kt";
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function emptyForm(presetCategory?: string | null): AdminProductPayload {
  const validPreset =
    presetCategory &&
    collectionSlugs.includes(presetCategory as (typeof collectionSlugs)[number])
      ? presetCategory
      : "mens-rings";
  return {
    slug: "",
    name: "",
    category: validPreset,
    image: "",
    alt: "",
    metal: "YELLOW_GOLD",
    purity: "KT_18",
    weightGrams: 0.5,
    grossWeightGrams: null,
    stoneWeightGrams: null,
    ringSize: "",
    description: "",
    gallery: [],
    makingChargeKind: "PERCENTAGE",
    makingChargeValue: 7,
    gstPercent: 3,
    stockCount: 1,
    lowStockThreshold: 2,
    bothMenAndWomen: false,
    isActive: true,
  };
}

function productToForm(product: AdminProduct): AdminProductPayload {
  return {
    slug: product.slug,
    name: product.name,
    category: product.category,
    image: product.image,
    alt: product.alt,
    metal: product.metalCode,
    purity: product.purityCode,
    weightGrams: product.weightGrams,
    grossWeightGrams: product.grossWeightGrams ?? null,
    stoneWeightGrams: product.stoneWeightGrams ?? null,
    sku: product.sku,
    ringSize: product.ringSize ?? "",
    description: product.description,
    gallery: product.gallery,
    makingChargeKind: "PERCENTAGE",
    makingChargeValue: product.makingChargeValue,
    gstPercent: product.gstPercent,
    stockCount: product.stockCount,
    lowStockThreshold: product.lowStockThreshold,
    bothMenAndWomen: product.bothMenAndWomen ?? false,
    isActive: product.isActive,
  };
}

function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="text-[10px] font-normal uppercase tracking-[0.16em] text-zinc-500">
        {label}
      </span>
      <div className="mt-1">{children}</div>
      {hint ? (
        <p className="mt-1 text-[10px] font-light text-zinc-500">{hint}</p>
      ) : null}
    </label>
  );
}

const inputClass =
  "w-full border border-zinc-300 bg-white px-3 py-2.5 text-base font-light text-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-400";

type DraftEntry = {
  key: string;
  form: AdminProductPayload;
  galleryText: string;
};

function createDraftEntry(presetCategory?: string | null): DraftEntry {
  return {
    key: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    form: emptyForm(presetCategory),
    galleryText: "",
  };
}

function ProductDraftEditor({
  entry,
  index,
  totalCount,
  mode,
  productId,
  goldRates,
  onChangeForm,
  onChangeGalleryText,
  onRemove,
  onError,
}: {
  entry: DraftEntry;
  index: number;
  totalCount: number;
  mode: "create" | "edit";
  productId?: string;
  goldRates: AdminGoldRates | null;
  onChangeForm: (updater: (prev: AdminProductPayload) => AdminProductPayload) => void;
  onChangeGalleryText: (value: string) => void;
  onRemove?: () => void;
  onError: (msg: string | null) => void;
}) {
  const { form, galleryText } = entry;
  const [generatingAi, setGeneratingAi] = useState(false);
  const [analyzingImage, setAnalyzingImage] = useState(false);
  const [changingNameSlug, setChangingNameSlug] = useState(false);
  const [aiKeywords, setAiKeywords] = useState<string[]>([]);
  const [availability, setAvailability] = useState<{
    nameTaken: boolean;
    slugTaken: boolean;
  }>({ nameTaken: false, slugTaken: false });
  const excludedNamesRef = useRef<string[]>([]);

  const update = <K extends keyof AdminProductPayload>(
    key: K,
    value: AdminProductPayload[K],
  ) => {
    onChangeForm((prev) => ({ ...prev, [key]: value }));
  };

  const makingCharge = useMemo<ProductMakingCharge>(
    () => ({
      type: form.makingChargeKind === "FIXED" ? "fixed" : "percentage",
      value: form.makingChargeValue,
    }),
    [form.makingChargeKind, form.makingChargeValue],
  );

  const pricePreview = useMemo(() => {
    try {
      if (form.fixedPriceRupees != null && form.fixedPriceRupees > 0) {
        return formatINR(form.fixedPriceRupees);
      }
      const purity = purityLabelToGold(form.purity);
      const pricePerGram = goldRates?.derivedRates[purity];
      const breakup = calculatePriceBreakup({
        netWeightGrams: form.weightGrams,
        purity,
        makingCharge,
        gstPercent: form.gstPercent,
        ...(pricePerGram ? { pricePerGram } : {}),
      });
      return formatINR(breakup.total);
    } catch {
      return "—";
    }
  }, [form.weightGrams, form.purity, form.gstPercent, form.fixedPriceRupees, makingCharge, goldRates]);

  useEffect(() => {
    const name = form.name.trim();
    const slug = form.slug.trim();
    if (!name && !slug) {
      setAvailability({ nameTaken: false, slugTaken: false });
      return;
    }
    const timer = window.setTimeout(() => {
      checkAdminProductAvailability({
        name: name || undefined,
        slug: slug || undefined,
        excludeId: mode === "edit" ? productId : undefined,
      })
        .then(setAvailability)
        .catch(() => {});
    }, 350);
    return () => window.clearTimeout(timer);
  }, [form.name, form.slug, mode, productId]);

  const handleAnalyzeImage = async () => {
    const url = form.image.trim();
    if (!url) return;
    onError(null);
    setAnalyzingImage(true);
    try {
      const draft = await analyzeAdminProductImage(url, excludedNamesRef.current);
      if (draft.name) {
        excludedNamesRef.current = [...excludedNamesRef.current, draft.name];
      }
      onChangeForm((prev) => ({
        ...prev,
        name: draft.name || prev.name,
        slug: draft.slug || (draft.name ? slugify(draft.name) : prev.slug),
        category: draft.category || prev.category,
        metal: draft.metal || prev.metal,
        alt: draft.alt || prev.alt,
        description: draft.description || prev.description,
      }));
      setAiKeywords(draft.keywords ?? []);
    } catch (err) {
      onError(
        err instanceof Error ? err.message : "Failed to analyze image with AI",
      );
    } finally {
      setAnalyzingImage(false);
    }
  };

  const handleChangeNameAndSlug = async () => {
    const url = form.image.trim();
    if (!url) {
      onError("Enter Main image URL first to generate a new name & slug.");
      return;
    }
    onError(null);
    setChangingNameSlug(true);
    if (form.name.trim() && !excludedNamesRef.current.includes(form.name.trim())) {
      excludedNamesRef.current = [...excludedNamesRef.current, form.name.trim()];
    }
    try {
      const draft = await analyzeAdminProductImage(url, excludedNamesRef.current);
      if (draft.name) {
        excludedNamesRef.current = [...excludedNamesRef.current, draft.name];
      }
      onChangeForm((prev) => ({
        ...prev,
        name: draft.name || prev.name,
        slug: draft.slug || (draft.name ? slugify(draft.name) : prev.slug),
      }));
    } catch (err) {
      onError(
        err instanceof Error ? err.message : "Failed to change name & slug",
      );
    } finally {
      setChangingNameSlug(false);
    }
  };

  const handleGenerateDescription = async () => {
    if (!form.image.trim() || !form.name.trim()) {
      onError("Enter Product name and Main image URL first to generate with AI.");
      return;
    }
    onError(null);
    setGeneratingAi(true);
    try {
      const result = await generateAdminProductDescription({
        imageUrl: form.image.trim(),
        name: form.name.trim(),
        category: form.category,
        metal: form.metal,
        purity: purityLabelToGold(form.purity),
        weightGrams: form.weightGrams,
      });
      update("description", result.description);
    } catch (err) {
      onError(
        err instanceof Error ? err.message : "Failed to generate description",
      );
    } finally {
      setGeneratingAi(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {totalCount > 1 ? (
            <span className="border border-zinc-900 bg-zinc-900 px-2.5 py-1 text-[10px] font-normal uppercase tracking-[0.16em] text-white">
              Product #{index + 1}
            </span>
          ) : null}
          {onRemove ? (
            <button
              type="button"
              onClick={onRemove}
              className="cursor-pointer text-[10px] uppercase tracking-[0.16em] text-red-700 hover:text-red-900"
            >
              Remove
            </button>
          ) : null}
        </div>
        <p className="text-[10px] uppercase tracking-[0.16em] text-zinc-500">
          Live price preview: <span className="text-zinc-900">{pricePreview}</span>
        </p>
      </div>

      <section className="border border-zinc-200 bg-white p-6 space-y-5">
        <h2 className="text-[11px] font-normal uppercase tracking-[0.2em] text-zinc-900">
          Basics
        </h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="block text-[10px] font-normal uppercase tracking-[0.18em] text-zinc-500">
                Product name
              </span>
              <button
                type="button"
                disabled={changingNameSlug || !form.image.trim()}
                onClick={handleChangeNameAndSlug}
                title="Change Name & Slug using AI"
                className="inline-flex cursor-pointer items-center gap-1 border border-zinc-300 px-2 py-0.5 text-[10px] font-light uppercase tracking-[0.14em] text-zinc-700 transition hover:border-zinc-900 hover:text-zinc-950 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <IoRefreshOutline
                  className={`text-xs ${changingNameSlug ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                {changingNameSlug ? "Changing…" : "Change Name & Slug"}
              </button>
            </div>
            <input
              className={inputClass}
              value={form.name}
              onChange={(e) => {
                update("name", e.target.value);
                if (mode === "create" && !form.slug) {
                  update("slug", slugify(e.target.value));
                }
              }}
              required
            />
            {availability.nameTaken ? (
              <p className="text-[11px] font-light text-red-600">
                This product name is already used.
              </p>
            ) : null}
          </div>
          <Field label="URL slug" hint="Used in /products/your-slug">
            <input
              className={inputClass}
              value={form.slug}
              onChange={(e) => update("slug", slugify(e.target.value))}
              required
            />
            {availability.slugTaken ? (
              <span className="mt-1 block text-[11px] font-light text-red-600">
                This slug is already used in the database.
              </span>
            ) : null}
          </Field>
          {mode === "edit" ? (
            <Field label="SKU">
              <input className={inputClass} value={form.sku ?? ""} readOnly />
            </Field>
          ) : (
            <p className="text-sm font-light text-zinc-600 sm:col-span-2">
              SKU will be generated automatically when you save (e.g. AO-21-3481).
            </p>
          )}
          <Field label="Category">
            <select
              className={inputClass}
              value={form.category}
              onChange={(e) => update("category", e.target.value)}
            >
              {form.category === "rings" ? (
                <option value="rings">{collections.rings.name} (legacy)</option>
              ) : null}
              {adminCategorySlugs.map((slug) => (
                <option key={slug} value={slug}>
                  {collections[slug].name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Active on store">
            <select
              className={inputClass}
              value={form.isActive ? "true" : "false"}
              onChange={(e) => update("isActive", e.target.value === "true")}
            >
              <option value="true">Active</option>
              <option value="false">Inactive (hidden)</option>
            </select>
          </Field>
          <div className="sm:col-span-2 flex items-center justify-between gap-4 border border-zinc-200 bg-zinc-50/70 px-4 py-3">
            <div>
              <p className="text-[10px] font-normal uppercase tracking-[0.18em] text-zinc-800">
                Both Men and Women
              </p>
              <p className="mt-0.5 text-[11px] font-light text-zinc-500">
                When on, this product automatically appears in both Men&apos;s and Women&apos;s collections.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(form.bothMenAndWomen)}
              onClick={() => update("bothMenAndWomen", !form.bothMenAndWomen)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                form.bothMenAndWomen ? "bg-zinc-900" : "bg-zinc-300"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  form.bothMenAndWomen ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
        </div>
      </section>

      <section className="border border-zinc-200 bg-white p-6 space-y-5">
        <h2 className="text-[11px] font-normal uppercase tracking-[0.2em] text-zinc-900">
          Media &amp; copy
        </h2>
        <div className="space-y-2.5">
          <Field label="Main image URL">
            <input
              className={inputClass}
              value={form.image}
              onChange={(e) => update("image", e.target.value)}
              placeholder="https://ik.imagekit.io/..."
              required
            />
          </Field>
          <div className="flex flex-wrap items-center justify-between gap-3 border border-zinc-200 bg-zinc-50/70 px-3 py-2.5">
            <div className="flex items-center gap-3">
              {form.image.trim() ? (
                <img
                  src={form.image.trim()}
                  alt={form.alt || "Preview"}
                  className="h-12 w-12 border border-zinc-200 bg-[#F9F2F3] object-cover"
                />
              ) : null}
              <p className="text-[11px] font-light text-zinc-600">
                {form.image.trim()
                  ? "Auto-fill Name, Category, Metal Color, Alt Text & Description from this photo"
                  : "Paste a URL in Main image URL above to analyze with AI"}
              </p>
            </div>
            <button
              type="button"
              disabled={analyzingImage || !form.image.trim()}
              onClick={handleAnalyzeImage}
              className="cursor-pointer border border-zinc-900 bg-zinc-900 px-4 py-2 text-[10px] font-light uppercase tracking-[0.16em] text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {analyzingImage ? "Analyzing…" : "Analyze Image with AI"}
            </button>
          </div>
          {aiKeywords.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] uppercase tracking-[0.16em] text-zinc-500">
                Design keywords:
              </span>
              {aiKeywords.map((kw) => (
                <span
                  key={kw}
                  className="border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-light text-zinc-700"
                >
                  {kw}
                </span>
              ))}
            </div>
          ) : null}
        </div>
        <Field label="Image alt text">
          <input
            className={inputClass}
            value={form.alt}
            onChange={(e) => update("alt", e.target.value)}
            required
          />
        </Field>
        <Field
          label="Extra gallery URLs"
          hint="One URL per line (main image is always included)"
        >
          <textarea
            className={`${inputClass} min-h-[100px]`}
            value={galleryText}
            onChange={(e) => onChangeGalleryText(e.target.value)}
          />
        </Field>
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="block text-[10px] font-normal uppercase tracking-[0.18em] text-zinc-500">
              Description (optional — auto-generated from image if blank)
            </span>
            <button
              type="button"
              disabled={generatingAi || !form.image.trim() || !form.name.trim()}
              onClick={handleGenerateDescription}
              className="cursor-pointer border border-zinc-900 px-3 py-1 text-[10px] font-light uppercase tracking-[0.16em] text-zinc-900 transition hover:bg-zinc-900 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              {generatingAi ? "Generating…" : "Generate with AI"}
            </button>
          </div>
          <textarea
            className={`${inputClass} min-h-[140px]`}
            value={form.description}
            onChange={(e) => update("description", e.target.value)}
          />
        </div>
      </section>

      <section className="border border-zinc-200 bg-white p-6 space-y-5">
        <h2 className="text-[11px] font-normal uppercase tracking-[0.2em] text-zinc-900">
          Pricing &amp; metal
        </h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Metal">
            <select
              className={inputClass}
              value={form.metal}
              onChange={(e) => update("metal", e.target.value)}
            >
              {METAL_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Purity">
            <select
              className={inputClass}
              value={form.purity}
              onChange={(e) => update("purity", e.target.value)}
            >
              {PURITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Gross weight (grams)" hint="Optional total weight">
            <input
              type="number"
              step="0.001"
              min="0"
              className={inputClass}
              value={form.grossWeightGrams ?? ""}
              onChange={(e) => {
                const raw = e.target.value;
                const gross = raw === "" ? null : Number(raw);
                onChangeForm((prev) => {
                  const stone = prev.stoneWeightGrams ?? 0;
                  const nextNet =
                    gross !== null && !Number.isNaN(gross) && gross > 0
                      ? Number(Math.max(0.01, gross - stone).toFixed(3))
                      : prev.weightGrams;
                  return {
                    ...prev,
                    grossWeightGrams: gross,
                    weightGrams: nextNet,
                  };
                });
              }}
              placeholder="e.g. 5.50"
            />
          </Field>
          <Field label="Stone weight (grams)" hint="Auto-subtracts from Gross weight">
            <input
              type="number"
              step="0.001"
              min="0"
              className={inputClass}
              value={form.stoneWeightGrams ?? ""}
              onChange={(e) => {
                const raw = e.target.value;
                const stone = raw === "" ? null : Number(raw);
                onChangeForm((prev) => {
                  const gross = prev.grossWeightGrams;
                  const nextNet =
                    gross !== null &&
                    gross !== undefined &&
                    !Number.isNaN(gross) &&
                    gross > 0
                      ? Number(
                          Math.max(0.01, gross - (stone ?? 0)).toFixed(3),
                        )
                      : prev.weightGrams;
                  return {
                    ...prev,
                    stoneWeightGrams: stone,
                    weightGrams: nextNet,
                  };
                });
              }}
              placeholder="e.g. 0.80"
            />
          </Field>
          <Field
            label="Net weight (grams)"
            hint="Gross weight − Stone weight (used for gold pricing)"
          >
            <input
              type="number"
              step="0.001"
              min="0.01"
              className={inputClass}
              value={form.weightGrams}
              onChange={(e) => update("weightGrams", Number(e.target.value))}
              required
            />
          </Field>
          <Field label="GST %">
            <input
              type="number"
              min="0"
              max="28"
              className={inputClass}
              value={form.gstPercent}
              onChange={(e) => update("gstPercent", Number(e.target.value))}
            />
          </Field>
          <Field label="Making charge (%)">
            <input
              type="number"
              step="0.01"
              min="0"
              className={inputClass}
              value={form.makingChargeValue}
              onChange={(e) =>
                update("makingChargeValue", Number(e.target.value))
              }
            />
          </Field>
          {form.category === "rings" ? (
            <Field label="Ring size">
              <input
                className={inputClass}
                value={form.ringSize ?? ""}
                onChange={(e) => update("ringSize", e.target.value)}
                placeholder="e.g. 10"
              />
            </Field>
          ) : null}
        </div>
      </section>

      <section className="border border-zinc-200 bg-white p-6 space-y-5">
        <h2 className="text-[11px] font-normal uppercase tracking-[0.2em] text-zinc-900">
          Inventory
        </h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            label="Stock on hand"
            hint="Units currently in stock. 0 will mark the product as Sold out on the storefront."
          >
            <input
              type="number"
              min="0"
              step="1"
              className={inputClass}
              value={form.stockCount}
              onChange={(e) =>
                update(
                  "stockCount",
                  Math.max(0, Math.floor(Number(e.target.value) || 0)),
                )
              }
            />
          </Field>
          <Field
            label="Low-stock warning at"
            hint="When stock falls to or below this number, the admin dashboard highlights it as low."
          >
            <input
              type="number"
              min="0"
              step="1"
              className={inputClass}
              value={form.lowStockThreshold}
              onChange={(e) =>
                update(
                  "lowStockThreshold",
                  Math.max(0, Math.floor(Number(e.target.value) || 0)),
                )
              }
            />
          </Field>
        </div>
      </section>
    </div>
  );
}

export default function AdminProductForm({
  productId,
  mode,
}: {
  productId?: string;
  mode: "create" | "edit";
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const presetCategory = searchParams.get("category");

  const [drafts, setDrafts] = useState<DraftEntry[]>(() => [
    createDraftEntry(presetCategory),
  ]);
  const [loading, setLoading] = useState(mode === "edit");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bulkResult, setBulkResult] = useState<BulkImportResult | null>(null);
  const [goldRates, setGoldRates] = useState<AdminGoldRates | null>(null);

  useEffect(() => {
    fetchAdminGoldRates()
      .then(setGoldRates)
      .catch(() => setGoldRates(null));
  }, []);

  useEffect(() => {
    if (mode !== "edit" || !productId) return;
    setLoading(true);
    fetchAdminProductById(productId)
      .then((product) => {
        setDrafts([
          {
            key: product.id,
            form: productToForm(product),
            galleryText: product.gallery
              .filter((url) => url !== product.image)
              .join("\n"),
          },
        ]);
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Failed to load product"),
      )
      .finally(() => setLoading(false));
  }, [mode, productId]);

  const buildPayload = (entry: DraftEntry): AdminProductPayload => {
    const extraGallery = entry.galleryText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    const gallery = [
      entry.form.image.trim(),
      ...extraGallery.filter((u) => u !== entry.form.image.trim()),
    ].filter(Boolean);

    return {
      ...entry.form,
      slug: entry.form.slug || slugify(entry.form.name),
      gallery,
      ringSize: entry.form.ringSize?.trim() || null,
    };
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setBulkResult(null);

    try {
      if (mode === "edit" && productId) {
        await updateAdminProduct(productId, buildPayload(drafts[0]!));
        router.push("/admin/products");
        router.refresh();
        return;
      }

      if (drafts.length === 1) {
        await createAdminProduct(buildPayload(drafts[0]!));
        router.push("/admin/products");
        router.refresh();
        return;
      }

      const result = await bulkImportAdminProducts(drafts.map(buildPayload));
      if (result.failed === 0 && result.skipped === 0) {
        router.push("/admin/products");
        router.refresh();
        return;
      }
      setBulkResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save product");
    } finally {
      setSaving(false);
    }
  };

  const handleAddAnother = () => {
    setDrafts((prev) => [...prev, createDraftEntry(presetCategory)]);
  };

  if (loading) {
    return <p className="text-sm font-light text-zinc-500">Loading product…</p>;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div>
        <Link
          href="/admin/products"
          className="text-[10px] font-light uppercase tracking-[0.16em] text-zinc-500 hover:text-zinc-900"
        >
          ← All products
        </Link>
      </div>

      <div className="space-y-12">
        {drafts.map((entry, idx) => (
          <div
            key={entry.key}
            className={
              idx > 0 ? "border-t border-zinc-200 pt-8" : undefined
            }
          >
            <ProductDraftEditor
              entry={entry}
              index={idx}
              totalCount={drafts.length}
              mode={mode}
              productId={productId}
              goldRates={goldRates}
              onChangeForm={(updater) =>
                setDrafts((prev) =>
                  prev.map((item) =>
                    item.key === entry.key
                      ? { ...item, form: updater(item.form) }
                      : item,
                  ),
                )
              }
              onChangeGalleryText={(value) =>
                setDrafts((prev) =>
                  prev.map((item) =>
                    item.key === entry.key
                      ? { ...item, galleryText: value }
                      : item,
                  ),
                )
              }
              onRemove={
                mode === "create" && drafts.length > 1
                  ? () =>
                      setDrafts((prev) =>
                        prev.filter((item) => item.key !== entry.key),
                      )
                  : undefined
              }
              onError={setError}
            />
          </div>
        ))}
      </div>

      {error ? <p className="text-sm font-light text-red-700">{error}</p> : null}

      {bulkResult ? (
        <div className="border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm font-light text-zinc-800 space-y-2">
          <p>
            Saved <strong>{bulkResult.created}</strong> products,{" "}
            <strong>{bulkResult.skipped}</strong> skipped (duplicate slug),{" "}
            <strong>{bulkResult.failed}</strong> failed.
          </p>
          {bulkResult.skippedItems.length > 0 ? (
            <ul className="list-disc pl-5 text-xs text-amber-800">
              {bulkResult.skippedItems.map((item, i) => (
                <li key={i}>
                  {item.name}: {item.reason}
                </li>
              ))}
            </ul>
          ) : null}
          {bulkResult.errors.length > 0 ? (
            <ul className="list-disc pl-5 text-xs text-red-700">
              {bulkResult.errors.map((e, i) => (
                <li key={i}>{e.message}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-3">
        {mode === "create" ? (
          <button
            type="button"
            onClick={handleAddAnother}
            className="cursor-pointer border border-zinc-900 bg-white px-6 py-3 text-[10px] font-light uppercase tracking-[0.18em] text-zinc-900 hover:bg-zinc-50"
          >
            + Add another product
          </button>
        ) : null}
        <button
          type="submit"
          disabled={saving}
          className="cursor-pointer border border-zinc-900 bg-zinc-900 px-6 py-3 text-[10px] font-light uppercase tracking-[0.18em] text-white hover:bg-zinc-800 disabled:opacity-50"
        >
          {saving
            ? "Saving…"
            : mode === "create"
              ? drafts.length > 1
                ? `Create all products (${drafts.length})`
                : "Create product"
              : "Save changes"}
        </button>
        <Link
          href="/admin/products"
          className="inline-flex items-center border border-zinc-300 px-6 py-3 text-[10px] font-light uppercase tracking-[0.18em] text-zinc-700 hover:bg-zinc-50"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
