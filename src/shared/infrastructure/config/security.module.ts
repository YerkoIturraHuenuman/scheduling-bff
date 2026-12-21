import { Global, Module } from '@nestjs/common';
import { TokenPort } from '../../application/ports/token.port';
import { JwtTokenService } from '../services/jwt-token.service';

@Global()
@Module({
  providers: [{ provide: TokenPort, useClass: JwtTokenService }],
  exports: [TokenPort],
})
export class SecurityModule {}
