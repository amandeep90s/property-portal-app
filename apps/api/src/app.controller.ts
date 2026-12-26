import { Controller, Get } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { z } from "zod";

import { ApiZodResponse } from "@/common/swagger/schema-decorators.js";

@Controller()
@ApiTags("System")
export class AppController {
  @Get()
  @ApiOperation({ summary: "Get API status" })
  @ApiZodResponse(z.string().describe("API is running."))
  getHello(): string {
    return "Property Portal API is running";
  }
}
