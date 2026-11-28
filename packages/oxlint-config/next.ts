import baseConfig from "./base.ts";

const nextConfig = {
  ...baseConfig,
  plugins: [...baseConfig.plugins, "react", "jsx-a11y", "nextjs"],
  env: {
    ...baseConfig.env,
    browser: true,
  },
  rules: {
    ...baseConfig.rules,
    "jsx-a11y/click-events-have-key-events": "off",
    "jsx-a11y/label-has-associated-control": "off",
    "jsx-a11y/no-noninteractive-element-interactions": "off",
    "jsx-a11y/no-noninteractive-tabindex": "off",
    "jsx-a11y/prefer-tag-over-role": "off",
  },
};

export default nextConfig;
