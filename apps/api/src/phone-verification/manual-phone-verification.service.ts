import { Injectable } from "@nestjs/common";

import type {
  PhoneVerificationCancelResponse,
  PhoneVerificationHistoryQuery,
  PhoneVerificationHistoryResponse,
  PhoneVerificationStatusResponse,
  SubmitManualPhoneVerification,
} from "@repo/contracts";
import { PrismaManualPhoneVerificationRepository } from "@/phone-verification/repositories/prisma-manual-phone-verification.repository.js";

@Injectable()
export class ManualPhoneVerificationService {
  constructor(private readonly repository: PrismaManualPhoneVerificationRepository) {}

  submit(userId: string, input: SubmitManualPhoneVerification): Promise<PhoneVerificationStatusResponse> {
    return this.repository.submit(userId, input.phoneNumber);
  }

  getStatus(userId: string): Promise<PhoneVerificationStatusResponse> {
    return this.repository.getStatus(userId);
  }

  async getHistory(
    userId: string,
    { page, pageSize }: PhoneVerificationHistoryQuery,
  ): Promise<PhoneVerificationHistoryResponse> {
    const result = await this.repository.getHistory(userId, page, pageSize);
    return {
      items: result.items,
      page,
      pageSize,
      hasMore: result.hasMore,
    };
  }

  cancelPending(userId: string): Promise<PhoneVerificationCancelResponse> {
    return this.repository.cancelPending(userId);
  }
}
