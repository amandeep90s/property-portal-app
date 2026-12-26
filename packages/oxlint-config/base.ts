import { fileURLToPath } from "node:url";

const baseConfig = {
  plugins: ["eslint", "typescript", "unicorn", "oxc"],
  jsPlugins: [fileURLToPath(import.meta.resolve("eslint-plugin-simple-import-sort"))],
  categories: {
    correctness: "error",
  },
  env: {
    node: true,
  },
  ignorePatterns: ["**/.next/**", "**/dist/**", "**/node_modules/**"],
  rules: {
    "typescript/no-explicit-any": "off",
    "simple-import-sort/imports": [
      "error",
      {
        groups: [["^\\u0000"], ["^node:"], ["^(?!@repo/|@/|node:)@?\\w"], ["^@repo/", "^@/"], ["^\\."]],
      },
    ],
  },
};

export default baseConfig;
