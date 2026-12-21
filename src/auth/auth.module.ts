import { Module } from '@nestjs/common';
import { CreateSessionUseCase } from './application/use-cases/create-session.use-case';
import { RefreshSessionUseCase } from './application/use-cases/refresh-session.use-case';
import { ListLoginUsersUseCase } from './application/use-cases/list-login-users.use-case';
import { UsersDirectoryPort } from './domain/ports/users-directory.port';
import { AuthController } from './infrastructure/controllers/auth.controller';
import { UsersDirectoryHttpService } from './infrastructure/services/users-directory-http.service';

@Module({
  controllers: [AuthController],
  providers: [CreateSessionUseCase, ListLoginUsersUseCase, RefreshSessionUseCase, { provide: UsersDirectoryPort, useClass: UsersDirectoryHttpService }],
})
export class AuthModule {}
