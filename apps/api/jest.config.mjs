export default {
  testEnvironment: "node",
  testMatch: ["<rootDir>/test/**/*.test.mjs"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/dist/$1",
    "^@nestjs/throttler$": "<rootDir>/test/mocks/nestjs-throttler.mjs",
  },
  transform: {},
};
