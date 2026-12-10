import { formatInrAmount } from "@/lib/format-inr";

export function formatListingPrice(price: string | null, locale: string, priceOnRequest: string): string {
  return price === null ? priceOnRequest : formatInrAmount(price, locale);
}
