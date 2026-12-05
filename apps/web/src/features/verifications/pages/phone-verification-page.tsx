import { PlaceholderPage } from "@/features/workspace/components/placeholder-page";

export function PhoneVerificationPage() {
  return (
    <PlaceholderPage
      eyebrow="Customer workspace / Trust"
      title="Phone verification"
      description="A separate flow for confirming the phone number associated with your account."
      resources={[
        {
          method: "POST",
          path: "/api/v1/auth/otp/request",
          description: "Request a phone verification code.",
        },
        {
          method: "POST",
          path: "/api/v1/auth/otp/verify",
          description: "Confirm the code and complete phone verification.",
        },
      ]}
    />
  );
}
