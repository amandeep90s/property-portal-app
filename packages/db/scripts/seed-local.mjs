import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { assertLocalDatabase, runPrisma } from "./local-db.mjs";
import {
  parseDemoListingCount,
  renderDemoSeedSql,
} from "./demo-seed-config.mjs";

assertLocalDatabase();
const listingCount = parseDemoListingCount(process.env.DEMO_LISTING_COUNT);
runPrisma(["db", "execute", "--file", "prisma/seed.sql"]);
const demoSeedSql = readFileSync(
  fileURLToPath(new URL("../prisma/seed-demo.sql", import.meta.url)),
  "utf8",
);
runPrisma(["db", "execute", "--stdin"], {
  input: renderDemoSeedSql(demoSeedSql, listingCount),
});
