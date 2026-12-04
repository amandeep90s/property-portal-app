import { assertLocalDatabase, runPrisma } from "./local-db.mjs";

assertLocalDatabase();
runPrisma(["migrate", "deploy"]);
runPrisma(["db", "seed"]);
