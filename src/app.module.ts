import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { UsersModule } from './users/users.module.js';
import { ProfilesModule } from './profiles/profiles.module.js';
import { PostsModule } from './posts/posts.module.js';

@Module({
  imports: [UsersModule, ProfilesModule, PostsModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
