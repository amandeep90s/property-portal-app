import { ReviewSubmissionForm } from "./review-submission-form";

export function UserReviewForm({ username }: { username: string }) {
  return <ReviewSubmissionForm contextType="USER" targetUsername={username} translationNamespace="ProfileReview" />;
}
