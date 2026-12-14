"use client";

import Image from "next/image";
import Link from "next/link";
import { Jost } from "@/lib/fonts";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  getOptimizedImageSrc,
  isImageKitUrl,
} from "@/lib/imageOptimization";

const jost = Jost({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

export type CategoryItem = {
  id: string;
  name: string;
  href: string;
  image: string;
  alt: string;
};

const categories: CategoryItem[] = [
  {
    id: "necklaces",
    name: "Necklaces",
    href: "/collections/necklaces",
    image:
      "https://i.pinimg.com/1200x/76/a4/5a/76a45a09a561e900917c4ee660f27e45.jpg",
    alt: "Gold pendant necklace",
  },
  {
    id: "bracelets",
    name: "Bracelets",
    href: "/collections/bracelets",
    image:
      "https://ik.imagekit.io/dqel2bwws/Jewelry%20Images/Bracelet-Shop-By-Category.png",
    alt: "Gold bracelet with pearls",
  },
  {
    id: "rings",
    name: "Rings",
    href: "/collections/rings",
    image:
      "https://ik.imagekit.io/dqel2bwws/Jewelry%20Images/Single-Solitaire-Shop-By-Category.webp",
    alt: "Solitaire diamond ring",
  },
  {
    id: "earrings",
    name: "Earrings",
    href: "/collections/earrings",
    image:
      "https://ik.imagekit.io/dqel2bwws/Jewelry%20Images/earrings-shop-by-category.png",
    alt: "Diamond stud earrings",
  },
  {
    id: "pendants",
    name: "Pendants",
    href: "/collections/pendants",
    image:
      "https://ik.imagekit.io/dqel2bwws/Jewelry%20Images/shop-by-category-pendant.png",
    alt: "Diamond pendant necklace",
  },
  {
    id: "mangalsutra",
    name: "Mangalsutra",
    href: "/collections/mangalsutra",
    image:
      "https://i.pinimg.com/736x/49/7f/69/497f699de95ec3c83a814eeb1be0ecee.jpg",
    alt: "Gold mangalsutra necklace",
  },
  {
    id: "studs",
    name: "Studs",
    href: "/collections/earrings",
    image:
      "https://ik.imagekit.io/dqel2bwws/Jewelry%20Images/new-pen-dol.png",
    alt: "Gold stud earrings",
  },
];

function CategoryCard({ category }: { category: CategoryItem }) {
  return (
    <Link
      href={category.href}
      className="group relative block w-full lg:flex lg:flex-col lg:items-center lg:gap-8"
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-zinc-200 lg:aspect-square lg:max-w-none">
        <Image
          src={getOptimizedImageSrc(category.image, 800, 90)}
          alt={category.alt}
          fill
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          sizes="(max-width: 1024px) 50vw, 25vw"
          quality={90}
          unoptimized={isImageKitUrl(category.image)}
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/55 to-transparent lg:hidden"
          aria-hidden="true"
        />
        <span className="absolute bottom-0 left-0 px-3 pb-3 text-[11px] font-light uppercase tracking-[0.2em] text-white lg:hidden">
          {category.name}
        </span>
      </div>
      <span className="hidden text-center text-[11px] font-light uppercase tracking-[0.22em] text-zinc-900 lg:mt-0.5 lg:block">
        {category.name}
      </span>
    </Link>
  );
}

const CATEGORIES_PER_SLIDE = 4;
const DESKTOP_BREAKPOINT = 1024;

function chunkItems(items: CategoryItem[], size: number) {
  const chunks: CategoryItem[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

function DesktopCategoryGrid({ items }: { items: CategoryItem[] }) {
  return (
    <div className="hidden w-full grid-cols-4 justify-items-center gap-x-3 gap-y-10 lg:grid xl:gap-x-4">
      {items.map((category) => (
        <CategoryCard key={category.id} category={category} />
      ))}
    </div>
  );
}

function MobileCategorySlider({ items }: { items: CategoryItem[] }) {
  const slides = chunkItems(items, CATEGORIES_PER_SLIDE);
  const maxIndex = Math.max(0, slides.length - 1);
  const [index, setIndex] = useState(0);
  const [stepPx, setStepPx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const touchStartXRef = useRef<number | null>(null);

  useEffect(() => {
    setIndex((i) => Math.min(i, maxIndex));
  }, [maxIndex]);

  useEffect(() => {
    const measure = () => {
      const first = trackRef.current?.firstElementChild as HTMLElement | undefined;
      if (!first) return;
      setStepPx(first.offsetWidth);
    };

    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [slides.length]);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= DESKTOP_BREAKPOINT) setIndex(0);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const goPrev = useCallback(() => {
    setIndex((i) => Math.max(0, i - 1));
  }, []);

  const goNext = useCallback(() => {
    setIndex((i) => Math.min(maxIndex, i + 1));
  }, [maxIndex]);

  const showNav = maxIndex > 0;

  useEffect(() => {
    if (!showNav || isPaused) return;
    const timer = window.setInterval(() => {
      setIndex((i) => (i >= maxIndex ? 0 : i + 1));
    }, 4000);
    return () => window.clearInterval(timer);
  }, [showNav, isPaused, maxIndex]);

  return (
    <div
      className="lg:hidden"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div
        className="overflow-hidden"
        onTouchStart={(e) => {
          setIsPaused(true);
          touchStartXRef.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          setIsPaused(false);
          if (touchStartXRef.current === null) return;
          const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
          const delta = touchStartXRef.current - endX;
          touchStartXRef.current = null;
          if (delta > 40) goNext();
          else if (delta < -40) goPrev();
        }}
      >
        <div
          ref={trackRef}
          className="flex transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${index * stepPx}px)` }}
        >
          {slides.map((slideItems, slideIndex) => (
            <div
              key={`category-slide-${slideIndex}`}
              className="grid w-full shrink-0 grid-cols-2 gap-2.5"
            >
              {slideItems.map((category) => (
                <CategoryCard key={category.id} category={category} />
              ))}
            </div>
          ))}
        </div>
      </div>

      {showNav && (
        <div className="mt-6 flex items-center justify-center gap-6">
          <button
            type="button"
            onClick={goPrev}
            disabled={index === 0}
            className="flex h-9 w-9 cursor-pointer items-center justify-center text-2xl font-light text-zinc-800 transition-opacity hover:opacity-70 disabled:cursor-not-allowed disabled:opacity-25"
            aria-label="Previous categories"
          >
            <span aria-hidden="true">‹</span>
          </button>
          <button
            type="button"
            onClick={goNext}
            disabled={index >= maxIndex}
            className="flex h-9 w-9 cursor-pointer items-center justify-center text-2xl font-light text-zinc-800 transition-opacity hover:opacity-70 disabled:cursor-not-allowed disabled:opacity-25"
            aria-label="Next categories"
          >
            <span aria-hidden="true">›</span>
          </button>
        </div>
      )}
    </div>
  );
}

export default function ShopByCategory({
  items = categories,
}: {
  items?: CategoryItem[];
}) {
  return (
    <section
      className={`${jost.className} w-full bg-[#faf8f5] px-0 py-10 sm:py-14 md:py-20 lg:px-8 lg:py-24`}
      aria-labelledby="shop-by-category-heading"
    >
      <div className="w-full text-center lg:mx-auto lg:max-w-7xl">
        <div className="px-4 sm:px-6 lg:px-0">
          <h2
            id="shop-by-category-heading"
            className="text-2xl font-light tracking-wide text-zinc-950 min-[480px]:text-3xl sm:text-4xl md:text-[2.75rem] lg:text-5xl"
          >
            Shop By Category
          </h2>
          <p className="mx-auto mt-3 max-w-md px-2 text-xs font-normal tracking-[0.1em] text-zinc-600 min-[480px]:mt-4 min-[480px]:max-w-xl min-[480px]:text-sm min-[480px]:tracking-[0.12em] sm:mt-5 sm:text-base">
            An Ode To Refined Details And Modern Grace.
          </p>
        </div>

        <div className="mt-8 px-4 sm:mt-12 md:mt-14 lg:mt-16 lg:px-0">
          <MobileCategorySlider items={items} />
          <DesktopCategoryGrid items={items} />
        </div>
      </div>
    </section>
  );
}
