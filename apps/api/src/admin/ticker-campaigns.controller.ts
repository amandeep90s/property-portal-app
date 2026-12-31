import { Controller, Get, Header } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";

import { publicTickerCampaignListResponseSchema } from "@repo/contracts";
import { ApiZodResponse } from "@/common/swagger/schema-decorators.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";

@Controller("ticker-campaigns")
@ApiTags("Ticker campaigns")
export class TickerCampaignsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @Header("Cache-Control", "public, max-age=30, stale-while-revalidate=60")
  @ApiOperation({ summary: "List campaigns currently eligible for public ticker display" })
  @ApiZodResponse(publicTickerCampaignListResponseSchema)
  async list() {
    const rows = await this.prisma.client.$queryRaw<
      {
        id: string;
        titleEn: string;
        titlePa: string;
        titleHi: string;
        href: string;
      }[]
    >`
      SELECT "id", "title_en" AS "titleEn", "title_pa" AS "titlePa", "title_hi" AS "titleHi", "href",
        "open_in_new_tab" AS "openInNewTab"
      FROM "ticker_campaigns"
      WHERE "status" = 'SCHEDULED' AND "starts_at" <= statement_timestamp() AND "ends_at" > statement_timestamp()
      ORDER BY "sort_order", "starts_at", "id"
      LIMIT 20
    `;
    return publicTickerCampaignListResponseSchema.parse(rows);
  }
}
