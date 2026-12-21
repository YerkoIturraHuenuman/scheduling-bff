import { Injectable } from '@nestjs/common';
import { TokenPort } from '@/shared/application/ports/token.port';
import { UsersDirectoryPort } from '../../domain/ports/users-directory.port';
import { SessionDto } from '../dto/create-session.body';

@Injectable()
export class CreateSessionUseCase {
  constructor(
    private readonly directory: UsersDirectoryPort,
    private readonly tokens: TokenPort,
  ) {}

  async execute(userId: string | undefined, code: string): Promise<SessionDto> {
    const user = await this.directory.verifyAccessCode(userId, code);
    const { token, expiresIn } = this.tokens.sign({ sub: user.id, name: user.name, role: user.role, centerId: user.centerId });
    return { token, expiresIn, user: { id: user.id, name: user.name, role: user.role, centerId: user.centerId } };
  }
}
