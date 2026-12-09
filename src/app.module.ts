import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { UsersModule } from './users/users.module.js';
import { ProfilesModule } from './profiles/profiles.module.js';
import { PostsModule } from './posts/posts.module.js';
import { TagsModule } from './tags/tags.module.js';
import { CoursesModule } from './courses/courses.module.js';
import { EnrollmentsModule } from './enrollments/enrollments.module.js';
import { MessagesModule } from './messages/messages.module.js';

@Module({
  imports: [UsersModule, ProfilesModule, PostsModule, TagsModule, CoursesModule, EnrollmentsModule, MessagesModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
