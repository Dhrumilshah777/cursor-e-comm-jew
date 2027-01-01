"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import * as XLSX from "xlsx";
import { adminCategorySlugs, collections } from "@/data/collections";
import {
  bulkImportAdminProducts,
  deleteAdminProduct,
  fetchAdminProducts,
  importGoogleSheetAdminProducts,
  permanentlyDeleteAdminProduct,
  type AdminProduct,
  type AdminProductPayload,
  type BulkImportResult,
} from "@/lib/adminApi";

function parseBool(value: unknown, fallback: boolean): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const v = value.trim().toLowerCase();
    if (["true", "yes", "1", "y"].includes(v)) return true;
    if (["false", "no", "0", "n"].includes(v)) return false;
  }
  if (typeof value === "number") return value !== 0;
  return fallback;
}

function parseGallery(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String).filter(Boolean);
  if (typeof value === "string") {
    return value
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

export default function AdminProductsTable() {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [sheetUrl, setSheetUrl] = useState("");
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<BulkImportResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setProducts(await fetchAdminProducts(categoryFilter || undefined));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load products");
    } finally {
      setLoading(false);
    }
  }, [categoryFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDeactivate = async (product: AdminProduct) => {
    if (
      !window.confirm(
        `Deactivate "${product.name}"? It will be hidden from the store but kept in orders.`,
      )
    ) {
      return;
    }
    setActionError(null);
    setDeletingId(product.id);
    try {
      await deleteAdminProduct(product.id);
      await load();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to deactivate");
    } finally {
      setDeletingId(null);
    }
  };

  const handlePermanentDelete = async (product: AdminProduct) => {
    if (
      !window.confirm(
        `Permanently delete "${product.name}" from the database? This cannot be undone.`,
      )
    ) {
      return;
    }
    setActionError(null);
    setDeletingId(product.id);
    try {
      await permanentlyDeleteAdminProduct(product.id);
      await load();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to delete product");
    } finally {
      setDeletingId(null);
    }
  };

  const handleFileUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setActionError(null);
    setImportResult(null);
    setImporting(true);

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const firstSheet = workbook.SheetNames[0];
      if (!firstSheet) {
        throw new Error("The spreadsheet has no sheets.");
      }

      const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
        workbook.Sheets[firstSheet]!,
        { defval: "" },
      );

      if (rawRows.length === 0) {
        throw new Error("The spreadsheet is empty.");
      }

      const payload: Partial<AdminProductPayload>[] = rawRows.map((row) => {
        const image = String(row.image ?? "").trim();
        const extraGallery = parseGallery(row.gallery).filter((u) => u !== image);
        return {
          name: String(row.name ?? "").trim(),
          slug: String(row.slug ?? "").trim() || undefined,
          sku: String(row.sku ?? "").trim() || undefined,
          category: String(row.category ?? "").trim(),
          metal: String(row.metal ?? "Yellow Gold").trim(),
          purity: String(row.purity ?? "18KT").trim(),
          weightGrams: Number(row.weightGrams || 1),
          image,
          alt: String(row.alt ?? row.name ?? "").trim(),
          gallery: image ? [image, ...extraGallery] : extraGallery,
          description: String(row.description ?? "").trim(),
          makingChargeKind: "PERCENTAGE",
          makingChargeValue:
            row.makingChargeValue !== "" ? Number(row.makingChargeValue) : 7,
          gstPercent: row.gstPercent !== "" ? Number(row.gstPercent) : 3,
          stockCount: row.stockCount !== "" ? Number(row.stockCount) : 1,
          lowStockThreshold:
            row.lowStockThreshold !== "" ? Number(row.lowStockThreshold) : 2,
          bothMenAndWomen: parseBool(row.bothMenAndWomen, false),
          isActive: parseBool(row.isActive, true),
          ringSize: String(row.ringSize ?? "").trim() || undefined,
        };
      });

      const result = await bulkImportAdminProducts(payload);
      setImportResult(result);
      await load();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to import .xlsx file",
      );
    } finally {
      setImporting(false);
    }
  };

  const handleDownloadSample = () => {
    const sample = [
      {
        name: "Royal Solitaire Ring",
        category: "mens-rings",
        metal: "Yellow Gold",
        purity: "18KT",
        weightGrams: 4.25,
        makingChargeValue: 7,
        gstPercent: 3,
        stockCount: 1,
        lowStockThreshold: 2,
        bothMenAndWomen: false,
        isActive: true,
        image: "https://ik.imagekit.io/your-main-image.png",
        alt: "Royal Solitaire Ring",
        gallery:
          "https://ik.imagekit.io/your-sub-image-1.png, https://ik.imagekit.io/your-sub-image-2.png",
        description: "Handcrafted 18KT yellow gold solitaire ring.",
        slug: "",
        sku: "",
        ringSize: "",
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sample);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Products");
    XLSX.writeFile(wb, "amit-ornaments-products-sample.xlsx");
  };

  const handleGoogleSheetImport = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = sheetUrl.trim();
    if (!trimmed) return;

    setActionError(null);
    setImportResult(null);
    setImporting(true);

    try {
      const result = await importGoogleSheetAdminProducts(trimmed);
      setImportResult(result);
      await load();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to import Google Sheet",
      );
    } finally {
      setImporting(false);
    }
  };

  const filteredProducts = searchQuery.trim()
    ? products.filter((p) => {
        const q = searchQuery.trim().toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
        );
      })
    : products;

  if (loading) return <p className="text-sm font-light text-zinc-500">Loading products…</p>;
  if (error) return <p className="text-sm font-light text-red-700">{error}</p>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm font-light text-zinc-600">{filteredProducts.length} products</p>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name or SKU…"
            className="w-52 border border-zinc-300 bg-white px-3 py-2 text-base font-light text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
          />
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="border border-zinc-300 bg-white px-3 py-2 text-base font-light"
          >
            <option value="">All categories</option>
            {adminCategorySlugs.map((slug) => (
              <option key={slug} value={slug}>
                {collections[slug].name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={handleDownloadSample}
            className="cursor-pointer border border-zinc-300 bg-white px-4 py-2.5 text-[10px] font-light uppercase tracking-[0.18em] text-zinc-700 transition hover:bg-zinc-50"
          >
            Download Sample Sheet
          </button>
          <button
            type="button"
            disabled={importing}
            onClick={() => fileInputRef.current?.click()}
            className="cursor-pointer border border-zinc-900 bg-white px-4 py-2.5 text-[10px] font-light uppercase tracking-[0.18em] text-zinc-900 transition hover:bg-zinc-50 disabled:opacity-50"
          >
            {importing ? "Uploading…" : "Upload .xlsx"}
          </button>
          <Link
            href={
              categoryFilter
                ? `/admin/products/new?category=${encodeURIComponent(categoryFilter)}`
                : "/admin/products/new"
            }
            className="inline-block border border-zinc-900 bg-zinc-900 px-5 py-2.5 text-[10px] font-light uppercase tracking-[0.18em] text-white transition hover:bg-zinc-800"
          >
            + Add product
          </Link>
        </div>
      </div>

      <form
        onSubmit={handleGoogleSheetImport}
        className="flex flex-wrap items-center gap-2 border border-zinc-200 bg-white p-3"
      >
        <input
          type="url"
          value={sheetUrl}
          onChange={(e) => setSheetUrl(e.target.value)}
          placeholder="Paste Google Sheet URL (Share → Anyone with the link: Viewer)"
          className="min-w-[260px] flex-1 border border-zinc-300 bg-white px-3 py-2 text-base font-light text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
          required
        />
        <button
          type="submit"
          disabled={importing || !sheetUrl.trim()}
          className="cursor-pointer border border-zinc-900 bg-zinc-900 px-5 py-2.5 text-[10px] font-light uppercase tracking-[0.18em] text-white transition hover:bg-zinc-800 disabled:opacity-50"
        >
          {importing ? "Importing…" : "Import Google Sheet"}
        </button>
      </form>

      {importResult ? (
        <div className="border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm font-light text-zinc-800 space-y-2">
          <p>
            Google Sheet import complete: <strong>{importResult.created}</strong> added,{" "}
            <strong>{importResult.skipped}</strong> skipped (duplicate slug),{" "}
            <strong>{importResult.failed}</strong> failed.
          </p>
          {importResult.skippedItems.length > 0 ? (
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-amber-800">
                Not uploaded (duplicate slug):
              </p>
              <ul className="mt-1 list-disc pl-5 text-xs text-amber-800">
                {importResult.skippedItems.map((item, idx) => (
                  <li key={idx}>
                    Row {item.row}: <strong>{item.name}</strong> ({item.reason})
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {importResult.errors.length > 0 ? (
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-red-700">
                Not uploaded (errors):
              </p>
              <ul className="mt-1 list-disc pl-5 text-xs text-red-700">
                {importResult.errors.map((e, idx) => (
                  <li key={idx}>
                    Row {e.row}: {e.message}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}

      {actionError ? (
        <p className="text-sm font-light text-red-700">{actionError}</p>
      ) : null}

      <div className="overflow-x-auto border border-zinc-200 bg-white">
        <table className="w-full min-w-[940px] text-left text-sm font-light">
          <thead className="border-b border-zinc-100 text-[10px] uppercase tracking-[0.16em] text-zinc-500">
            <tr>
              <th className="px-5 py-3 font-normal">Product</th>
              <th className="px-5 py-3 font-normal">SKU</th>
              <th className="px-5 py-3 font-normal">Category</th>
              <th className="px-5 py-3 font-normal">Weight</th>
              <th className="px-5 py-3 font-normal">Labour</th>
              <th className="px-5 py-3 font-normal">Price</th>
              <th className="px-5 py-3 font-normal">Stock</th>
              <th className="px-5 py-3 font-normal">Status</th>
              <th className="px-5 py-3 font-normal">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {filteredProducts.map((product) => {
              const stockColor =
                product.stockCount <= 0
                  ? "text-red-700"
                  : product.lowStock
                    ? "text-amber-700"
                    : "text-zinc-900";
              const stockLabel =
                product.stockCount <= 0
                  ? "Sold out"
                  : product.lowStock
                    ? `${product.stockCount} (low)`
                    : `${product.stockCount}`;
              return (
              <tr key={product.id}>
                <td className="px-5 py-4 text-zinc-900">
                  <div className="flex items-center gap-3">
                    {product.image ? (
                      <img
                        src={product.image}
                        alt={product.alt || product.name}
                        className="h-11 w-11 shrink-0 border border-zinc-200 bg-[#F9F2F3] object-cover"
                      />
                    ) : null}
                    <span>{product.name}</span>
                  </div>
                </td>
                <td className="px-5 py-4 text-zinc-600">{product.sku}</td>
                <td className="px-5 py-4 capitalize text-zinc-700">{product.category}</td>
                <td className="px-5 py-4 text-zinc-600">{product.weight}</td>
                <td className="px-5 py-4 text-zinc-600">
                  {product.makingChargeKind === "PERCENTAGE"
                    ? `${product.makingChargeValue}%`
                    : `₹${product.makingChargeValue}`}
                </td>
                <td className="px-5 py-4 text-zinc-900">{product.price}</td>
                <td className={`px-5 py-4 font-medium ${stockColor}`}>{stockLabel}</td>
                <td className="px-5 py-4">
                  <span
                    className={`text-[10px] uppercase tracking-[0.14em] ${
                      product.isActive ? "text-emerald-700" : "text-zinc-400"
                    }`}
                  >
                    {product.isActive ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="px-5 py-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      href={`/admin/products/${product.id}/edit`}
                      className="text-[10px] uppercase tracking-[0.14em] text-zinc-700 hover:text-zinc-900"
                    >
                      Edit
                    </Link>
                    <Link
                      href={`/products/${product.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] uppercase tracking-[0.14em] text-zinc-500 hover:text-zinc-900"
                    >
                      View
                    </Link>
                    {product.isActive ? (
                      <button
                        type="button"
                        onClick={() => handleDeactivate(product)}
                        disabled={deletingId === product.id}
                        className="cursor-pointer text-[10px] uppercase tracking-[0.14em] text-amber-700 hover:text-amber-900 disabled:opacity-50"
                      >
                        {deletingId === product.id ? "…" : "Deactivate"}
                      </button>
                    ) : (
                      <Link
                        href={`/admin/products/${product.id}/edit`}
                        className="text-[10px] uppercase tracking-[0.14em] text-emerald-700 hover:text-emerald-900"
                      >
                        Reactivate
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => handlePermanentDelete(product)}
                      disabled={deletingId === product.id}
                      className="cursor-pointer text-[10px] uppercase tracking-[0.14em] text-red-700 hover:text-red-900 disabled:opacity-50"
                    >
                      {deletingId === product.id ? "…" : "Delete"}
                    </button>
                  </div>
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
