"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const WHEEL_MULTIPLIER = 0.65;
const LERP_FACTOR = 0.1;

function hasScrollableAncestor(target: EventTarget | null): boolean {
  let node = target instanceof HTMLElement ? target : null;
  while (node && node !== document.body && node !== document.documentElement) {
    const style = window.getComputedStyle(node);
    const overflowY = style.overflowY;
    const canScrollY =
      (overflowY === "auto" || overflowY === "scroll") &&
      node.scrollHeight > node.clientHeight;
    if (canScrollY) return true;
    node = node.parentElement;
  }
  return false;
}

export default function SmoothScroll() {
  const pathname = usePathname();

  useEffect(() => {
    if (
      pathname?.startsWith("/admin") ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      window.matchMedia("(pointer: coarse)").matches
    ) {
      return;
    }

    let currentY = window.scrollY;
    let targetY = window.scrollY;
    let rafId = 0;
    let animating = false;

    const getMaxScroll = () =>
      Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight,
      );

    const step = () => {
      const diff = targetY - currentY;
      if (Math.abs(diff) < 0.5) {
        currentY = targetY;
        window.scrollTo(0, targetY);
        animating = false;
        rafId = 0;
        return;
      }

      currentY += diff * LERP_FACTOR;
      window.scrollTo(0, currentY);
      rafId = window.requestAnimationFrame(step);
    };

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      if (document.body.style.overflow === "hidden") return;
      if (hasScrollableAncestor(event.target)) return;

      event.preventDefault();

      if (!animating) {
        currentY = window.scrollY;
        targetY = window.scrollY;
      }

      const delta =
        event.deltaMode === 1
          ? event.deltaY * 32
          : event.deltaMode === 2
            ? event.deltaY * window.innerHeight
            : event.deltaY;

      targetY = Math.min(
        getMaxScroll(),
        Math.max(0, targetY + delta * WHEEL_MULTIPLIER),
      );

      if (!animating) {
        animating = true;
        rafId = window.requestAnimationFrame(step);
      }
    };

    const onScroll = () => {
      if (!animating) {
        currentY = window.scrollY;
        targetY = window.scrollY;
      }
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [pathname]);

  return null;
}
