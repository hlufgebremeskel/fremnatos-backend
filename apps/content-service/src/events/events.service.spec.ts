import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Event } from '../entities/event.entity';
import { EventsService } from './events.service';

describe('EventsService', () => {
  let service: EventsService;
  let eventRepo: {
    findOne: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
    findAndCount: jest.Mock;
    remove: jest.Mock;
  };

  beforeEach(async () => {
    eventRepo = {
      findOne: jest.fn(),
      create: jest.fn((data) => ({ id: 'evt-1', ...data })),
      save: jest.fn(async (entity) => entity),
      findAndCount: jest.fn().mockResolvedValue([[], 0]),
      remove: jest.fn(async () => undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EventsService,
        { provide: getRepositoryToken(Event), useValue: eventRepo },
      ],
    }).compile();

    service = module.get<EventsService>(EventsService);
  });

  it('parses startDate strings and generates slug on create', async () => {
    eventRepo.findOne.mockResolvedValue(null);

    const created = await service.create({
      title: 'Community Open Day',
      startDate: '2026-04-06T10:00:00Z',
    } as any);

    expect(created.slug).toBe('community-open-day');
    expect(created.startDate).toBeInstanceOf(Date);
  });

  it('throws NotFoundException when event is missing', async () => {
    eventRepo.findOne.mockResolvedValue(null);
    await expect(service.findById('none')).rejects.toThrow(NotFoundException);
  });
});
