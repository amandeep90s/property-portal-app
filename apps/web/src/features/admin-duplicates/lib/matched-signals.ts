const booleanSignals = ["sameSeller", "sameLocality"] as const;
const similaritySignals = ["areaSimilarity", "titleSimilarity", "descriptionSimilarity", "imageSimilarity"] as const;

export type MatchedSignal =
  | { name: (typeof booleanSignals)[number]; value: boolean }
  | { name: (typeof similaritySignals)[number]; value: number };

export function isMatchOutdated(input: unknown): boolean {
  return (
    typeof input === "object" &&
    input !== null &&
    !Array.isArray(input) &&
    "matchOutdated" in input &&
    input.matchOutdated === true
  );
}

export function getMatchedSignals(input: unknown): MatchedSignal[] {
  if (typeof input !== "object" || input === null || Array.isArray(input)) return [];
  const values = new Map<string, unknown>(Object.entries(input));
  const signals: MatchedSignal[] = [];
  for (const name of booleanSignals) {
    const value = values.get(name);
    if (typeof value === "boolean") signals.push({ name, value });
  }
  for (const name of similaritySignals) {
    const value = values.get(name);
    if (typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1) {
      signals.push({ name, value });
    }
  }
  return signals;
}
