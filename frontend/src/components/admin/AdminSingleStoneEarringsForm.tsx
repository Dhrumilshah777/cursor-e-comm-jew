"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  createAdminProduct,
  fetchAdminProducts,
  type AdminProduct,
} from "@/lib/adminApi";

const PURITY_OPTIONS = [
  { value: "KT_9", label: "9KT" },
  { value: "KT_12", label: "12KT" },
  { value: "KT_14", label: "14KT" },
  { value: "KT_18", label: "18KT" },
];

const inputClass =
  "w-full border border-zinc-300 bg-white px-3 py-2.5 text-base font-light text-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-400";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function AdminSingleStoneEarringsForm() {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [sku, setSku] = useState("");
  const [purity, setPurity] = useState("KT_14");
  const [price, setPrice] = useState("1500");
  const [bothMenAndWomen, setBothMenAndWomen] = useState(true);
  const [image, setImage] = useState("");
  const [galleryText, setGalleryText] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [items, setItems] = useState<AdminProduct[]>([]);
  const [loadingList, setLoadingList] = useState(true);

  const loadList = useCallback(async () => {
    setLoadingList(true);
    try {
      setItems(await fetchAdminProducts("single-stone-earrings"));
    } catch {
      setItems([]);
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    loadList();
  }, [loadList]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const parsedPrice = Number(price);
    if (Number.isNaN(parsedPrice) || parsedPrice < 1500) {
      setError("Price must not be below ₹1,500.");
      return;
    }

    if (!name.trim() || !slug.trim() || !image.trim()) {
      setError("Name, Slug, and Main Image URL are required.");
      return;
    }

    setSaving(true);
    try {
      const extraGallery = galleryText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      const gallery = [
        image.trim(),
        ...extraGallery.filter((u) => u !== image.trim()),
      ];

      const created = await createAdminProduct({
        name: name.trim(),
        slug: slug.trim(),
        sku: sku.trim() || undefined,
        category: "single-stone-earrings",
        metal: "YELLOW_GOLD",
        purity,
        weightGrams: 1,
        fixedPriceRupees: parsedPrice,
        makingChargeKind: "PERCENTAGE",
        makingChargeValue: 0,
        gstPercent: 3,
        stockCount: 10,
        lowStockThreshold: 2,
        bothMenAndWomen,
        isActive: true,
        image: image.trim(),
        alt: name.trim(),
        gallery,
        description: `${name.trim()} — Single stone earring crafted in ${purity.replace("KT_", "")}KT gold.`,
      });

      setSuccess(`Created "${created.name}" (${created.sku}) at ${created.price}.`);
      setName("");
      setSlug("");
      setSku("");
      setPurity("KT_14");
      setPrice("1500");
      setBothMenAndWomen(true);
      setImage("");
      setGalleryText("");
      await loadList();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create product");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleSubmit}
        className="space-y-6 border border-zinc-200 bg-white p-6"
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="block text-[10px] font-normal uppercase tracking-[0.18em] text-zinc-500">
              Name *
            </span>
            <input
              className={inputClass}
              value={name}
              onChange={(e) => {
                const next = e.target.value;
                setName(next);
                if (!slug || slug === slugify(name)) {
                  setSlug(slugify(next));
                }
              }}
              placeholder="e.g. Classic Solitaire Stud"
              required
            />
          </label>

          <label className="block space-y-1.5">
            <span className="block text-[10px] font-normal uppercase tracking-[0.18em] text-zinc-500">
              Slug *
            </span>
            <input
              className={inputClass}
              value={slug}
              onChange={(e) => setSlug(slugify(e.target.value))}
              placeholder="classic-solitaire-stud"
              required
            />
          </label>

          <label className="block space-y-1.5">
            <span className="block text-[10px] font-normal uppercase tracking-[0.18em] text-zinc-500">
              SKU (optional)
            </span>
            <input
              className={inputClass}
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="Auto-generated if left blank"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="block text-[10px] font-normal uppercase tracking-[0.18em] text-zinc-500">
              Metal Purity *
            </span>
            <select
              className={inputClass}
              value={purity}
              onChange={(e) => setPurity(e.target.value)}
            >
              {PURITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="block text-[10px] font-normal uppercase tracking-[0.18em] text-zinc-500">
              Fixed Price (₹) *
            </span>
            <input
              type="number"
              min={1500}
              step="1"
              className={inputClass}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
            />
            <span className="block text-[11px] font-light text-zinc-500">
              Minimum price: ₹1,500
            </span>
          </label>

          <div className="flex items-center justify-between gap-4 border border-zinc-200 bg-zinc-50/70 px-4 py-3">
            <div>
              <p className="text-[10px] font-normal uppercase tracking-[0.18em] text-zinc-800">
                Both Men and Women
              </p>
              <p className="mt-0.5 text-[11px] font-light text-zinc-500">
                Active by default — shows in both Men&apos;s and Women&apos;s collections.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={bothMenAndWomen}
              onClick={() => setBothMenAndWomen((prev) => !prev)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                bothMenAndWomen ? "bg-zinc-900" : "bg-zinc-300"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  bothMenAndWomen ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>

          <label className="block space-y-1.5 sm:col-span-2">
            <span className="block text-[10px] font-normal uppercase tracking-[0.18em] text-zinc-500">
              Main Image URL *
            </span>
            <input
              className={inputClass}
              value={image}
              onChange={(e) => setImage(e.target.value)}
              placeholder="https://ik.imagekit.io/..."
              required
            />
          </label>

          <label className="block space-y-1.5 sm:col-span-2">
            <span className="block text-[10px] font-normal uppercase tracking-[0.18em] text-zinc-500">
              Extra Gallery Image URLs (optional, one per line)
            </span>
            <textarea
              className={`${inputClass} min-h-[90px]`}
              value={galleryText}
              onChange={(e) => setGalleryText(e.target.value)}
              placeholder="https://ik.imagekit.io/..."
            />
          </label>
        </div>

        {error ? <p className="text-sm font-light text-red-700">{error}</p> : null}
        {success ? (
          <p className="text-sm font-light text-emerald-700">{success}</p>
        ) : null}

        <button
          type="submit"
          disabled={saving}
          className="cursor-pointer border border-zinc-900 bg-zinc-900 px-6 py-3 text-[10px] font-light uppercase tracking-[0.18em] text-white hover:bg-zinc-800 disabled:opacity-50"
        >
          {saving ? "Saving…" : "Add Single Stone Earring"}
        </button>
      </form>

      <section className="border border-zinc-200 bg-white">
        <div className="border-b border-zinc-100 px-5 py-4">
          <h2 className="text-[11px] font-normal uppercase tracking-[0.2em] text-zinc-900">
            Single Stone Earrings ({items.length})
          </h2>
        </div>
        {loadingList ? (
          <p className="px-5 py-4 text-sm font-light text-zinc-500">Loading…</p>
        ) : items.length === 0 ? (
          <p className="px-5 py-6 text-sm font-light text-zinc-500">
            No single stone earrings added yet.
          </p>
        ) : (
          <ul className="divide-y divide-zinc-100">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 text-sm font-light"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={item.image}
                    alt={item.alt}
                    className="h-11 w-11 border border-zinc-200 object-cover bg-zinc-100"
                  />
                  <div>
                    <p className="text-zinc-900">{item.name}</p>
                    <p className="text-xs text-zinc-500">
                      {item.sku} · {item.purity.toUpperCase()} · {item.price} ·{" "}
                      {item.bothMenAndWomen ? "Men & Women" : "Single collection"}
                    </p>
                  </div>
                </div>
                <Link
                  href={`/admin/products/${item.id}/edit`}
                  className="text-[10px] uppercase tracking-[0.16em] text-zinc-700 underline-offset-4 hover:underline"
                >
                  Edit
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
