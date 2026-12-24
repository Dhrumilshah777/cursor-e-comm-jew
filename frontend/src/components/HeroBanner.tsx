"use client";

import Image from "next/image";
import Link from "next/link";
import { Jost } from "@/lib/fonts";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  getOptimizedImageSrc,
  isImageKitUrl,
} from "@/lib/imageOptimization";

const jost = Jost({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

type HeroSlide = {
  id: string;
  image: string;
  mobileImage?: string;
  alt: string;
  eyebrow?: string;
  title: ReactNode;
  compactTitle?: boolean;
  subtitle: string;
  ctaLabel?: string;
  collectionHref: string;
  darkText?: boolean;
  editorialPromo?: boolean;
};

const defaultSlides: HeroSlide[] = [
  {
    id: "slide-1",
    image:
      "https://ik.imagekit.io/dqel2bwws/Jewelry%20Images/no%20face%20desktop%20banner.png",
    alt: "Featured jewelry",
    eyebrow: "A LITTLE SOMETHING\nFOR YOU",
    title: "10% OFF",
    subtitle: "ON YOUR FIRST PURCHASE",
    ctaLabel: "View collection",
    collectionHref: "/collections",
    darkText: true,
    editorialPromo: true,
  },
  {
    id: "slide-2",
    image:
      "https://i.pinimg.com/1200x/6d/61/ed/6d61edaa4a69a1d21635f172eb548361.jpg",
    alt: "Featured jewelry",
    title: "Luxury Gold Jewellery. Designed for Everyday Elegance.",
    subtitle: "",
    collectionHref: "/new-arrivals",
  },
];

const INTERVAL_MS = 6500;

const btnBase =
  "inline-flex shrink-0 items-center justify-center min-h-11 px-6 py-3 text-center text-xs font-light uppercase leading-snug tracking-[0.15em] transition-opacity sm:min-h-0 sm:px-6 sm:py-2.5 sm:text-[11px] sm:tracking-[0.18em]";

export type HeroBannerItem = {
  id: string;
  image: string;
  mobileImage?: string | null;
  label: string;
  alt: string;
  href: string;
};

export default function HeroBanner({ items }: { items?: HeroBannerItem[] }) {
  const slides: HeroSlide[] =
    items && items.length > 0
      ? items.map((item) => ({
          id: item.id,
          image: item.image,
          mobileImage: item.mobileImage || undefined,
          alt: item.alt || "Featured jewelry",
          title: item.label || "Luxury Gold Jewellery.",
          subtitle: "",
          collectionHref: item.href || "/collections",
        }))
      : defaultSlides;

  const [index, setIndex] = useState(0);
  const count = slides.length;
  const current = slides[index] ?? slides[0];

  const goNext = useCallback(() => {
    setIndex((i) => (i + 1) % count);
  }, [count]);

  const goPrev = useCallback(() => {
    setIndex((i) => (i - 1 + count) % count);
  }, [count]);

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const id = window.setInterval(goNext, INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [goNext]);

  return (
    <section
      className={`${jost.className} w-full bg-white px-4 pb-4 sm:px-6 sm:pb-6 lg:px-8`}
      aria-roledescription="carousel"
      aria-label="Featured higihlights"
    >
      <div className="relative overflow-hidden bg-zinc-900">
        <div className="relative aspect-[4/5] w-full max-h-[90vh] sm:aspect-[21/9] sm:min-h-[min(72vh,640px)]">
          {slides.map((slide, i) => {
            const active = i === index;
            return (
              <div
                key={slide.id}
                className={`absolute inset-0 transition-opacity duration-700 ease-out ${
                  active
                    ? "z-10 opacity-100"
                    : "z-0 opacity-0 pointer-events-none"
                }`}
                aria-hidden={!active}
              >
                {slide.mobileImage ? (
                  <>
                    <Image
                      src={getOptimizedImageSrc(slide.mobileImage, 1000, 90)}
                      alt={slide.alt}
                      fill
                      className="object-cover md:hidden"
                      sizes="100vw"
                      priority={i === 0}
                      quality={90}
                      unoptimized={isImageKitUrl(slide.mobileImage)}
                    />
                    <Image
                      src={getOptimizedImageSrc(slide.image, 1600, 90)}
                      alt={slide.alt}
                      fill
                      className="hidden object-cover md:block"
                      sizes="100vw"
                      priority={i === 0}
                      quality={90}
                      unoptimized={isImageKitUrl(slide.image)}
                    />
                  </>
                ) : (
                  <Image
                    src={getOptimizedImageSrc(slide.image, 1600, 90)}
                    alt={slide.alt}
                    fill
                    className="object-cover"
                    sizes="100vw"
                    priority={i === 0}
                    quality={90}
                    unoptimized={isImageKitUrl(slide.image)}
                  />
                )}
              </div>
            );
          })}

          <div
            className="pointer-events-none absolute inset-0 z-20 flex flex-col items-start justify-end px-8 pb-28 text-left md:justify-center md:pb-0 md:pl-12 lg:pl-20"
            aria-live="polite"
          >
            {current.editorialPromo ? (
              <div className="pointer-events-auto max-w-xs sm:max-w-sm">
                <p className="whitespace-pre-line text-lg font-light uppercase leading-snug tracking-[0.22em] text-zinc-950 sm:text-xl md:text-2xl">
                  {current.eyebrow}
                </p>

                <div
                  className="my-3.5 flex w-28 items-center gap-2 sm:my-4 sm:w-36"
                  aria-hidden="true"
                >
                  <span className="h-px flex-1 bg-zinc-900/70" />
                  <span className="text-[11px] leading-none text-zinc-950">
                    ◇
                  </span>
                  <span className="h-px flex-1 bg-zinc-900/70" />
                </div>

                <h2 className="text-3xl font-light leading-tight tracking-wide text-zinc-950 sm:text-4xl md:text-5xl lg:text-6xl">
                  {current.title}
                </h2>

                {current.subtitle ? (
                  <p className="mt-2 text-xs font-light uppercase tracking-[0.2em] text-zinc-900 sm:text-sm">
                    {current.subtitle}
                  </p>
                ) : null}

                <div className="mt-7">
                  <Link
                    href={current.collectionHref}
                    className={`${btnBase} rounded-none border border-zinc-950 text-zinc-950 hover:bg-zinc-950/10`}
                  >
                    {current.ctaLabel ?? "View collection"}
                  </Link>
                </div>
              </div>
            ) : (
              <div
                className={`pointer-events-auto ${
                  current.compactTitle ? "max-w-2xl" : "max-w-lg"
                }`}
              >
                {current.eyebrow ? (
                  <p
                    className={`mb-2 text-[11px] font-light uppercase tracking-[0.28em] sm:text-xs ${
                      current.darkText ? "text-zinc-900" : "text-white/90"
                    }`}
                  >
                    {current.eyebrow}
                  </p>
                ) : null}
                <h2
                  className={`font-light tracking-wide ${
                    current.compactTitle
                      ? "max-w-2xl text-base leading-snug min-[420px]:text-lg sm:text-2xl md:text-3xl lg:text-4xl"
                      : "max-w-xl text-3xl leading-tight sm:text-4xl md:max-w-2xl md:text-5xl lg:text-6xl"
                  } ${current.darkText ? "text-zinc-950" : "text-white"}`}
                >
                  {current.title}
                </h2>
                {current.subtitle ? (
                  <p
                    className={`mt-4 text-[11px] font-light uppercase tracking-[0.28em] sm:text-xs ${
                      current.darkText ? "text-zinc-900" : "text-white"
                    }`}
                  >
                    {current.subtitle}
                  </p>
                ) : null}
                <div className="mt-7 flex flex-row flex-wrap items-center gap-3 sm:gap-4">
                  <Link
                    href={current.collectionHref}
                    className={`${btnBase} border ${
                      current.darkText
                        ? "border-zinc-950 text-zinc-950 hover:bg-zinc-950/10"
                        : "border-white text-white hover:bg-white/10"
                    }`}
                  >
                    {current.ctaLabel ?? "View collection"}
                  </Link>
                </div>
              </div>
            )}
          </div>

          <div className="pointer-events-none absolute inset-0 z-30">
            <div className="pointer-events-auto absolute bottom-14 right-6 flex items-center gap-1 sm:bottom-20 sm:right-8 sm:gap-1.5 md:bottom-24">
              <button
                type="button"
                onClick={goPrev}
                className="flex min-h-12 min-w-10 items-center justify-center text-4xl font-light leading-none text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)] transition-opacity hover:opacity-80 sm:min-h-14 sm:min-w-12 sm:text-5xl md:text-6xl"
                aria-label="Previous slide"
              >
                <span aria-hidden="true">‹</span>
              </button>
              <button
                type="button"
                onClick={goNext}
                className="flex min-h-12 min-w-10 items-center justify-center text-4xl font-light leading-none text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)] transition-opacity hover:opacity-80 sm:min-h-14 sm:min-w-12 sm:text-5xl md:text-6xl"
                aria-label="Next slide"
              >
                <span aria-hidden="true">›</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
