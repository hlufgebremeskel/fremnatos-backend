import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Event } from '../entities/event.entity';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';

function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-');
}

@Injectable()
export class EventsService {
  constructor(
    @InjectRepository(Event)
    private readonly eventRepo: Repository<Event>,
  ) {}

  async create(dto: CreateEventDto): Promise<Event> {
    let slug = dto.slug ? slugify(dto.slug) : slugify(dto.title);
    const existing = await this.eventRepo.findOne({ where: { slug } });
    if (existing) {
      slug = `${slug}-${Date.now().toString().slice(-4)}`;
    }

    const event = this.eventRepo.create({
      ...dto,
      slug,
      startDate: dto.startDate ? new Date(dto.startDate) : undefined,
      endDate: dto.endDate ? new Date(dto.endDate) : undefined,
    });

    return this.eventRepo.save(event);
  }

  async findAll(options: { page?: number; limit?: number; category?: string }) {
    const page = Math.max(1, Number(options?.page) || 1);
    const limit = Math.max(1, Math.min(100, Number(options?.limit) || 10));
    const skip = (page - 1) * limit;

    const where: any = { isPublished: true };
    if (options?.category && options.category !== 'All') {
      where.category = options.category;
    }

    const [items, total] = await this.eventRepo.findAndCount({
      where,
      order: { startDate: 'ASC', createdAt: 'DESC' },
      skip,
      take: limit,
    });

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findById(id: string): Promise<Event> {
    const event = await this.eventRepo.findOne({ where: { id } });
    if (!event) {
      throw new NotFoundException(`Event with ID "${id}" not found`);
    }
    return event;
  }

  async update(id: string, dto: UpdateEventDto): Promise<Event> {
    const event = await this.findById(id);
    if (dto.slug && dto.slug !== event.slug) {
      dto.slug = slugify(dto.slug);
    }
    Object.assign(event, {
      ...dto,
      startDate: dto.startDate ? new Date(dto.startDate) : event.startDate,
      endDate: dto.endDate ? new Date(dto.endDate) : event.endDate,
    });
    return this.eventRepo.save(event);
  }

  async delete(id: string): Promise<{ success: boolean; id: string }> {
    const event = await this.findById(id);
    await this.eventRepo.remove(event);
    return { success: true, id };
  }
}
