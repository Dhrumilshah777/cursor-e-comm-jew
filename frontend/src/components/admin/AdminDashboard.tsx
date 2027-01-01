"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { IoSearchOutline } from "react-icons/io5";
import {
  fetchAdminDashboard,
  fetchAdminProducts,
  type AdminDashboard,
  type AdminProduct,
} from "@/lib/adminApi";

export default function AdminDashboard() {
  const [dashboard, setDashboard] = useState<AdminDashboard | null>(null);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAdminDashboard()
      .then(setDashboard)
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Failed to load dashboard"),
      );
    fetchAdminProducts()
      .then(setProducts)
      .catch(() => {});
  }, []);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const matchingProducts = useMemo(() => {
    if (!normalizedQuery) return [];
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(normalizedQuery) ||
          p.sku.toLowerCase().includes(normalizedQuery) ||
          p.slug.toLowerCase().includes(normalizedQuery) ||
          p.category.toLowerCase().includes(normalizedQuery),
      )
      .slice(0, 8);
  }, [products, normalizedQuery]);

  const matchingOrders = useMemo(() => {
    if (!normalizedQuery || !dashboard) return [];
    return dashboard.recentOrders.filter((o) =>
      o.orderNumber.toLowerCase().includes(normalizedQuery),
    );
  }, [dashboard, normalizedQuery]);

  if (error) {
    return <p className="text-sm font-light text-red-700">{error}</p>;
  }

  if (!dashboard) {
    return <p className="text-sm font-light text-zinc-500">Loading dashboard…</p>;
  }

  const stats = [
    { label: "Total orders", value: String(dashboard.counts.totalOrders) },
    { label: "Orders today", value: String(dashboard.counts.ordersToday) },
    { label: "Pending returns", value: String(dashboard.counts.pendingReturns) },
    { label: "Active products", value: String(dashboard.counts.activeProducts) },
    {
      label: "Out of stock",
      value: String(dashboard.counts.outOfStockProducts ?? 0),
      accent: (dashboard.counts.outOfStockProducts ?? 0) > 0
        ? "text-red-700"
        : undefined,
    },
    { label: "Customers", value: String(dashboard.counts.totalCustomers) },
    { label: "Revenue today", value: dashboard.counts.revenueToday },
    { label: "Labour %", value: dashboard.counts.labourPercent ?? "7%" },
  ];

  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <div className="flex items-center gap-3 border border-zinc-200 bg-white px-4 py-2.5">
          <IoSearchOutline className="text-lg text-zinc-400" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search products by name, SKU, category, or order #…"
            className="min-w-0 flex-1 bg-transparent text-base font-light text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="cursor-pointer text-[10px] uppercase tracking-[0.16em] text-zinc-500 hover:text-zinc-900"
            >
              Clear
            </button>
          ) : null}
        </div>

        {normalizedQuery ? (
          <div className="border border-zinc-200 bg-white p-4 space-y-4">
            {matchingProducts.length === 0 && matchingOrders.length === 0 ? (
              <p className="text-sm font-light text-zinc-500">
                No matching products or recent orders for &ldquo;{searchQuery.trim()}&rdquo;.
              </p>
            ) : (
              <>
                {matchingProducts.length > 0 ? (
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.18em] text-zinc-500">
                      Products ({matchingProducts.length})
                    </p>
                    <ul className="mt-2 divide-y divide-zinc-100">
                      {matchingProducts.map((product) => (
                        <li
                          key={product.id}
                          className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm font-light"
                        >
                          <div className="flex items-center gap-3">
                            {product.image ? (
                              <img
                                src={product.image}
                                alt={product.alt || product.name}
                                className="h-9 w-9 border border-zinc-200 bg-[#F9F2F3] object-cover"
                              />
                            ) : null}
                            <div>
                              <p className="text-zinc-900">{product.name}</p>
                              <p className="text-xs text-zinc-500">
                                {product.sku} · {product.category} · {product.price}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <Link
                              href={`/admin/products/${product.id}/edit`}
                              className="text-[10px] uppercase tracking-[0.16em] text-zinc-800 hover:underline"
                            >
                              Edit
                            </Link>
                            <Link
                              href={`/products/${product.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[10px] uppercase tracking-[0.16em] text-zinc-500 hover:underline"
                            >
                              View
                            </Link>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {matchingOrders.length > 0 ? (
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.18em] text-zinc-500">
                      Recent orders ({matchingOrders.length})
                    </p>
                    <ul className="mt-2 divide-y divide-zinc-100">
                      {matchingOrders.map((order) => (
                        <li
                          key={order.id}
                          className="flex items-center justify-between py-2 text-sm font-light"
                        >
                          <Link
                            href={`/admin/orders/${order.id}`}
                            className="text-zinc-900 hover:underline"
                          >
                            {order.orderNumber}
                          </Link>
                          <span className="text-xs text-zinc-500">
                            {order.status} · {order.total}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </>
            )}
          </div>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((stat) => (
          <div key={stat.label} className="border border-zinc-200 bg-white px-5 py-6">
            <p className="text-[10px] font-normal uppercase tracking-[0.2em] text-zinc-500">
              {stat.label}
            </p>
            <p className={`mt-2 text-2xl font-light ${stat.accent ?? "text-zinc-950"}`}>
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {dashboard.lowStockProducts && dashboard.lowStockProducts.length > 0 ? (
        <section>
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-sm font-normal uppercase tracking-[0.2em] text-zinc-900">
              Low / out of stock
            </h2>
            <Link
              href="/admin/products"
              className="text-[10px] font-light uppercase tracking-[0.16em] text-zinc-600 hover:text-zinc-900"
            >
              Manage stock →
            </Link>
          </div>
          <ul className="mt-4 divide-y divide-zinc-100 border border-zinc-200 bg-white">
            {dashboard.lowStockProducts.map((product) => (
              <li
                key={product.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-sm font-light"
              >
                <Link
                  href={`/admin/products/${product.id}/edit`}
                  className="text-zinc-900 hover:underline"
                >
                  {product.name}
                </Link>
                <span
                  className={
                    product.isOutOfStock
                      ? "text-red-700"
                      : "text-amber-700"
                  }
                >
                  {product.isOutOfStock
                    ? "Sold out"
                    : `${product.stockCount} left · alert at ${product.lowStockThreshold}`}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section>
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-sm font-normal uppercase tracking-[0.2em] text-zinc-900">
            Recent orders
          </h2>
          <Link
            href="/admin/orders"
            className="text-[10px] font-light uppercase tracking-[0.16em] text-zinc-600 hover:text-zinc-900"
          >
            View all →
          </Link>
        </div>
        <ul className="mt-4 divide-y divide-zinc-100 border border-zinc-200 bg-white">
          {dashboard.recentOrders.map((order) => (
            <li
              key={order.id}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-sm font-light"
            >
              <Link
                href={`/admin/orders/${order.id}`}
                className="text-zinc-900 hover:underline"
              >
                {order.orderNumber}
              </Link>
              <span className="text-zinc-600">{order.status}</span>
              <span className="text-zinc-900">{order.total}</span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-sm font-normal uppercase tracking-[0.2em] text-zinc-900">
            Returns under review
          </h2>
          <Link
            href="/admin/returns"
            className="text-[10px] font-light uppercase tracking-[0.16em] text-zinc-600 hover:text-zinc-900"
          >
            View all →
          </Link>
        </div>
        {dashboard.recentReturns.length === 0 ? (
          <p className="mt-4 text-sm font-light text-zinc-500">No pending returns.</p>
        ) : (
          <ul className="mt-4 divide-y divide-zinc-100 border border-zinc-200 bg-white">
            {dashboard.recentReturns.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-sm font-light"
              >
                <span className="text-zinc-900">{item.orderNumber}</span>
                <span className="text-zinc-600">{item.status}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
