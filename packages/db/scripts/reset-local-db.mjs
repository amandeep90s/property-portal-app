import { assertLocalDatabase, runPrisma } from "./local-db.mjs";

assertLocalDatabase({ destructive: true });
runPrisma(["migrate", "reset", "--force"]);
runPrisma(["db", "seed"]);
