/**
 * Runtime Google Fonts shim replacing `@/lib/fonts` build-time fetching,
 * which fails when Google Fonts returns extensionless font URLs.
 */

type FontOptions = {
  subsets?: string[];
  weight?: string | string[];
  style?: string | string[];
  display?: string;
  variable?: string;
};

type FontResult = {
  className: string;
  variable: string;
};

function createFont(className: string, defaultVariable: string) {
  return (options?: FontOptions): FontResult => ({
    className,
    variable: options?.variable ?? defaultVariable,
  });
}

export const Geist = createFont("font-geist-sans", "--font-geist-sans");
export const Geist_Mono = createFont("font-geist-mono", "--font-geist-mono");
export const Jost = createFont("font-jost", "--font-jost");
export const Great_Vibes = createFont("font-great-vibes", "--font-great-vibes");
export const Playfair_Display = createFont(
  "font-playfair-display",
  "--font-playfair-display",
);
export const Cormorant_Garamond = createFont(
  "font-cormorant-garamond",
  "--font-cormorant-garamond",
);
