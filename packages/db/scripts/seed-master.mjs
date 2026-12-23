import { assertLocalDatabase, runPrisma } from "./local-db.mjs";

assertLocalDatabase();
runPrisma(["db", "execute", "--file", "prisma/seed-master.sql"]);
console.log(
  "Master data seeded: property types, service categories and Pathankot localities.",
);
