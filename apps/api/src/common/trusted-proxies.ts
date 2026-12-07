export function parseTrustedProxies(value: string | undefined): string[] {
  if (!value?.trim()) {
    return [];
  }

  const proxies = value.split(",").map((proxy) => proxy.trim());
  if (proxies.some((proxy) => proxy.length === 0)) {
    throw new Error("TRUSTED_PROXIES must contain only non-empty proxy addresses");
  }
  if (proxies.some((proxy) => proxy === "*" || /^(true|false)$/i.test(proxy))) {
    throw new Error("TRUSTED_PROXIES must use explicit proxy addresses, not a wildcard or boolean");
  }

  return proxies;
}
