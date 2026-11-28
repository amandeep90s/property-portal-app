const baseConfig = {
  plugins: ["eslint", "typescript", "unicorn", "oxc"],
  categories: {
    correctness: "error",
  },
  env: {
    node: true,
  },
  ignorePatterns: ["**/.next/**", "**/dist/**", "**/node_modules/**"],
  rules: {
    "typescript/no-explicit-any": "off",
  },
};

export default baseConfig;
