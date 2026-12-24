"use client";

import { useCallback, useEffect, useState } from "react";
import { collections, collectionSlugs } from "@/data/collections";
import {
  createAdminHomepageFeature,
  deleteAdminHomepageFeature,
  fetchAdminHomepageFeatures,
  reorderAdminHomepageFeatures,
  updateAdminHomepageFeature,
  type AdminHomepageFeature,
  type HomepageSectionCode,
} from "@/lib/adminApi";

type SectionMeta = {
  code: HomepageSectionCode;
  title: string;
  description: string;
  mode: "card_with_category" | "video" | "promo_split" | "image_card" | "banner";
  labelPlaceholder?: string;
  linkPlaceholder?: string;
};

const SECTIONS: SectionMeta[] = [
  {
    code: "HERO_BANNER",
    title: "Hero Banner",
    description: "Top homepage banner slides. Paste desktop and optional mobile image URLs.",
    mode: "banner",
    labelPlaceholder: "Luxury Gold Jewellery.",
    linkPlaceholder: "/collections",
  },
  {
    code: "SHOP_BY_CATEGORY",
    title: "Shop By Category",
    description: "Category cards (Pendants, Bracelets, Rings, Earrings, Mangalsutra, Chains).",
    mode: "image_card",
    labelPlaceholder: "Pendants",
    linkPlaceholder: "/collections/pendants",
  },
  {
    code: "TOP_STYLES",
    title: "Top Styles",
    description: "Filter by category and add image URLs for the Top Styles carousel.",
    mode: "card_with_category",
    labelPlaceholder: "Solitaire Ring",
    linkPlaceholder: "/collections/rings",
  },
  {
    code: "PROMO_BANNER",
    title: "Promo Banner (Peak Detailing)",
    description: "Full-width promotional poster below Top Styles.",
    mode: "banner",
    labelPlaceholder: "The Art of Peak Detailing",
    linkPlaceholder: "/collections",
  },
  {
    code: "SHOP_BY_RECIPIENT",
    title: "The Art of Gifting",
    description: "Gifting cards (e.g. Gifts for her, Gifts for him).",
    mode: "image_card",
    labelPlaceholder: "Gifts for her",
    linkPlaceholder: "/collections/gifts-for-her",
  },
  {
    code: "NEW_ARRIVALS",
    title: "New Arrivals",
    description: "Filter by category and add image URLs for the New Arrivals carousel.",
    mode: "card_with_category",
    labelPlaceholder: "New Arrival Piece",
    linkPlaceholder: "/new-arrivals",
  },
  {
    code: "PROMO_SPLIT",
    title: "50% Video & 50% Photo Showcase",
    description:
      "Left 50% video and right 50% photo below New Arrivals. The first item is shown on the homepage.",
    mode: "promo_split",
    labelPlaceholder: "Signature Earrings",
    linkPlaceholder: "/collections/earrings",
  },
  {
    code: "AUDIENCE_COLLECTIONS",
    title: "The Collections Edit",
    description: "Collection cards for Men's, Women's, and Kids collections.",
    mode: "image_card",
    labelPlaceholder: "Men's Collection",
    linkPlaceholder: "/collections/mens",
  },
  {
    code: "ELEGANCE_IN_MOTION",
    title: "Elegance in Motion",
    description: "Up to 4 vertical videos with optional captions and links.",
    mode: "video",
    labelPlaceholder: "Reel caption",
    linkPlaceholder: "/products/slug",
  },
];

function SectionBlock({
  section,
  features,
  onRefresh,
}: {
  section: SectionMeta;
  features: AdminHomepageFeature[];
  onRefresh: () => Promise<void>;
}) {
  const [categoryFilter, setCategoryFilter] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [posterUrl, setPosterUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sectionFeatures = features
    .filter((f) => f.section === section.code)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const resetForm = () => {
    setEditingId(null);
    setCategoryFilter("");
    setVideoUrl("");
    setPosterUrl("");
    setCaption("");
    setLinkUrl("");
    setError(null);
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const resolvedLink =
        linkUrl.trim() ||
        (section.mode === "card_with_category" && categoryFilter
          ? `/collections/${categoryFilter}`
          : "");
      const resolvedVideoField =
        section.mode === "card_with_category"
          ? categoryFilter.trim()
          : videoUrl.trim();

      if (editingId) {
        await updateAdminHomepageFeature(editingId, {
          videoUrl: resolvedVideoField || null,
          posterUrl: posterUrl.trim() || null,
          caption: caption.trim() || null,
          linkUrl: resolvedLink || null,
        });
      } else {
        await createAdminHomepageFeature({
          section: section.code,
          videoUrl: resolvedVideoField || undefined,
          posterUrl: posterUrl.trim() || undefined,
          caption: caption.trim() || undefined,
          linkUrl: resolvedLink || undefined,
        });
      }
      resetForm();
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save item");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (feature: AdminHomepageFeature) => {
    setEditingId(feature.id);
    if (section.mode === "card_with_category") {
      setCategoryFilter(feature.videoUrl ?? "");
      setVideoUrl("");
    } else {
      setVideoUrl(feature.videoUrl ?? "");
    }
    setPosterUrl(feature.posterUrl ?? "");
    setCaption(feature.caption ?? "");
    setLinkUrl(feature.linkUrl ?? "");
    setError(null);
  };

  const handleRemove = async (id: string) => {
    if (!window.confirm("Remove this item from the homepage section?")) return;
    await deleteAdminHomepageFeature(id);
    if (editingId === id) resetForm();
    await onRefresh();
  };

  const move = async (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= sectionFeatures.length) return;
    const ordered = [...sectionFeatures];
    const [item] = ordered.splice(index, 1);
    ordered.splice(nextIndex, 0, item!);
    await reorderAdminHomepageFeatures(
      section.code,
      ordered.map((f) => f.id),
    );
    await onRefresh();
  };

  const canSubmit =
    section.mode === "video"
      ? Boolean(videoUrl.trim()) && (Boolean(editingId) || sectionFeatures.length < 4)
      : section.mode === "promo_split"
        ? Boolean(videoUrl.trim() || posterUrl.trim())
        : Boolean(posterUrl.trim());

  const submitLabel = editingId
    ? "Save changes"
    : section.mode === "video"
      ? `Add video (${sectionFeatures.length}/4)`
      : section.mode === "promo_split"
        ? "Save 50%-50% showcase"
        : "Add to section";

  return (
    <section className="border border-zinc-200 bg-white">
      <div className="border-b border-zinc-100 px-5 py-4">
        <h3 className="text-[11px] font-normal uppercase tracking-[0.2em] text-zinc-900">
          {section.title}
        </h3>
        <p className="mt-1 text-sm font-light text-zinc-600">{section.description}</p>
      </div>

      <div className="space-y-4 px-5 py-4">
        <div className="grid gap-3 sm:grid-cols-2">
          {section.mode === "card_with_category" ? (
            <label className="block">
              <span className="text-[10px] uppercase tracking-[0.16em] text-zinc-500">
                Category filter
              </span>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="mt-1 w-full border border-zinc-300 bg-white px-3 py-2 text-base font-light"
              >
                <option value="">All categories</option>
                {collectionSlugs.map((slug) => (
                  <option key={slug} value={slug}>
                    {collections[slug].name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          {section.mode === "video" || section.mode === "promo_split" ? (
            <label className="block sm:col-span-2">
              <span className="text-[10px] uppercase tracking-[0.16em] text-zinc-500">
                {section.mode === "promo_split" ? "Left 50% Video URL" : "Video URL *"}
              </span>
              <input
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://ik.imagekit.io/...mp4"
                className="mt-1 w-full border border-zinc-300 px-3 py-2 text-base font-light"
              />
            </label>
          ) : null}

          <label
            className={`block ${
              section.mode === "image_card" || section.mode === "banner"
                ? "sm:col-span-2"
                : ""
            }`}
          >
            <span className="text-[10px] uppercase tracking-[0.16em] text-zinc-500">
              {section.mode === "video"
                ? "Poster image URL"
                : section.mode === "promo_split"
                  ? "Right 50% Photo URL"
                  : section.mode === "banner"
                    ? "Desktop Image URL *"
                    : "Image URL *"}
            </span>
            <input
              value={posterUrl}
              onChange={(e) => setPosterUrl(e.target.value)}
              placeholder="https://ik.imagekit.io/..."
              className="mt-1 w-full border border-zinc-300 px-3 py-2 text-base font-light"
            />
          </label>

          {section.mode === "banner" ? (
            <label className="block sm:col-span-2">
              <span className="text-[10px] uppercase tracking-[0.16em] text-zinc-500">
                Mobile Image URL (optional)
              </span>
              <input
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://ik.imagekit.io/... (falls back to desktop image)"
                className="mt-1 w-full border border-zinc-300 px-3 py-2 text-base font-light"
              />
            </label>
          ) : null}

          <label className="block">
            <span className="text-[10px] uppercase tracking-[0.16em] text-zinc-500">
              {section.mode === "video"
                ? "Caption"
                : section.mode === "promo_split"
                  ? "Right Photo Label"
                  : "Title / Label"}
            </span>
            <input
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder={section.labelPlaceholder}
              className="mt-1 w-full border border-zinc-300 px-3 py-2 text-base font-light"
            />
          </label>

          <label className="block">
            <span className="text-[10px] uppercase tracking-[0.16em] text-zinc-500">
              {section.mode === "promo_split" ? "Right Photo Link URL" : "Link URL"}
            </span>
            <input
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder={section.linkPlaceholder}
              className="mt-1 w-full border border-zinc-300 px-3 py-2 text-base font-light"
            />
          </label>

          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <button
              type="button"
              disabled={saving || !canSubmit}
              onClick={handleSave}
              className="flex-1 cursor-pointer border border-zinc-900 bg-zinc-900 px-4 py-2.5 text-[10px] uppercase tracking-[0.16em] text-white disabled:opacity-50"
            >
              {submitLabel}
            </button>
            {editingId ? (
              <button
                type="button"
                onClick={resetForm}
                className="cursor-pointer border border-zinc-300 px-4 py-2.5 text-[10px] uppercase tracking-[0.16em] text-zinc-700"
              >
                Cancel
              </button>
            ) : null}
          </div>
        </div>

        {error ? <p className="text-sm font-light text-red-700">{error}</p> : null}

        <ul className="divide-y divide-zinc-100 border border-zinc-100">
          {sectionFeatures.length === 0 ? (
            <li className="px-4 py-6 text-sm font-light text-zinc-500">
              No items yet. Add image or video URLs above.
            </li>
          ) : (
            sectionFeatures.map((feature, index) => (
              <li
                key={feature.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  {feature.product ? (
                    <p className="text-sm font-light text-zinc-900">
                      {feature.product.name}{" "}
                      <span className="text-zinc-500">
                        · {feature.product.category} · {feature.product.price}
                      </span>
                    </p>
                  ) : section.mode === "promo_split" ? (
                    <>
                      <p className="truncate text-sm font-light text-zinc-900">
                        <span className="text-zinc-500">Video:</span>{" "}
                        {feature.videoUrl ?? "Default"}
                      </p>
                      <p className="truncate text-sm font-light text-zinc-900">
                        <span className="text-zinc-500">Photo:</span>{" "}
                        {feature.posterUrl ?? "Default"}
                      </p>
                      {feature.caption || feature.linkUrl ? (
                        <p className="truncate text-xs text-zinc-500">
                          {feature.caption ?? "Signature Earrings"} ·{" "}
                          {feature.linkUrl ?? "/collections/earrings"}
                        </p>
                      ) : null}
                    </>
                  ) : section.mode === "video" ? (
                    <p className="truncate text-sm font-light text-zinc-900">
                      Video · {feature.caption ?? feature.videoUrl}
                    </p>
                  ) : (
                    <>
                      <p className="truncate text-sm font-light text-zinc-900">
                        {feature.caption || "Untitled"}{" "}
                        {section.mode === "card_with_category" && feature.videoUrl ? (
                          <span className="text-zinc-500">· {feature.videoUrl}</span>
                        ) : null}
                      </p>
                      <p className="truncate text-xs text-zinc-500">
                        {feature.posterUrl}
                        {feature.linkUrl ? ` → ${feature.linkUrl}` : ""}
                      </p>
                    </>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {!feature.product ? (
                    <button
                      type="button"
                      onClick={() => handleEdit(feature)}
                      className="cursor-pointer border border-zinc-300 px-2 py-1 text-[10px] uppercase tracking-[0.12em]"
                    >
                      Edit
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => move(index, -1)}
                    disabled={index === 0}
                    className="border border-zinc-300 px-2 py-1 text-[10px] uppercase tracking-[0.12em] disabled:opacity-40"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => move(index, 1)}
                    disabled={index === sectionFeatures.length - 1}
                    className="border border-zinc-300 px-2 py-1 text-[10px] uppercase tracking-[0.12em] disabled:opacity-40"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(feature.id)}
                    className="text-[10px] uppercase tracking-[0.12em] text-red-700"
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))
          )}
        </ul>
      </div>
    </section>
  );
}

export default function AdminHomepagePanel() {
  const [features, setFeatures] = useState<AdminHomepageFeature[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const nextFeatures = await fetchAdminHomepageFeatures();
      setFeatures(nextFeatures);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load homepage settings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  if (loading) {
    return <p className="text-sm font-light text-zinc-500">Loading homepage sections…</p>;
  }

  if (error) {
    return <p className="text-sm font-light text-red-700">{error}</p>;
  }

  return (
    <div className="space-y-8">
      {SECTIONS.map((section) => (
        <SectionBlock
          key={section.code}
          section={section}
          features={features}
          onRefresh={refresh}
        />
      ))}
    </div>
  );
}
