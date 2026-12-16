import type { Metadata } from "next";
import Link from "next/link";
import CustomDesignPoster from "@/components/CustomDesignPoster";
import { Cormorant_Garamond, Jost } from "@/lib/fonts";

const jost = Jost({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Our Custom Creations | Amit Ornaments",
  description:
    "Explore bespoke, made-to-order gold and diamond jewelry crafted from your sketches and specifications.",
};

const steps = [
  {
    number: "01",
    title: "Share Your Vision",
    description:
      "Upload a reference photo, sketch, or inspiration image along with your preferred gold purity, weight, and sizing.",
  },
  {
    number: "02",
    title: "CAD & Craftsmanship",
    description:
      "Our master artisans translate your concept into precise CAD proportions, stone settings, and hand-finished details.",
  },
  {
    number: "03",
    title: "Hallmarked Delivery",
    description:
      "Every custom piece undergoes strict quality inspection and BIS hallmarking before insured doorstep delivery.",
  },
];

export default function CustomCreationsPage() {
  return (
    <div className={`${jost.className} flex flex-1 flex-col bg-white`}>
      <section className="border-b border-zinc-200 bg-[#faf8f5] px-4 py-14 text-center sm:px-6 sm:py-20 lg:px-8">
        <div className="mx-auto max-w-3xl">
          <p className="text-[11px] font-light uppercase tracking-[0.28em] text-zinc-500">
            Bespoke Jewellery
          </p>
          <h1
            className={`${cormorant.className} mt-3 text-4xl font-normal tracking-wide text-zinc-950 sm:text-5xl md:text-6xl`}
          >
            Our Custom Creations
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm font-light leading-relaxed text-zinc-600 sm:text-base">
            From heirloom-inspired pendants to signature bridal sets and custom
            rings, we craft one-of-a-kind jewelry tailored to your exact vision.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/custom-design/details"
              className="rounded-none border border-zinc-950 bg-zinc-950 px-7 py-3 text-xs font-normal uppercase tracking-[0.2em] text-white transition-colors hover:bg-zinc-800"
            >
              Start Custom Order
            </Link>
            <Link
              href="/collections"
              className="rounded-none border border-zinc-900 px-7 py-3 text-xs font-normal uppercase tracking-[0.2em] text-zinc-900 transition-colors hover:bg-zinc-100"
            >
              Explore Collections
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          {steps.map((step) => (
            <div
              key={step.number}
              className="border border-zinc-200 bg-[#faf8f5]/60 p-6 sm:p-8"
            >
              <span className="text-[11px] font-light tracking-[0.26em] text-zinc-400">
                {step.number}
              </span>
              <h2 className="mt-3 text-base font-normal uppercase tracking-[0.16em] text-zinc-900">
                {step.title}
              </h2>
              <p className="mt-3 text-sm font-light leading-relaxed text-zinc-600">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      <CustomDesignPoster />
    </div>
  );
}
