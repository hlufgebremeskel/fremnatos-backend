import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { ContentServiceService } from './content-service.service';
import { CONTENT_PATTERNS } from '@app/common';

@Controller()
export class ContentServiceController {
  constructor(private readonly contentService: ContentServiceService) {}

  @MessagePattern(CONTENT_PATTERNS.CONTENT_GET_STATS)
  async getStats() {
    return this.contentService.getStats();
  }
}
