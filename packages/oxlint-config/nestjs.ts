import baseConfig from "./base.ts";

const nestjsConfig = {
  ...baseConfig,
  plugins: [...baseConfig.plugins, "node"],
  options: {
    typeAware: true,
  },
  rules: {
    ...baseConfig.rules,
    "typescript/no-floating-promises": "error",
  },
};

export default nestjsConfig;
