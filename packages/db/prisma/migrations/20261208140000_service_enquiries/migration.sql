CREATE TABLE "service_enquiries" (
  "id" UUID NOT NULL,
  "service_id" UUID NOT NULL,
  "provider_user_id" UUID NOT NULL,
  "customer_user_id" UUID NOT NULL,
  "message" TEXT,
  "consent" BOOLEAN NOT NULL,
  "consent_at" TIMESTAMPTZ(6) NOT NULL,
  "consent_notice_version" VARCHAR(80) NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "service_enquiries_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "service_enquiries_service_id_fkey"
    FOREIGN KEY ("service_id") REFERENCES "services"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "service_enquiries_provider_user_id_fkey"
    FOREIGN KEY ("provider_user_id") REFERENCES "users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "service_enquiries_customer_user_id_fkey"
    FOREIGN KEY ("customer_user_id") REFERENCES "users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "service_enquiries_consent_notice_version_check"
    CHECK (length(trim("consent_notice_version")) > 0),
  CONSTRAINT "service_enquiries_consent_check"
    CHECK ("consent" = true),
  CONSTRAINT "service_enquiries_message_length_check"
    CHECK ("message" IS NULL OR length("message") <= 2000)
);

CREATE INDEX "service_enquiries_provider_user_id_created_at_idx"
  ON "service_enquiries"("provider_user_id", "created_at");
CREATE INDEX "service_enquiries_service_id_customer_user_id_created_at_idx"
  ON "service_enquiries"("service_id", "customer_user_id", "created_at");
