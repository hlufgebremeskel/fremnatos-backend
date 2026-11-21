import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Post } from './entities/post.entity';
import { Event } from './entities/event.entity';
import { Comment } from './entities/comment.entity';

@Injectable()
export class ContentServiceService {
  constructor(
    @InjectRepository(Post)
    private readonly postRepo: Repository<Post>,

    @InjectRepository(Event)
    private readonly eventRepo: Repository<Event>,

    @InjectRepository(Comment)
    private readonly commentRepo: Repository<Comment>,
  ) {}

  async getStats() {
    const [totalPosts, totalEvents, totalComments] = await Promise.all([
      this.postRepo.count(),
      this.eventRepo.count(),
      this.commentRepo.count(),
    ]);

    const sumResult = await this.postRepo
      .createQueryBuilder('post')
      .select('SUM(post.views)', 'totalViews')
      .addSelect('SUM(post.likes)', 'totalLikes')
      .getRawOne();

    return {
      totalPosts,
      totalEvents,
      totalComments,
      totalViews: Number(sumResult?.totalViews) || 0,
      totalLikes: Number(sumResult?.totalLikes) || 0,
    };
  }
}
