import { Controller, Get } from "@nestjs/common";
import { ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";

@Controller()
@ApiTags("System")
export class AppController {
  @Get()
  @ApiOperation({ summary: "Get API status" })
  @ApiOkResponse({
    description: "API is running.",
    schema: { type: "string", example: "Property Portal API is running" },
  })
  getHello(): string {
    return "Property Portal API is running";
  }
}
