import { Module } from "@nestjs/common";

import { AuthModule } from "@/auth/auth.module.js";
import { ContactController } from "@/contact/contact.controller.js";
import { RateLimitModule } from "@/infrastructure/rate-limit/rate-limit.module.js";

@Module({
  imports: [AuthModule, RateLimitModule],
  controllers: [ContactController],
})
export class ContactModule {}
