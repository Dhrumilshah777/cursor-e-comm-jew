export type GoldPurity = "9kt" | "12kt" | "14kt" | "18kt" | "22kt";

export const PURITY_FACTOR_FROM_24KT: Record<GoldPurity, number> = {
  "22kt": 0.916,
  "18kt": 0.75,
  "14kt": 14 / 24,
  "12kt": 12 / 24,
  "9kt": 9 / 24,
};

export const DEFAULT_RATE_24KT_RUPEES_PER_GRAM = 8952;

export function deriveGoldRatesFrom24kt(
  rate24ktRupeesPerGram: number,
): Record<GoldPurity, number> {
  return {
    "22kt": rate24ktRupeesPerGram * PURITY_FACTOR_FROM_24KT["22kt"],
    "18kt": rate24ktRupeesPerGram * PURITY_FACTOR_FROM_24KT["18kt"],
    "14kt": rate24ktRupeesPerGram * PURITY_FACTOR_FROM_24KT["14kt"],
    "12kt": rate24ktRupeesPerGram * PURITY_FACTOR_FROM_24KT["12kt"],
    "9kt": rate24ktRupeesPerGram * PURITY_FACTOR_FROM_24KT["9kt"],
  };
}

export type GoldRates = {
  rate24ktPerGram: number;
  derivedRates: Record<GoldPurity, number>;
  purityFactors: Record<GoldPurity, number>;
};

export function buildGoldRates(rate24ktPerGram: number): GoldRates {
  return {
    rate24ktPerGram,
    derivedRates: deriveGoldRatesFrom24kt(rate24ktPerGram),
    purityFactors: { ...PURITY_FACTOR_FROM_24KT },
  };
}

export function getDefaultGoldRates(): GoldRates {
  return buildGoldRates(DEFAULT_RATE_24KT_RUPEES_PER_GRAM);
}
