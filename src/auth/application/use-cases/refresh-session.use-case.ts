import { Injectable } from '@nestjs/common';
import { SessionClaims } from '@/shared/application/dto/session-claims';
import { TokenPort } from '@/shared/application/ports/token.port';
import { SessionNoLongerValidError } from '../../domain/errors/session-errors';
import { UsersDirectoryPort } from '../../domain/ports/users-directory.port';
import { SessionDto } from '../dto/create-session.body';

@Injectable()
export class RefreshSessionUseCase {
  constructor(
    private readonly directory: UsersDirectoryPort,
    private readonly tokens: TokenPort,
  ) {}

  async execute(actor: SessionClaims): Promise<SessionDto> {
    const users = await this.directory.users();
    const user = users.find((candidate) => candidate.id === actor.sub);
    if (!user) throw new SessionNoLongerValidError();
    const { token, expiresIn } = this.tokens.sign({ sub: user.id, name: user.name, role: user.role, centerId: user.centerId });
    return { token, expiresIn, user: { id: user.id, name: user.name, role: user.role, centerId: user.centerId } };
  }
}
