import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { randomUUID } from 'node:crypto';
import { LoggerModule } from 'nestjs-pino';
import { AuthModule } from './auth/auth.module';
import { EventsModule } from './events/events.module';
import { ScheduleModule } from './schedule/schedule.module';
import { CatalogsModule } from './catalogs/catalogs.module';
import { SlotsModule } from './slots/slots.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { RemindersModule } from './reminders/reminders.module';
import { Env, validateEnv } from './shared/infrastructure/config/env';
import { SecurityModule } from './shared/infrastructure/config/security.module';
import { BearerAuthGuard } from './shared/infrastructure/interceptors/guards/bearer-auth.guard';
import { SharedModule } from './shared/infrastructure/config/shared.module';
import { HttpModule } from './shared/infrastructure/http/http.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        pinoHttp: {
          level: config.get('LOG_LEVEL', { infer: true }),
          genReqId: (req) => (req.headers['x-request-id'] as string) ?? randomUUID(),
          redact: ['req.headers.authorization', 'req.headers.cookie'],
          serializers: {
            req: (req: { id: string; method: string; url: string }) => ({ id: req.id, method: req.method, url: req.url }),
            res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
          },
          autoLogging: { ignore: (req) => (req.url ?? '').startsWith('/health') },
          transport:
            config.get('NODE_ENV', { infer: true }) === 'development'
              ? { target: 'pino-pretty', options: { singleLine: true } }
              : undefined,
        },
      }),
    }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 600 }]),
    HttpModule,
    SecurityModule,
    SharedModule,
    AuthModule,
    EventsModule,
    CatalogsModule,
    ScheduleModule,
    SlotsModule,
    DashboardModule,
    RemindersModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: BearerAuthGuard },
  ],
})
export class AppModule {}
