import { assertLocalDatabase, runPrisma } from "./local-db.mjs";

assertLocalDatabase();
runPrisma(["db", "execute", "--file", "prisma/seed.sql"]);
