import { ReviewSubmissionForm } from "./review-submission-form";

export function ServiceReviewForm({ serviceId }: { serviceId: string }) {
  return <ReviewSubmissionForm contextType="SERVICE" contextId={serviceId} translationNamespace="ServiceReview" />;
}
