// Run each app's Oxlint configuration before formatting the same files.
export default {
  "apps/api/**/*.{js,jsx,ts,tsx,mjs,cjs,mts,cts}": "node scripts/lint-staged-oxlint.mjs api",
  "apps/web/**/*.{js,jsx,ts,tsx,mjs,cjs,mts,cts}": "node scripts/lint-staged-oxlint.mjs web",
  "apps/worker/**/*.{js,jsx,ts,tsx,mjs,cjs,mts,cts}": "node scripts/lint-staged-oxlint.mjs worker",
  "*.{js,jsx,ts,tsx,mjs,cjs,mts,cts,json,md,mdx,yaml,yml,css,scss,html}": "prettier --write --ignore-unknown",
};
