"use client";

import Image from "next/image";
import Link from "next/link";
import { Great_Vibes, Jost } from "@/lib/fonts";
import { useEffect, useMemo, useRef, useState } from "react";
import { IoChevronBackOutline, IoChevronForwardOutline } from "react-icons/io5";
import WishlistButton from "@/components/wishlist/WishlistButton";
import {
  getOptimizedImageSrc,
  isImageKitUrl,
} from "@/lib/imageOptimization";
const jost = Jost({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

const logoScript = Great_Vibes({
  weight: "400",
  subsets: ["latin"],
});

export type TopStyleProduct = {
  id: string;
  name: string;
  href: string;
  image: string;
  alt: string;
  price: string;
  metal: string;
  category?: string;
};

const TOP_STYLE_TABS = [
  "All",
  "Rings",
  "Earrings",
  "Necklaces",
  "Studs",
] as const;

type TopStyleTab = (typeof TOP_STYLE_TABS)[number];

const TAB_KEYWORDS: Record<Exclude<TopStyleTab, "All">, string[]> = {
  Rings: ["ring", "rings"],
  Earrings: ["earring", "earrings"],
  Necklaces: ["necklace", "necklaces", "chain", "chains", "pendant"],
  Studs: ["stud", "studs"],
};

const TOP_STYLE_IMAGE_OVERRIDES: Record<number, string> = {
  0: "https://ik.imagekit.io/dqel2bwws/Jewelry%20Images/Rose%20Gold%20Pendant-Top%20Styles.png",
  1: "https://ik.imagekit.io/dqel2bwws/Jewelry%20Images/Fancy-Ring-Top-Styles.png",
  2: "https://ik.imagekit.io/dqel2bwws/Jewelry%20Images/Imp-bali-Top-Styles.png",
  3: "https://ik.imagekit.io/dqel2bwws/Jewelry%20Images/Casting-Ring-Gents-Top-Styles.png",
};

const products: TopStyleProduct[] = [
  {
    id: "top-style-1",
    name: "Pearl Drop Earrings",
    href: "/products/pearl-drop-earrings",
    image: TOP_STYLE_IMAGE_OVERRIDES[0],
    alt: "Pearl drop earrings",
    price: "₹4,850",
    metal: "Yellow Gold",
  },
  {
    id: "top-style-2",
    name: "Gold Chain Necklace",
    href: "/products/gold-chain-necklace",
    image: TOP_STYLE_IMAGE_OVERRIDES[1],
    alt: "Gold chain necklace",
    price: "₹6,200",
    metal: "Rose Gold",
  },
  {
    id: "top-style-3",
    name: "Layered Bracelet Set",
    href: "/products/layered-bracelet-set",
    image: TOP_STYLE_IMAGE_OVERRIDES[2],
    alt: "Layered bracelet set",
    price: "₹3,450",
    metal: "White Gold",
  },
  {
    id: "top-style-4",
    name: "Solitaire Ring",
    href: "/products/solitaire-ring",
    image: TOP_STYLE_IMAGE_OVERRIDES[3],
    alt: "Solitaire diamond ring",
    price: "₹12,900",
    metal: "Yellow Gold",
  },
];

function ProductCard({ product }: { product: TopStyleProduct }) {
  return (
    <Link
      href={product.href}
      className="group flex w-[calc(50%-6px)] shrink-0 snap-start flex-col gap-3 sm:w-[38%] md:w-[28%] lg:w-[calc((100%-60px)/4)]"
    >
      <div className="relative aspect-square w-full overflow-hidden bg-[#F9F2F3]">
        <Image
          src={getOptimizedImageSrc(product.image, 800, 90)}
          alt={product.alt}
          fill
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 28vw, 25vw"
          quality={90}
          unoptimized={isImageKitUrl(product.image)}
        />
        <WishlistButton
          productId={product.id}
          analyticsProduct={{ id: product.id, name: product.name }}
        />
      </div>
      <div className="min-w-0 space-y-1 text-left">
        <p
          title={product.name}
          className="truncate text-xs font-normal uppercase tracking-[0.14em] text-zinc-900 sm:text-[13px] lg:tracking-[0.18em]"
        >
          {product.name}
        </p>
        {product.metal ? (
          <p className="text-[11px] font-light tracking-[0.08em] text-zinc-500 sm:text-xs">
            {product.metal}
          </p>
        ) : null}
        {product.price ? (
          <p className="text-xs font-normal text-zinc-600 sm:text-sm">
            {product.price}
          </p>
        ) : null}
      </div>
    </Link>
  );
}

export default function TopStyles({
  items = products,
  brandName = "Amit Ornaments",
}: {
  items?: TopStyleProduct[];
  brandName?: string;
}) {
  const [activeTab, setActiveTab] = useState<TopStyleTab>("All");
  const [isPaused, setIsPaused] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const normalizedItems = useMemo(
    () =>
      items === products
        ? items.map((item, index) => {
            const overrideImage = TOP_STYLE_IMAGE_OVERRIDES[index];
            return overrideImage ? { ...item, image: overrideImage } : item;
          })
        : items,
    [items],
  );

  const filteredItems = useMemo(() => {
    if (activeTab === "All") return normalizedItems;
    const keywords = TAB_KEYWORDS[activeTab];
    return normalizedItems.filter((item) => {
      const haystack = `${item.category ?? ""} ${item.name} ${item.href}`.toLowerCase();
      return keywords.some((kw) => haystack.includes(kw));
    });
  }, [activeTab, normalizedItems]);

  const handleTabChange = (tab: TopStyleTab) => {
    setActiveTab(tab);
    scrollContainerRef.current?.scrollTo({ left: 0, behavior: "smooth" });
  };

  const scrollByCards = (direction: "left" | "right") => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const distance = Math.max(container.clientWidth * 0.75, 280);
    container.scrollBy({
      left: direction === "left" ? -distance : distance,
      behavior: "smooth",
    });
  };

  useEffect(() => {
    if (isPaused || filteredItems.length <= 1) return;
    const timer = window.setInterval(() => {
      const container = scrollContainerRef.current;
      if (!container) return;
      if (container.scrollWidth <= container.clientWidth + 4) return;

      const atEnd =
        container.scrollLeft + container.clientWidth >= container.scrollWidth - 8;
      if (atEnd) {
        container.scrollTo({ left: 0, behavior: "smooth" });
        return;
      }

      const firstCard = container.firstElementChild as HTMLElement | null;
      const step = firstCard
        ? firstCard.offsetWidth + 16
        : Math.max(container.clientWidth * 0.5, 240);
      container.scrollBy({ left: step, behavior: "smooth" });
    }, 4000);

    return () => window.clearInterval(timer);
  }, [isPaused, filteredItems.length, activeTab]);

  return (
    <section
      className={`${jost.className} w-full bg-white px-0 py-10 sm:py-14 md:py-20 lg:px-8 lg:py-24`}
      aria-labelledby="top-styles-heading"
    >
      <div className="w-full lg:mx-auto lg:max-w-7xl">
        <div className="px-4 text-center sm:px-6 lg:px-0">
          <p
            className={`${logoScript.className} text-3xl text-zinc-950 sm:text-4xl md:text-[2.5rem]`}
          >
            {brandName}
          </p>
          <h2
            id="top-styles-heading"
            className="mt-2 text-2xl font-light tracking-wide text-zinc-950 min-[480px]:text-3xl sm:mt-3 sm:text-4xl md:text-[2.75rem] lg:text-5xl"
          >
            Top Styles
          </h2>

          <div
            role="tablist"
            aria-label="Filter top styles by category"
            className="mx-auto mt-6 flex w-fit max-w-full flex-nowrap items-center gap-1.5 overflow-x-auto sm:mt-8 sm:gap-3"
          >
            {TOP_STYLE_TABS.map((tab) => {
              const isActive = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleTabChange(tab)}
                  className={`shrink-0 cursor-pointer whitespace-nowrap rounded-none border px-2.5 py-1.5 text-xs font-normal tracking-wide transition-colors min-[400px]:px-3.5 sm:px-6 sm:py-2 sm:text-sm ${
                    isActive
                      ? "border-stone-300 bg-[#ece3e0] text-zinc-900"
                      : "border-zinc-200 bg-white text-zinc-800 hover:border-stone-300 hover:bg-[#ece3e0]/60"
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        </div>

        <div
          className="relative mt-8 sm:mt-10 md:mt-12"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={() => setIsPaused(true)}
          onTouchEnd={() => setIsPaused(false)}
        >
          {filteredItems.length > 0 ? (
            <>
              <button
                type="button"
                onClick={() => scrollByCards("left")}
                aria-label="Scroll top styles left"
                className="absolute top-1/3 left-2 z-10 hidden h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-zinc-200 bg-white/90 text-zinc-800 shadow-sm backdrop-blur-sm transition hover:bg-white md:flex"
              >
                <IoChevronBackOutline className="text-base" aria-hidden="true" />
              </button>

              <div
                ref={scrollContainerRef}
                className="flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto scroll-smooth px-4 sm:scroll-px-6 sm:gap-4 sm:px-6 lg:scroll-px-0 lg:gap-5 lg:px-0"
              >
                {filteredItems.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              <button
                type="button"
                onClick={() => scrollByCards("right")}
                aria-label="Scroll top styles right"
                className="absolute top-1/3 right-2 z-10 hidden h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-zinc-200 bg-white/90 text-zinc-800 shadow-sm backdrop-blur-sm transition hover:bg-white md:flex"
              >
                <IoChevronForwardOutline className="text-base" aria-hidden="true" />
              </button>
            </>
          ) : (
            <p className="px-4 py-8 text-center text-sm font-light tracking-wide text-zinc-500">
              No styles available in {activeTab} yet.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
