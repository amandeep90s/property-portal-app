ALTER TABLE "verification_documents"
  ADD COLUMN "superseded_at" TIMESTAMPTZ(6);

CREATE INDEX "verification_documents_verification_id_superseded_at_idx"
  ON "verification_documents"("verification_id", "superseded_at");
