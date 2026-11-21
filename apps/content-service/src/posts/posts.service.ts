import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';
import { Post } from '../entities/post.entity';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';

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
export class PostsService {
  constructor(
    @InjectRepository(Post)
    private readonly postRepo: Repository<Post>,
  ) {}

  async create(dto: CreatePostDto): Promise<Post> {
    let slug = dto.slug ? slugify(dto.slug) : slugify(dto.title);
    const existing = await this.postRepo.findOne({ where: { slug } });
    if (existing) {
      slug = `${slug}-${Date.now().toString().slice(-4)}`;
    }

    const post = this.postRepo.create({
      ...dto,
      slug,
    });

    return this.postRepo.save(post);
  }

  async findAll(options: {
    page?: number;
    limit?: number;
    category?: string;
    search?: string;
  }) {
    const page = Math.max(1, Number(options?.page) || 1);
    const limit = Math.max(1, Math.min(100, Number(options?.limit) || 10));
    const skip = (page - 1) * limit;

    const where: any = { isPublished: true };
    if (options?.category && options.category !== 'All') {
      where.category = options.category;
    }
    if (options?.search) {
      where.title = ILike(`%${options.search}%`);
    }

    const [items, total] = await this.postRepo.findAndCount({
      where,
      order: { createdAt: 'DESC' },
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

  async findById(id: string): Promise<Post> {
    const post = await this.postRepo.findOne({
      where: { id },
      relations: ['comments'],
    });
    if (!post) {
      throw new NotFoundException(`Post with ID "${id}" not found`);
    }
    return post;
  }

  async findBySlug(slug: string): Promise<Post> {
    const post = await this.postRepo.findOne({
      where: { slug },
      relations: ['comments'],
    });
    if (!post) {
      throw new NotFoundException(`Post with slug "${slug}" not found`);
    }
    return post;
  }

  async update(id: string, dto: UpdatePostDto): Promise<Post> {
    const post = await this.findById(id);
    if (dto.slug && dto.slug !== post.slug) {
      dto.slug = slugify(dto.slug);
    }
    Object.assign(post, dto);
    return this.postRepo.save(post);
  }

  async delete(id: string): Promise<{ success: boolean; id: string }> {
    const post = await this.findById(id);
    await this.postRepo.remove(post);
    return { success: true, id };
  }

  async incrementViews(id: string): Promise<{ views: number }> {
    await this.postRepo.increment({ id }, 'views', 1);
    const post = await this.postRepo.findOne({
      where: { id },
      select: ['views'],
    });
    return { views: post?.views ?? 0 };
  }

  async likePost(id: string): Promise<{ likes: number }> {
    await this.postRepo.increment({ id }, 'likes', 1);
    const post = await this.postRepo.findOne({
      where: { id },
      select: ['likes'],
    });
    return { likes: post?.likes ?? 0 };
  }
}
