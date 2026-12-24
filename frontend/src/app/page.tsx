import AudienceCollections from "@/components/AudienceCollections";
import BisHallmarkSection from "@/components/BisHallmarkSection";
import Reels, { type ReelItem } from "@/components/Reels";
import HeroBanner from "@/components/HeroBanner";
import NewArrivals, { type ProductItem } from "@/components/NewArrivals";
import PromoBanner from "@/components/PromoBanner";
import PromoVideo from "@/components/PromoVideo";
import ShopByCategory from "@/components/ShopByCategory";
import TopStyles, { type TopStyleProduct } from "@/components/TopStyles";
import ShopByRecipient from "@/components/ShopByRecipient";
import { fetchHomepage } from "@/lib/homepageApi";

function mapProductCards(
  items: Awaited<ReturnType<typeof fetchHomepage>>["newArrivals"],
): ProductItem[] {
  return items.map((item) => ({
    id: item.id,
    name: item.name,
    href: item.href,
    image: item.image,
    alt: item.alt,
    price: item.price,
    metal: item.metal,
  }));
}

function mapTopStyles(
  items: Awaited<ReturnType<typeof fetchHomepage>>["topStyles"],
): TopStyleProduct[] {
  return items.map((item) => ({
    id: item.id,
    name: item.name,
    href: item.href,
    image: item.image,
    alt: item.alt,
    price: item.price,
    metal: item.metal,
  }));
}

function mapVideos(
  items: Awaited<ReturnType<typeof fetchHomepage>>["eleganceInMotion"],
): ReelItem[] {
  return items.map((item) => ({
    id: item.id,
    href: item.href,
    image: item.image,
    alt: item.alt,
    caption: item.caption ?? undefined,
    videoUrl: item.videoUrl,
  }));
}

export const revalidate = 60;

export default async function Home() {
  let homepage: Awaited<ReturnType<typeof fetchHomepage>> | null = null;
  try {
    homepage = await fetchHomepage();
  } catch {
    homepage = null;
  }

  const newArrivalItems =
    homepage && homepage.newArrivals.length > 0
      ? mapProductCards(homepage.newArrivals)
      : undefined;
  const topStyleItems =
    homepage && homepage.topStyles.length > 0
      ? mapTopStyles(homepage.topStyles)
      : undefined;
  const reelItems =
    homepage && homepage.eleganceInMotion.length > 0
      ? mapVideos(homepage.eleganceInMotion)
      : undefined;

  const heroBannerItems =
    homepage?.heroBanners && homepage.heroBanners.length > 0
      ? homepage.heroBanners
      : undefined;
  const categoryItems =
    homepage?.shopByCategory && homepage.shopByCategory.length > 0
      ? homepage.shopByCategory.map((item) => ({
          id: item.id,
          name: item.label || "Collection",
          href: item.href,
          image: item.image,
          alt: item.alt,
        }))
      : undefined;
  const promoBannerItem =
    homepage?.promoBanners && homepage.promoBanners.length > 0
      ? homepage.promoBanners[0]
      : undefined;
  const recipientItems =
    homepage?.shopByRecipient && homepage.shopByRecipient.length > 0
      ? homepage.shopByRecipient.map((item) => ({
          id: item.id,
          label: item.label || "Gift Collection",
          href: item.href,
          image: item.image,
          alt: item.alt,
        }))
      : undefined;
  const audienceItems =
    homepage?.audienceCollections && homepage.audienceCollections.length > 0
      ? homepage.audienceCollections.map((item) => ({
          id: item.id,
          label: item.label || "Collection",
          href: item.href,
          image: item.image,
          alt: item.alt,
        }))
      : undefined;

  return (
    <div className="flex flex-1 flex-col overflow-x-hidden">
      <HeroBanner items={heroBannerItems} />
      <ShopByCategory items={categoryItems} />
      <TopStyles items={topStyleItems} />
      <PromoBanner
        href={promoBannerItem?.href}
        image={promoBannerItem?.image}
        mobileImage={promoBannerItem?.mobileImage || promoBannerItem?.image}
        alt={promoBannerItem?.alt}
      />
      {/* <BisHallmarkSection /> */}
      <ShopByRecipient items={recipientItems} />
      <NewArrivals items={newArrivalItems} />
      <PromoVideo
        src={homepage?.promoSplit?.videoUrl || undefined}
        imageSrc={homepage?.promoSplit?.imageUrl || undefined}
        linkUrl={homepage?.promoSplit?.linkUrl || undefined}
        caption={homepage?.promoSplit?.caption || undefined}
      />
      <AudienceCollections items={audienceItems} />
      <Reels items={reelItems} />
    </div>
  );
}
