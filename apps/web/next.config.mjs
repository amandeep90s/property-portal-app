import createNextIntlPlugin from "next-intl/plugin";

import { loadRootEnv } from "./load-root-env.mjs";

loadRootEnv();

/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
};

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

export default withNextIntl(nextConfig);
