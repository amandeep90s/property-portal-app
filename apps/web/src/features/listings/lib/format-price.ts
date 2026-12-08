export function formatListingPrice(price: string | null, locale: string, priceOnRequest: string): string {
  return price === null
    ? priceOnRequest
    : new Intl.NumberFormat(locale, {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
      }).format(BigInt(price));
}
