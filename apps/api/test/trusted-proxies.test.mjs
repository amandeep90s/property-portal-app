import { parseTrustedProxies } from "@/common/trusted-proxies.js";

describe("trusted proxy configuration", () => {
  test("does not trust forwarded addresses by default", () => {
    expect(parseTrustedProxies(undefined)).toEqual([]);
    expect(parseTrustedProxies("  ")).toEqual([]);
  });

  test("parses an explicit proxy allowlist", () => {
    expect(parseTrustedProxies("10.0.0.1, 2001:db8::/32")).toEqual(["10.0.0.1", "2001:db8::/32"]);
  });

  test.each(["10.0.0.1,", "*,10.0.0.1", "true"])("rejects unsafe configuration %s", (value) => {
    expect(() => parseTrustedProxies(value)).toThrow();
  });
});
