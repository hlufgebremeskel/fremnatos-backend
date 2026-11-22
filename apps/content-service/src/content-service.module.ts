import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ContentServiceController } from './content-service.controller';
import { ContentServiceService } from './content-service.service';
import { PostsModule } from './posts/posts.module';
import { EventsModule } from './events/events.module';
import { CommentsModule } from './comments/comments.module';
import { Post } from './entities/post.entity';
import { Event } from './entities/event.entity';
import { Comment } from './entities/comment.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: 'apps/content-service/.env',
    }),

    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get<string>('CONTENT_DB_HOST', 'localhost'),
        port: configService.get<number>('CONTENT_DB_PORT', 5432),
        username: configService.get<string>('CONTENT_DB_USER', 'postgres'),
        password: configService.get<string>('CONTENT_DB_PASS', 'root'),
        database: configService.get<string>('CONTENT_DB_NAME', 'content_db'),
        entities: [Post, Event, Comment],
        synchronize: configService.get<string>('NODE_ENV') !== 'production',
        logging: true,
      }),
    }),

    TypeOrmModule.forFeature([Post, Event, Comment]),
    PostsModule,
    EventsModule,
    CommentsModule,
  ],
  controllers: [ContentServiceController],
  providers: [ContentServiceService],
})
export class ContentServiceModule {}
