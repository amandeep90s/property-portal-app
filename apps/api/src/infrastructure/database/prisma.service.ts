import { Injectable, type OnModuleDestroy } from "@nestjs/common";

import { createPrismaClient, type PrismaClient } from "@repo/db";

@Injectable()
export class PrismaService implements OnModuleDestroy {
  private instance: PrismaClient | undefined;

  get client(): PrismaClient {
    if (!this.instance) {
      const connectionString = process.env.DATABASE_URL;
      if (!connectionString) {
        throw new Error("DATABASE_URL is required");
      }

      this.instance = createPrismaClient(connectionString);
    }

    return this.instance;
  }

  async onModuleDestroy(): Promise<void> {
    await this.instance?.$disconnect();
  }
}
