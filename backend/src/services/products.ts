import { cachedJson, PRODUCT_CACHE_TTL_SECONDS } from "../lib/cache.js";
import { prisma } from "../lib/prisma.js";
import { mapProductToDto, type CollectionProductDto } from "../lib/productMapper.js";
import { redisKeys } from "../lib/redis.js";

export type ProductListFilters = {
  category?: string;
  search?: string;
};

const COLLECTION_CATEGORY_GROUP: Record<string, string[]> = {
  mens: ["mens", "mens-rings"],
  womens: ["womens", "womens-rings"],
  rings: ["rings", "mens-rings", "womens-rings"],
  earrings: ["earrings", "single-stone-earrings"],
};

export async function getProducts(
  filters: ProductListFilters = {},
): Promise<CollectionProductDto[]> {
  const category = filters.category?.trim() || undefined;
  const search = filters.search?.trim() || undefined;

  return cachedJson(
    redisKeys.productsList(category, search),
    PRODUCT_CACHE_TTL_SECONDS,
    async () => {
      const categoryList = category
        ? COLLECTION_CATEGORY_GROUP[category] ?? [category]
        : undefined;
      const includeUnisex = category === "mens" || category === "womens";

      const products = await prisma.product.findMany({
        where: {
          isActive: true,
          ...(categoryList
            ? includeUnisex
              ? {
                  OR: [
                    { category: { in: categoryList } },
                    { bothMenAndWomen: true },
                  ],
                }
              : { category: { in: categoryList } }
            : {}),
          ...(search
            ? {
                AND: [
                  {
                    OR: [
                      { name: { contains: search, mode: "insensitive" } },
                      { sku: { contains: search, mode: "insensitive" } },
                      { slug: { contains: search, mode: "insensitive" } },
                    ],
                  },
                ],
              }
            : {}),
        },
        orderBy: { name: "asc" },
      });
      return products.map(mapProductToDto);
    },
  );
}

export async function getProductBySlug(
  slug: string,
): Promise<CollectionProductDto | null> {
  return cachedJson(
    redisKeys.productBySlug(slug),
    PRODUCT_CACHE_TTL_SECONDS,
    async () => {
      const product = await prisma.product.findFirst({
        where: { slug, isActive: true },
      });
      if (!product) return null;
      return mapProductToDto(product);
    },
  );
}

export async function getRelatedProducts(
  slug: string,
  limit = 4,
): Promise<CollectionProductDto[]> {
  return cachedJson(
    redisKeys.productRelated(slug, limit),
    PRODUCT_CACHE_TTL_SECONDS,
    async () => {
      const current = await prisma.product.findFirst({
        where: { slug, isActive: true },
        select: { category: true },
      });

      if (!current) return [];

      const sameCategory = await prisma.product.findMany({
        where: {
          isActive: true,
          category: current.category,
          slug: { not: slug },
        },
        take: limit,
        orderBy: { name: "asc" },
      });

      if (sameCategory.length >= limit) {
        return sameCategory.map(mapProductToDto);
      }

      const others = await prisma.product.findMany({
        where: {
          isActive: true,
          category: { not: current.category },
          slug: { not: slug },
        },
        take: limit - sameCategory.length,
        orderBy: { name: "asc" },
      });

      return [...sameCategory, ...others].map(mapProductToDto);
    },
  );
}
