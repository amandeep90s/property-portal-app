import { ReviewSubmissionForm } from "./review-submission-form";

export function ListingReviewForm({ listingId }: { listingId: string }) {
  return <ReviewSubmissionForm contextType="LISTING" contextId={listingId} translationNamespace="ListingReview" />;
}
