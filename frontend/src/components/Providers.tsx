"use client";

import AnalyticsPageView from "@/components/analytics/AnalyticsPageView";
import SmoothScroll from "@/components/SmoothScroll";
import TabFocusRefresh from "@/components/TabFocusRefresh";
import WelcomeLoginPopup from "@/components/WelcomeLoginPopup";
import { CartProvider } from "@/components/cart/CartProvider";
import { WishlistProvider } from "@/components/wishlist/WishlistProvider";
import type { ReactNode } from "react";

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <CartProvider>
      <WishlistProvider>
        <AnalyticsPageView />
        <SmoothScroll />
        <WelcomeLoginPopup />
        <TabFocusRefresh />
        {children}
      </WishlistProvider>
    </CartProvider>
  );
}
