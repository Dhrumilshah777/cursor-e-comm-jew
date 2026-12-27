"use client";

import {
  getOptimizedImageSrc,
  isImageKitUrl,
} from "@/lib/imageOptimization";
import Image from "next/image";
import { useState } from "react";

function isExternalImage(src: string): boolean {
  return src.startsWith("http");
}

export default function ProductImageGallery({
  images,
  alt,
}: {
  images: string[];
  alt: string;
}) {
  const safe = images.length > 0 ? images : [];
  const [active, setActive] = useState(0);
  const [hoverZoom, setHoverZoom] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const mainSrc = safe[active] ?? safe[0];
  const hasThumbs = safe.length > 1;

  if (!mainSrc) {
    return (
      <div className="flex aspect-square w-full items-center justify-center bg-zinc-100 text-xs uppercase tracking-widest text-zinc-400">
        No image
      </div>
    );
  }

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.min(
      100,
      Math.max(0, ((event.clientX - rect.left) / rect.width) * 100),
    );
    const y = Math.min(
      100,
      Math.max(0, ((event.clientY - rect.top) / rect.height) * 100),
    );
    setZoomOrigin({ x, y });
  };

  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      <div
        onMouseEnter={(e) => {
          handleMouseMove(e);
          setHoverZoom(true);
        }}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => {
          setHoverZoom(false);
          setZoomOrigin({ x: 50, y: 50 });
        }}
        className="relative aspect-square w-full cursor-zoom-in overflow-hidden bg-zinc-100"
        aria-label={alt}
      >
        <Image
          src={getOptimizedImageSrc(mainSrc, 1200, 95)}
          alt={alt}
          fill
          className="object-cover transition-transform duration-200 ease-out"
          style={{
            transform: hoverZoom ? "scale(2)" : "scale(1)",
            transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
          }}
          sizes="(max-width: 1024px) 100vw, 45vw"
          priority
          quality={95}
          unoptimized={!isExternalImage(mainSrc) || isImageKitUrl(mainSrc)}
        />
      </div>

      {hasThumbs ? (
        <div className="flex gap-2 overflow-x-auto pb-0.5 sm:gap-2.5">
          {safe.map((src, i) => (
            <button
              key={`${src}-${i}`}
              type="button"
              onClick={() => setActive(i)}
              className={`relative h-14 w-14 shrink-0 cursor-pointer overflow-hidden bg-zinc-100 sm:h-[4.75rem] sm:w-[4.75rem] ${
                active === i
                  ? "border-2 border-zinc-900"
                  : "border border-zinc-200 hover:border-zinc-400"
              }`}
              aria-label={i === 0 ? alt : `${alt} — view ${i + 1}`}
              aria-pressed={active === i}
            >
              <Image
                src={getOptimizedImageSrc(src, 160, 90)}
                alt=""
                fill
                className="object-cover"
                sizes="76px"
                quality={90}
                unoptimized={!isExternalImage(src) || isImageKitUrl(src)}
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
