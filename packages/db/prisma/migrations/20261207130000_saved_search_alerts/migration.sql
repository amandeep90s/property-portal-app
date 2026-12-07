ALTER TABLE "saved_searches"
  ADD COLUMN "last_checked_at" TIMESTAMPTZ(6);

UPDATE "saved_searches"
SET "last_checked_at" = COALESCE("last_notified_at", "created_at")
WHERE "alert_frequency" <> 'OFF';

CREATE INDEX "saved_searches_alert_frequency_last_checked_at_idx"
  ON "saved_searches"("alert_frequency", "last_checked_at");
