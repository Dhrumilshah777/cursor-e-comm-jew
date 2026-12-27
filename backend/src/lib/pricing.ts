import {
  getGoldRatePerGramForPurity,
} from "./goldRates.js";

export type GoldPurity = "9kt" | "12kt" | "14kt" | "18kt" | "22kt";

export type MakingChargeType = "percentage" | "fixed";

export type ProductMakingCharge = {
  type: MakingChargeType;
  value: number;
};

export type PriceBreakup = {
  netWeightGrams: number;
  pricePerGram: number;
  purity: GoldPurity;
  goldValue: number;
  makingCharge: number;
  makingChargeDisplay: string;
  subtotal: number;
  gst: number;
  gstPercent: number;
  total: number;
};

export const goldRatePerGram: Record<GoldPurity, number> = {
  get "9kt"() {
    return getGoldRatePerGramForPurity("9kt");
  },
  get "12kt"() {
    return getGoldRatePerGramForPurity("12kt");
  },
  get "14kt"() {
    return getGoldRatePerGramForPurity("14kt");
  },
  get "18kt"() {
    return getGoldRatePerGramForPurity("18kt");
  },
  get "22kt"() {
    return getGoldRatePerGramForPurity("22kt");
  },
};

export const DEFAULT_GST_PERCENT = 3;

/** Drops the final rupee digit (e.g. 366708 → 36670). */
export function removeLastPriceDigit(amount: number): number {
  const whole = Math.round(amount);
  if (whole < 10) return whole;
  return Math.floor(whole / 10);
}

export function calculatePriceBreakup(input: {
  netWeightGrams: number;
  purity: GoldPurity;
  makingCharge: ProductMakingCharge;
  gstPercent?: number;
  pricePerGram?: number;
}): PriceBreakup {
  const pricePerGram = input.pricePerGram ?? goldRatePerGram[input.purity];
  const gstPercent = input.gstPercent ?? DEFAULT_GST_PERCENT;

  const goldValue = input.netWeightGrams * pricePerGram;

  let makingCharge: number;
  let makingChargeDisplay: string;

  if (input.makingCharge.type === "percentage") {
    makingCharge = goldValue * (input.makingCharge.value / 100);
    makingChargeDisplay = `${formatPercent(input.makingCharge.value)}%`;
  } else {
    makingCharge = input.makingCharge.value;
    makingChargeDisplay = formatINR(input.makingCharge.value);
  }

  const subtotal = goldValue + makingCharge;
  const gst = subtotal * (gstPercent / 100);
  const total = subtotal + gst;

  return {
    netWeightGrams: input.netWeightGrams,
    pricePerGram: removeLastPriceDigit(pricePerGram),
    purity: input.purity,
    goldValue: removeLastPriceDigit(goldValue),
    makingCharge: removeLastPriceDigit(makingCharge),
    makingChargeDisplay,
    subtotal: removeLastPriceDigit(subtotal),
    gst: removeLastPriceDigit(gst),
    gstPercent,
    total: removeLastPriceDigit(total),
  };
}

function formatPercent(value: number): string {
  const rounded = Math.round(value * 1000) / 1000;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

export function purityFromDb(purity: string): GoldPurity {
  const map: Record<string, GoldPurity> = {
    KT_9: "9kt",
    KT_12: "12kt",
    KT_14: "14kt",
    KT_18: "18kt",
    KT_22: "22kt",
  };
  return map[purity] ?? "18kt";
}

export function purityToDb(
  purity: GoldPurity | string,
): "KT_9" | "KT_12" | "KT_14" | "KT_18" | "KT_22" {
  const normalized = purity.toLowerCase().replace(/\s/g, "");
  if (normalized === "9kt" || normalized === "kt_9") return "KT_9";
  if (normalized === "12kt" || normalized === "kt_12") return "KT_12";
  if (normalized === "14kt" || normalized === "kt_14") return "KT_14";
  if (normalized === "22kt" || normalized === "kt_22") return "KT_22";
  return "KT_18";
}

export function metalToDb(
  metal: string,
): "YELLOW_GOLD" | "ROSE_GOLD" | "WHITE_GOLD" {
  const key = metal.toUpperCase().replace(/\s+/g, "_");
  if (key === "ROSE_GOLD") return "ROSE_GOLD";
  if (key === "WHITE_GOLD") return "WHITE_GOLD";
  return "YELLOW_GOLD";
}

export function makingChargeFromDb(
  kind: "PERCENTAGE" | "FIXED",
  value: { toString(): string },
): ProductMakingCharge {
  return {
    type: kind === "PERCENTAGE" ? "percentage" : "fixed",
    value: Number.parseFloat(value.toString()),
  };
}

/** Live selling price in paise — fixedPricePaise overrides weight calculation when set. */
export function calculateProductPricePaise(input: {
  fixedPricePaise?: number | null;
  weightGrams: { toString(): string };
  purity: string;
  makingChargeKind: "PERCENTAGE" | "FIXED";
  makingChargeValue: { toString(): string };
  gstPercent: number;
}): number {
  if (input.fixedPricePaise != null && input.fixedPricePaise > 0) {
    return input.fixedPricePaise;
  }
  const breakup = calculatePriceBreakup({
    netWeightGrams: Number.parseFloat(input.weightGrams.toString()),
    purity: purityFromDb(input.purity),
    makingCharge: makingChargeFromDb(
      input.makingChargeKind,
      input.makingChargeValue,
    ),
    gstPercent: input.gstPercent,
  });
  return Math.round(breakup.total * 100);
}
