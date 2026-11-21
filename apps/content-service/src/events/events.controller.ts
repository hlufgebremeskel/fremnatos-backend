import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { EventsService } from './events.service';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { CONTENT_PATTERNS } from '@app/common';

@Controller()
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @MessagePattern(CONTENT_PATTERNS.EVENTS_CREATE)
  async create(@Payload() dto: CreateEventDto) {
    return this.eventsService.create(dto);
  }

  @MessagePattern(CONTENT_PATTERNS.EVENTS_FIND_ALL)
  async findAll(
    @Payload() data: { page?: number; limit?: number; category?: string },
  ) {
    return this.eventsService.findAll(data);
  }

  @MessagePattern(CONTENT_PATTERNS.EVENTS_FIND_BY_ID)
  async findById(@Payload() data: { id: string }) {
    return this.eventsService.findById(data.id);
  }

  @MessagePattern(CONTENT_PATTERNS.EVENTS_UPDATE)
  async update(@Payload() data: { id: string; dto: UpdateEventDto }) {
    return this.eventsService.update(data.id, data.dto);
  }

  @MessagePattern(CONTENT_PATTERNS.EVENTS_DELETE)
  async delete(@Payload() data: { id: string }) {
    return this.eventsService.delete(data.id);
  }
}
