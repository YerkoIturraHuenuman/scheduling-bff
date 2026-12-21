import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { SessionClaims } from '@/shared/application/dto/session-claims';
import { CurrentActor } from '@/shared/infrastructure/interceptors/guards/current-actor.decorator';
import { Public } from '@/shared/infrastructure/interceptors/guards/public.decorator';
import { CreateSessionBody } from '../../application/dto/create-session.body';
import { CreateSessionUseCase } from '../../application/use-cases/create-session.use-case';
import { RefreshSessionUseCase } from '../../application/use-cases/refresh-session.use-case';
import { ListLoginUsersUseCase } from '../../application/use-cases/list-login-users.use-case';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly createSession: CreateSessionUseCase,
    private readonly listLoginUsers: ListLoginUsersUseCase,
    private readonly refreshSession: RefreshSessionUseCase,
  ) {}

  @Public()
  @Get('users')
  @ApiOperation({ summary: 'Users that can sign in (they choose their name, then enter their staff code)' })
  users() {
    return this.listLoginUsers.execute();
  }

  @Public()
  @Post('session')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Checks a staff code and returns a signed token' })
  session(@Body() body: CreateSessionBody) {
    return this.createSession.execute(body.userId, body.code);
  }

  @Post('refresh')
  @HttpCode(200)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Renews the session while the current token is still valid; the user and role are read again' })
  refresh(@CurrentActor() actor: SessionClaims) {
    return this.refreshSession.execute(actor);
  }
}
