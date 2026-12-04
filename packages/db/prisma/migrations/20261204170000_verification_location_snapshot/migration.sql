ALTER TABLE "user_verifications"
  ADD COLUMN "country_code" CHAR(2),
  ADD COLUMN "state_code" VARCHAR(12),
  ADD COLUMN "city_name" VARCHAR(120),
  ADD CONSTRAINT "user_verifications_location_complete" CHECK (
    ("country_code" IS NULL AND "state_code" IS NULL AND "city_name" IS NULL)
    OR
    ("country_code" IS NOT NULL AND length(trim("country_code")) = 2
      AND "state_code" IS NOT NULL AND length(trim("state_code")) > 0
      AND "city_name" IS NOT NULL AND length(trim("city_name")) > 0)
  );

CREATE INDEX "user_verifications_country_code_state_code_city_name_status_idx"
  ON "user_verifications"("country_code", "state_code", "city_name", "status");

CREATE FUNCTION "protect_verification_location_snapshot"() RETURNS trigger AS $$
BEGIN
  IF OLD."country_code" IS NOT NULL AND (
    OLD."country_code" IS DISTINCT FROM NEW."country_code"
    OR OLD."state_code" IS DISTINCT FROM NEW."state_code"
    OR OLD."city_name" IS DISTINCT FROM NEW."city_name"
  ) THEN
    RAISE EXCEPTION 'Verification location snapshot cannot be changed';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "verification_location_snapshot_immutable"
BEFORE UPDATE OF "country_code", "state_code", "city_name" ON "user_verifications"
FOR EACH ROW EXECUTE FUNCTION "protect_verification_location_snapshot"();
