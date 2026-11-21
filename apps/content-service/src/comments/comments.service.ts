import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Comment } from '../entities/comment.entity';
import { Post } from '../entities/post.entity';
import { CreateCommentDto } from './dto/create-comment.dto';

@Injectable()
export class CommentsService {
  constructor(
    @InjectRepository(Comment)
    private readonly commentRepo: Repository<Comment>,

    @InjectRepository(Post)
    private readonly postRepo: Repository<Post>,
  ) {}

  async create(dto: CreateCommentDto): Promise<Comment> {
    const post = await this.postRepo.findOne({ where: { id: dto.postId } });
    if (!post) {
      throw new NotFoundException(`Post with ID "${dto.postId}" not found`);
    }

    const comment = this.commentRepo.create({
      ...dto,
      isApproved: true, // Default approved for community interaction
    });

    return this.commentRepo.save(comment);
  }

  async findByPost(postId: string): Promise<Comment[]> {
    return this.commentRepo.find({
      where: { postId, isApproved: true },
      order: { createdAt: 'DESC' },
    });
  }

  async getPending(): Promise<Comment[]> {
    return this.commentRepo.find({
      where: { isApproved: false },
      order: { createdAt: 'ASC' },
      relations: ['post'],
    });
  }

  async approve(id: string): Promise<Comment> {
    const comment = await this.commentRepo.findOne({ where: { id } });
    if (!comment) {
      throw new NotFoundException(`Comment with ID "${id}" not found`);
    }
    comment.isApproved = true;
    return this.commentRepo.save(comment);
  }

  async delete(id: string): Promise<{ success: boolean; id: string }> {
    const comment = await this.commentRepo.findOne({ where: { id } });
    if (!comment) {
      throw new NotFoundException(`Comment with ID "${id}" not found`);
    }
    await this.commentRepo.remove(comment);
    return { success: true, id };
  }
}
