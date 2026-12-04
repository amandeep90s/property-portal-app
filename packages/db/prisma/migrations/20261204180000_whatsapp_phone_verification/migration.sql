ALTER TABLE "otp_requests"
  ADD COLUMN "whatsapp_opt_in_at" TIMESTAMPTZ(6),
  ADD COLUMN "whatsapp_opt_in_version" VARCHAR(80);
