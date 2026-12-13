import Image from "next/image";
import Link from "next/link";
import { Cormorant_Garamond, Jost } from "next/font/google";
import {
  getOptimizedImageSrc,
  isImageKitUrl,
} from "@/lib/imageOptimization";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["italic"],
  display: "swap",
});

const jost = Jost({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  display: "swap",
});

export default function PromoBanner({
  href = "/collections",
  image = "https://ik.imagekit.io/dqel2bwws/Jewelry%20Images/Peak%20Detailing%20Poster-Desktop.png",
  mobileImage = "https://ik.imagekit.io/dqel2bwws/Jewelry%20Images/Peak%20Detailing%20Poster-Mobile.png",
  alt = "The Art of Peak Detailing — intricate gold and diamond jewelry",
}: {
  href?: string;
  image?: string;
  mobileImage?: string;
  alt?: string;
}) {
  return (
    <section
      className={`${jost.className} w-full bg-white py-6 sm:py-8`}
      aria-label="Promotional banner"
    >
      <Link
        href={href}
        className="group relative block w-full overflow-hidden bg-[#f2d6c1]"
      >
        <div className="relative aspect-[3/4] w-full md:aspect-[2/1]">
          <Image
            src={getOptimizedImageSrc(mobileImage, 1000, 90)}
            alt={alt}
            fill
            className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.02] md:hidden"
            sizes="100vw"
            quality={90}
            unoptimized={isImageKitUrl(mobileImage)}
          />
          <Image
            src={getOptimizedImageSrc(image, 1600, 90)}
            alt={alt}
            fill
            className="hidden object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.02] md:block"
            sizes="(max-width: 1280px) 100vw, 1280px"
            quality={90}
            unoptimized={isImageKitUrl(image)}
          />

          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#f3d8c4]/85 via-[#f3d8c4]/45 to-transparent sm:from-[#f3d8c4]/40 sm:via-transparent"
            aria-hidden="true"
          />

          <div className="relative z-10 flex h-full w-full items-center px-5 sm:px-10 md:px-14 lg:mx-auto lg:max-w-7xl lg:px-16">
            <div className="flex max-w-[15.5rem] flex-col items-center text-center sm:max-w-sm md:max-w-md lg:w-[46%] lg:max-w-lg">
              <p className="text-[10px] font-normal uppercase tracking-[0.26em] text-[#241914] sm:text-xs sm:tracking-[0.3em] md:text-sm">
                The Art Of
              </p>

              <h2
                className={`${cormorant.className} mt-1 text-3xl leading-[1.05] font-normal italic text-[#1a110e] sm:mt-1.5 sm:text-4xl md:text-5xl lg:text-[3.5rem]`}
              >
                Peak Detailing
              </h2>

              <div
                className="my-2.5 flex w-28 items-center justify-center gap-2 sm:my-3.5 sm:w-40 md:w-48"
                aria-hidden="true"
              >
                <span className="h-px flex-1 bg-[#2b1f1a]/45" />
                <span className="text-[9px] leading-none text-[#2b1f1a]/80">
                  ✦
                </span>
                <span className="h-px flex-1 bg-[#2b1f1a]/45" />
              </div>

              <p className="text-[9px] font-normal uppercase leading-relaxed tracking-[0.18em] text-[#2a1e18] sm:text-[11px] sm:tracking-[0.22em] md:text-xs">
                Intricate Craftsmanship,
                <br />
                In Every Curve, Stone And Finish.
              </p>

              <span className="mt-3.5 inline-block rounded-none border border-[#2b1f1a]/75 px-4 py-1.5 text-[9px] font-normal uppercase tracking-[0.2em] text-[#1f1612] transition-colors group-hover:bg-[#1f1612] group-hover:text-white sm:mt-5 sm:px-6 sm:py-2 sm:text-[11px] sm:tracking-[0.22em]">
                Explore Collection
              </span>
            </div>
          </div>
        </div>
      </Link>
    </section>
  );
}
