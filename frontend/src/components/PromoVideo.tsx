import Image from "next/image";
import Link from "next/link";
import { Jost } from "@/lib/fonts";
import {
  getOptimizedImageSrc,
  isImageKitUrl,
} from "@/lib/imageOptimization";

const jost = Jost({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  display: "swap",
});

const VIDEO_SRC =
  "https://ik.imagekit.io/dqel2bwws/Jewelry%20Images/4k%20video%20Desigend%20to%20be%20worn.mp4";
const RIGHT_IMAGE_SRC =
  "https://ik.imagekit.io/dqel2bwws/Jewelry%20Images/Designed%20to%20be%20worn-2.png";

export default function PromoVideo({
  src = VIDEO_SRC,
  imageSrc = RIGHT_IMAGE_SRC,
  linkUrl = "/collections/earrings",
  caption = "Signature Earrings",
}: {
  src?: string;
  imageSrc?: string;
  linkUrl?: string;
  caption?: string;
}) {
  return (
    <section
      className={`${jost.className} w-full bg-white`}
      aria-label="Promotional showcase"
    >
      <div className="grid w-full grid-cols-1 md:grid-cols-2">
        {/* Left 50% — Video */}
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-zinc-900 md:aspect-auto md:h-[520px] lg:h-[600px]">
          <video
            className="h-full w-full object-cover"
            src={src}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
          />
          <div
            className="pointer-events-none absolute inset-0 bg-black/25"
            aria-hidden="true"
          />
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-6 pt-10 text-center text-white sm:pt-12 md:pt-0">
            <h2 className="text-2xl font-light leading-tight tracking-wide sm:text-3xl lg:text-4xl">
              Designed to Be Worn
              <span className="mt-1 block">Every Day</span>
            </h2>
            <Link
              href="/new-arrivals"
              className="mt-6 inline-block rounded-full bg-white px-7 py-3 text-xs font-normal tracking-wide text-zinc-950 transition hover:bg-zinc-100"
            >
              Discover New Arrivals
            </Link>
          </div>
        </div>

        {/* Right 50% — Featured Image */}
        <Link
          href={linkUrl}
          className="group relative block aspect-[4/3] w-full overflow-hidden bg-zinc-100 md:aspect-auto md:h-[520px] lg:h-[600px]"
        >
          <Image
            src={getOptimizedImageSrc(imageSrc, 1200, 90)}
            alt={caption}
            fill
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            sizes="(max-width: 768px) 100vw, 50vw"
            quality={90}
            unoptimized={isImageKitUrl(imageSrc)}
          />
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/50 via-black/15 to-transparent px-6 pb-7 pt-16 text-center text-white"
            aria-hidden="true"
          >
            <p className="text-xs font-light uppercase tracking-[0.2em]">
              {caption}
            </p>
            <p className="mt-1 text-xs font-normal tracking-wider text-white/90">
              Explore Collection
            </p>
          </div>
        </Link>
      </div>
    </section>
  );
}
