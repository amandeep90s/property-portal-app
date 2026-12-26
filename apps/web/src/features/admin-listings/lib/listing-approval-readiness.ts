type ApprovalEvidence = {
  identityVerified: boolean;
  authorityAttestedAt: string | null;
  authorityStatus: string | null;
  photoCount: number;
};

export type GalleryLoadState = { version: number; results: Record<string, "loaded" | "failed"> };

export function recordGalleryImageResult(
  previous: GalleryLoadState,
  version: number,
  imageId: string,
  failed: boolean,
): GalleryLoadState {
  if (previous.version > version) return previous;
  const sameVersion = previous.version === version;
  return {
    version,
    results: {
      ...(sameVersion ? previous.results : {}),
      [imageId]: failed || (sameVersion && previous.results[imageId] === "failed") ? "failed" : "loaded",
    },
  };
}

export function isGalleryAvailable(state: GalleryLoadState, version: number, imageIds: string[], queryFailed: boolean) {
  return (
    !queryFailed &&
    imageIds.length > 0 &&
    state.version === version &&
    imageIds.every((id) => state.results[id] === "loaded")
  );
}

// The API rechecks all publication requirements when the decision is submitted.
export function canAttemptListingApproval(listing: ApprovalEvidence, galleryAvailable: boolean) {
  return (
    listing.identityVerified &&
    (listing.authorityAttestedAt !== null || listing.authorityStatus === "APPROVED") &&
    listing.photoCount > 0 &&
    galleryAvailable
  );
}
