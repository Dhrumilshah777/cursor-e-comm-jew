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

export type AudienceCollection = {
  id: string;
  label: string;
  href: string;
  image: string;
  alt: string;
};

const collections: AudienceCollection[] = [
  {
    id: "mens",
    label: "Men's Collection",
    href: "/collections/mens",
    image:
      "https://i.pinimg.com/1200x/68/03/68/680368afb5ddc5a9759a847ad600afaa.jpg",
    alt: "Men's jewelry collection",
  },
  {
    id: "womens",
    label: "Women's Collection",
    href: "/collections/womens",
    image:
      "https://i.pinimg.com/736x/57/21/fc/5721fc3ccfc5381ff09c753bc11692d1.jpg",
    alt: "Women's jewelry collection",
  },
  {
    id: "kids",
    label: "Kids Collection",
    href: "/collections/kids",
    image:
      "https://i.pinimg.com/1200x/89/46/14/8946149ece712e63fd4cd89e3d051dbc.jpg",
    alt: "Kids jewelry collection",
  },
];

function CollectionCard({ item }: { item: AudienceCollection }) {
  return (
    <Link
      href={item.href}
      className="group relative block h-[380px] w-[76%] shrink-0 snap-start overflow-hidden bg-zinc-200 shadow-[0_10px_30px_rgba(0,0,0,0.08)] sm:h-[400px] sm:w-full lg:h-[460px]"
    >
      <Image
        src={getOptimizedImageSrc(item.image, 1000, 90)}
        alt={item.alt}
        fill
        className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        sizes="(max-width: 640px) 100vw, 33vw"
        quality={90}
        unoptimized={isImageKitUrl(item.image)}
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 via-black/25 to-transparent px-4 pb-7 pt-20 text-center sm:px-5 sm:pb-8 sm:pt-24"
        aria-hidden="true"
      >
        <p
          className={`${jost.className} text-lg font-light uppercase tracking-[0.12em] text-white sm:text-xl sm:tracking-[0.16em] md:text-2xl`}
        >
          {item.label}
        </p>
        <div className="mx-auto mt-3 h-px w-9 bg-white/85 sm:mt-3.5 sm:w-10" />
      </div>
    </Link>
  );
}

export default function AudienceCollections({
  items = collections,
}: {
  items?: AudienceCollection[];
}) {
  return (
    <section
      className={`${jost.className} w-full bg-[#f5f1ed] px-0 py-12 sm:px-6 sm:py-16 md:py-20 lg:px-8 lg:py-24`}
      aria-labelledby="audience-collections-heading"
    >
      <div className="mx-auto mb-8 max-w-7xl px-4 text-center sm:mb-12 sm:px-0 md:mb-14 lg:mb-16">
        <h2
          id="audience-collections-heading"
          className="text-2xl font-light tracking-wide text-zinc-950 min-[480px]:text-3xl sm:text-4xl md:text-[2.75rem] lg:text-5xl"
        >
          The Collections Edit
        </h2>
        <p className="mx-auto mt-3 max-w-md px-2 text-xs font-normal tracking-[0.1em] text-zinc-600 min-[480px]:mt-4 min-[480px]:max-w-xl min-[480px]:text-sm min-[480px]:tracking-[0.12em] sm:mt-5 sm:text-base">
          Explore thoughtfully curated jewellery for men, women and little ones.
        </p>
      </div>

      <div className="mx-auto flex w-full max-w-7xl snap-x snap-mandatory scroll-px-4 gap-3.5 overflow-x-auto px-4 sm:grid sm:grid-cols-3 sm:gap-5 sm:overflow-visible sm:px-0 lg:gap-6">
        {items.map((item) => (
          <CollectionCard key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}
