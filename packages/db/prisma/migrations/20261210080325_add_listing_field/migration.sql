-- DropForeignKey
ALTER TABLE "admin_login_codes" DROP CONSTRAINT "admin_login_codes_user_id_fkey";

-- AddForeignKey
ALTER TABLE "admin_login_codes" ADD CONSTRAINT "admin_login_codes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
