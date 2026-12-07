export interface DuplicateMatchListing {
  id: string;
  sellerUserId: string;
  title: string;
  description: string;
  purpose: string;
  propertyTypeId: string;
  countryCode: string;
  stateCode: string;
  cityName: string;
  localityId: string | null;
  areaValue: string | null;
  areaSqmNormalized: string | null;
  areaUnit: string | null;
  areaBasis: string;
  imageHashes: string[];
}

export interface DuplicateMatchResult {
  similarityScore: number;
  matchedSignals: {
    sameSeller: boolean;
    sameLocality: boolean;
    areaSimilarity: number;
    titleSimilarity: number;
    descriptionSimilarity: number;
    imageSimilarity: number;
  };
}

function tokens(value: string): Set<string> {
  return new Set(
    value
      .normalize("NFKC")
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu) ?? [],
  );
}

function jaccardSimilarity(first: string, second: string): number {
  const firstTokens = tokens(first);
  const secondTokens = tokens(second);
  if (firstTokens.size === 0 || secondTokens.size === 0) return 0;
  const intersectionSize = [...firstTokens].filter((token) => secondTokens.has(token)).length;
  const unionSize = new Set([...firstTokens, ...secondTokens]).size;
  return intersectionSize / unionSize;
}

function areaSimilarity(first: DuplicateMatchListing, second: DuplicateMatchListing): number {
  if (first.areaBasis !== second.areaBasis) return 0;

  if (first.areaSqmNormalized !== null && second.areaSqmNormalized !== null) {
    const firstArea = Number(first.areaSqmNormalized);
    const secondArea = Number(second.areaSqmNormalized);
    const largest = Math.max(firstArea, secondArea);
    if (largest <= 0) return 0;
    return Math.max(0, 1 - Math.abs(firstArea - secondArea) / largest);
  }

  if (first.areaUnit !== second.areaUnit || first.areaValue === null || second.areaValue === null) {
    return 0;
  }
  const firstArea = Number(first.areaValue);
  const secondArea = Number(second.areaValue);
  const largest = Math.max(firstArea, secondArea);
  if (largest <= 0) return 0;
  return Math.max(0, 1 - Math.abs(firstArea - secondArea) / largest);
}

function hammingDistance(first: string, second: string): number {
  if (!/^[\da-f]{16}$/i.test(first) || !/^[\da-f]{16}$/i.test(second)) {
    throw new Error("Stored listing image perceptual hash is invalid");
  }
  let distance = 0;
  for (let index = 0; index < first.length; index += 1) {
    let bits = Number.parseInt(first[index], 16) ^ Number.parseInt(second[index], 16);
    while (bits !== 0) {
      distance += bits & 1;
      bits >>>= 1;
    }
  }
  return distance;
}

function imageSimilarity(firstHashes: string[], secondHashes: string[]): number {
  let bestSimilarity = 0;
  for (const firstHash of firstHashes) {
    for (const secondHash of secondHashes) {
      bestSimilarity = Math.max(bestSimilarity, 1 - hammingDistance(firstHash, secondHash) / 64);
    }
  }
  return bestSimilarity;
}

export function scoreDuplicateCandidate(
  submitted: DuplicateMatchListing,
  candidate: DuplicateMatchListing,
): DuplicateMatchResult | null {
  if (
    submitted.id === candidate.id ||
    submitted.countryCode !== candidate.countryCode ||
    submitted.stateCode !== candidate.stateCode ||
    submitted.cityName !== candidate.cityName ||
    submitted.purpose !== candidate.purpose ||
    submitted.propertyTypeId !== candidate.propertyTypeId
  ) {
    return null;
  }

  const sameLocality = submitted.localityId !== null && submitted.localityId === candidate.localityId;
  const area = areaSimilarity(submitted, candidate);
  const title = jaccardSimilarity(submitted.title, candidate.title);
  const description = jaccardSimilarity(submitted.description, candidate.description);
  const image = imageSimilarity(submitted.imageHashes, candidate.imageHashes);
  const hasLocationAnchor = sameLocality || area >= 0.85;
  const hasStrongMatch = title >= 0.55 || image >= 0.875;
  if (!hasLocationAnchor || !hasStrongMatch) return null;

  const score = Math.min(
    1,
    0.05 +
      (sameLocality ? 0.2 : 0) +
      0.1 +
      0.05 +
      title * 0.25 +
      description * 0.1 +
      area * 0.15 +
      image * 0.25 +
      (submitted.sellerUserId === candidate.sellerUserId ? 0.05 : 0),
  );
  if (score < 0.55) return null;

  return {
    similarityScore: Number(score.toFixed(4)),
    matchedSignals: {
      sameSeller: submitted.sellerUserId === candidate.sellerUserId,
      sameLocality,
      areaSimilarity: Number(area.toFixed(4)),
      titleSimilarity: Number(title.toFixed(4)),
      descriptionSimilarity: Number(description.toFixed(4)),
      imageSimilarity: Number(image.toFixed(4)),
    },
  };
}
